jest.mock('../../config/env.js', () => ({
    env: {
        EXECUTION_MODE: 'judge0', NODE_ENV: 'test', JUDGE0_PROVIDER: 'direct',
        JUDGE0_URL: 'https://judge.example', JUDGE0_API_KEY: 'test-key',
        JUDGE0_AUTH_HEADER: 'X-Auth-Token',
        JUDGE0_LANGUAGE_ID_JAVASCRIPT: 63, JUDGE0_LANGUAGE_ID_PYTHON: 71,
        JUDGE0_LANGUAGE_ID_JAVA: 62, JUDGE0_LANGUAGE_ID_CPP: 54,
    },
}));

import { Judge0Runner } from '../judge0Runner.js';
import { CodeRunner } from '../codeRunner.js';
import { env } from '../../config/env.js';

describe('Judge0 execution', () => {
    afterEach(() => {
        jest.restoreAllMocks();
        env.JUDGE0_PROVIDER = 'direct';
        env.JUDGE0_URL = 'https://judge.example';
        env.JUDGE0_API_KEY = 'test-key';
    });

    it('sends RapidAPI key and host on create and poll requests', async () => {
        env.JUDGE0_PROVIDER = 'rapidapi';
        env.JUDGE0_URL = 'https://judge0-ce.p.rapidapi.com';
        const fetchMock = jest.spyOn(global, 'fetch')
            .mockResolvedValueOnce({ ok: true, json: async () => ({ token: 'abc-123' }) } as Response)
            .mockResolvedValueOnce({ ok: true, json: async () => ({ status: { id: 3, description: 'Accepted' }, stdout: '[]' }) } as Response);
        await new Judge0Runner().run('javascript', 'console.log(1)');
        expect(fetchMock).toHaveBeenCalledTimes(2);
        for (const [, options] of fetchMock.mock.calls) {
            expect(options?.redirect).toBe('error');
            expect(options?.headers).toMatchObject({
                'X-RapidAPI-Key': 'test-key',
                'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com',
            });
        }
    });

    it('refuses RapidAPI mode without a key or with a non-RapidAPI URL', async () => {
        env.JUDGE0_PROVIDER = 'rapidapi';
        env.JUDGE0_URL = 'https://judge0-ce.p.rapidapi.com';
        env.JUDGE0_API_KEY = undefined;
        await expect(new Judge0Runner().run('python', 'print(1)')).rejects.toMatchObject({ statusCode: 503 });
        env.JUDGE0_API_KEY = 'test-key';
        env.JUDGE0_URL = 'https://judge.example';
        await expect(new Judge0Runner().run('python', 'print(1)')).rejects.toMatchObject({ statusCode: 503 });
    });

    it('submits code and stdin, polls the token, and returns output', async () => {
        const fetchMock = jest.spyOn(global, 'fetch')
            .mockResolvedValueOnce({ ok: true, json: async () => ({ token: 'abc-123' }) } as Response)
            .mockResolvedValueOnce({ ok: true, json: async () => ({ status: { id: 2, description: 'Processing' } }) } as Response)
            .mockResolvedValueOnce({ ok: true, json: async () => ({ status: { id: 3, description: 'Accepted' }, stdout: '[{"actual":2,"error":null,"runtime":1}]' }) } as Response);
        const result = await new Judge0Runner().run('javascript', 'function answer() {}', '[]');
        expect(result.status?.id).toBe(3);
        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(fetchMock.mock.calls[0][0]).toBe('https://judge.example/submissions?base64_encoded=false');
        expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toMatchObject({ language_id: 63, stdin: '[]' });
        expect((fetchMock.mock.calls[0][1]?.headers as Record<string, string>)['X-Auth-Token']).toBe('test-key');
        expect(fetchMock.mock.calls[2][0]).toContain('/submissions/abc-123?');
    });

    it('rejects a failed Judge0 request instead of treating it as a failed test', async () => {
        jest.spyOn(global, 'fetch').mockResolvedValue({ ok: false, status: 401 } as Response);
        await expect(new Judge0Runner().run('python', 'print(1)')).rejects.toMatchObject({ statusCode: 503 });
    });

    it('preserves visible results and redacts hidden test details', async () => {
        jest.spyOn(Judge0Runner.prototype, 'run').mockResolvedValue({
            status: { id: 3, description: 'Accepted' },
            stdout: JSON.stringify([
                { actual: 2, error: null, runtime: 1 },
                { actual: 99, error: 'secret expected value', runtime: 2 },
            ]),
        });
        const result = await new CodeRunner().execute({
            language: 'javascript', starterCode: 'function solve(x) {}', code: 'function solve(x) { return x + 1; }',
            testCases: [
                { id: 'visible', input: { x: 1 }, expectedOutput: 2, isHidden: false },
                { id: 'hidden', input: { x: 2 }, expectedOutput: 3, isHidden: true },
            ],
        });
        expect(result).toMatchObject({ totalTests: 2, passed: 1, failed: 1 });
        expect(result.results[0]).toMatchObject({ actual: 2, input: { x: 1 }, passed: true });
        expect(result.results[1]).toMatchObject({ actual: null, error: 'Hidden test failed', passed: false });
        expect(result.results[1]).not.toHaveProperty('input');
        expect(result.results[1]).not.toHaveProperty('expected');
    });

    it('reports compiler output without claiming tests passed', async () => {
        jest.spyOn(Judge0Runner.prototype, 'run').mockResolvedValue({
            status: { id: 6, description: 'Compilation Error' }, compile_output: 'syntax error',
        });
        const result = await new CodeRunner().execute({
            language: 'java', starterCode: 'public int solve(int x) {}', code: 'class Solution { public int solve(int x) { return x; } }',
            testCases: [{ id: 'one', input: { x: 1 }, expectedOutput: 2, isHidden: false }],
        });
        expect(result).toMatchObject({ passed: 0, compilationError: 'syntax error' });
    });

    it('keeps compiler diagnostics from exposing hidden test literals', async () => {
        jest.spyOn(Judge0Runner.prototype, 'run').mockResolvedValue({
            status: { id: 6, description: 'Compilation Error' }, compile_output: 'hidden-secret-value',
        });
        const result = await new CodeRunner().execute({
            language: 'java', starterCode: 'public int solve(int x) {}', code: 'class Solution { public int solve(int x) { return x; } }',
            testCases: [{ id: 'hidden', input: { x: 7 }, expectedOutput: 8, isHidden: true }],
        });
        expect(result.compilationError).not.toContain('hidden-secret-value');
        expect(result.results[0]).not.toHaveProperty('input');
    });

    it.each([
        ['python', 'def solve(x):\n    pass', 'def solve(x):\n    return x + 1'],
        ['cpp', 'int solve(int x) { return x; }', 'int solve(int x) { return x + 1; }'],
    ] as const)('runs the %s harness through Judge0', async (language, starterCode, code) => {
        const run = jest.spyOn(Judge0Runner.prototype, 'run').mockResolvedValue({
            status: { id: 3, description: 'Accepted' },
            stdout: '[{"actual":2,"error":null,"runtime":1}]',
        });
        const result = await new CodeRunner().execute({
            language, starterCode, code,
            testCases: [{ id: 'one', input: { x: 1 }, expectedOutput: 2, isHidden: false }],
        });
        expect(run).toHaveBeenCalledWith(language, expect.any(String), expect.any(String));
        expect(result.passed).toBe(1);
    });
});
