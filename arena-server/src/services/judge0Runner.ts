import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export type Judge0Language = 'javascript' | 'python' | 'java' | 'cpp';

type Submission = {
    token?: string;
    stdout?: string | null;
    stderr?: string | null;
    compile_output?: string | null;
    message?: string | null;
    status?: { id: number; description: string };
};

const POLL_INTERVAL_MS = 350;
const DEADLINE_MS = 30_000;
const MAX_OUTPUT_CHARS = 512_000;

export class Judge0Runner {
    async run(language: Judge0Language, sourceCode: string, stdin = ''): Promise<Submission> {
        if (!env.JUDGE0_URL && env.JUDGE0_PROVIDER !== 'rapidapi') {
            throw new AppError('Judge0 is not configured on this server.', 503);
        }

        const ids: Record<Judge0Language, number> = {
            javascript: env.JUDGE0_LANGUAGE_ID_JAVASCRIPT,
            python: env.JUDGE0_LANGUAGE_ID_PYTHON,
            java: env.JUDGE0_LANGUAGE_ID_JAVA,
            cpp: env.JUDGE0_LANGUAGE_ID_CPP,
        };
        const base = (env.JUDGE0_URL || 'https://judge0-ce.p.rapidapi.com').replace(/\/+$/, '');
        const endpoint = new URL(base);
        const deadline = Date.now() + DEADLINE_MS;
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (env.JUDGE0_PROVIDER === 'rapidapi') {
            if (endpoint.protocol !== 'https:' || !endpoint.hostname.endsWith('.p.rapidapi.com')) {
                throw new AppError('Judge0 RapidAPI URL must use a RapidAPI HTTPS host.', 503);
            }
            if (!env.JUDGE0_API_KEY) {
                throw new AppError('Judge0 RapidAPI key is not configured on this server.', 503);
            }
            headers['X-RapidAPI-Key'] = env.JUDGE0_API_KEY;
            headers['X-RapidAPI-Host'] = endpoint.hostname;
        } else if (env.JUDGE0_API_KEY) {
            headers[env.JUDGE0_AUTH_HEADER] = env.JUDGE0_API_KEY;
        }

        const request = async (url: string, init: RequestInit): Promise<Submission> => {
            try {
                const remaining = deadline - Date.now();
                if (remaining <= 0) throw new Error('deadline exceeded');
                const response = await fetch(url, {
                    ...init, headers, redirect: 'error',
                    signal: AbortSignal.timeout(Math.min(remaining, 10_000)),
                });
                if (!response.ok) {
                    throw new AppError(`Judge0 returned HTTP ${response.status}. Check its URL, key and capacity.`, 503);
                }
                return await response.json() as Submission;
            } catch (error) {
                if (error instanceof AppError) throw error;
                throw new AppError('Judge0 is unavailable or timed out.', 503);
            }
        };

        const created = await request(`${base}/submissions?base64_encoded=false`, {
            method: 'POST',
            body: JSON.stringify({
                language_id: ids[language], source_code: sourceCode, stdin,
                cpu_time_limit: 10, wall_time_limit: 15, memory_limit: 262144,
            }),
        });
        if (!created.token || !/^[a-zA-Z0-9_-]+$/.test(created.token)) {
            throw new AppError('Judge0 did not return a valid submission token.', 503);
        }

        while (Date.now() < deadline) {
            const result = await request(`${base}/submissions/${created.token}?base64_encoded=false&fields=stdout,stderr,compile_output,message,status`, { method: 'GET' });
            if (!result.status || typeof result.status.id !== 'number') {
                throw new AppError('Judge0 returned an invalid submission result.', 503);
            }
            if (result.status.id > 2) {
                for (const key of ['stdout', 'stderr', 'compile_output', 'message'] as const) {
                    if (typeof result[key] === 'string') result[key] = result[key].slice(0, MAX_OUTPUT_CHARS);
                }
                return result;
            }
            await new Promise(resolve => setTimeout(resolve, Math.min(POLL_INTERVAL_MS, Math.max(0, deadline - Date.now()))));
        }
        throw new AppError('Judge0 did not finish the submission in time.', 503);
    }
}
