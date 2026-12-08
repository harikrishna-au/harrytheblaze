jest.mock('../../config/env.js', () => ({
    env: {
        EXECUTION_MODE: 'judge0', NODE_ENV: 'test', JUDGE0_PROVIDER: 'direct',
        JUDGE0_URL: 'https://judge.example', JUDGE0_API_KEY: 'test-key',
        JUDGE0_AUTH_HEADER: 'X-Auth-Token',
        JUDGE0_LANGUAGE_ID_JAVASCRIPT: 63, JUDGE0_LANGUAGE_ID_PYTHON: 71,
        JUDGE0_LANGUAGE_ID_JAVA: 62, JUDGE0_LANGUAGE_ID_CPP: 54,
    },
}));

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CodeRunner } from '../codeRunner.js';
import { Judge0Runner } from '../judge0Runner.js';
import { env } from '../../config/env.js';

const problems = JSON.parse(readFileSync(join(process.cwd(), 'src/scripts/everyday-india/seed.json'), 'utf8'));

describe('Everyday India Coding 50 seed', () => {
    afterEach(() => {
        jest.restoreAllMocks();
        env.EXECUTION_MODE = 'judge0';
    });

    it('has 50 independent IDs and 50 valid tests per problem', () => {
        expect(problems).toHaveLength(50);
        expect(new Set(problems.map((p: any) => p.id)).size).toBe(50);
        for (const [index, problem] of problems.entries()) {
            expect(problem.id).toBe(`EIC-${String(index + 1).padStart(2, '0')}`);
            expect(problem.collection).toBe('everyday-india-50');
            expect(problem.tests).toHaveLength(50);
            expect(problem.tests.filter((tc: any) => !tc.is_hidden)).toHaveLength(1);
            expect(problem.tests.filter((tc: any) => tc.is_hidden)).toHaveLength(49);
            expect(new Set(problem.tests.map((tc: any) => JSON.stringify(tc.input))).size).toBe(50);
            expect(problem.description).toContain('Input:');
            expect(problem.hints).toHaveLength(1);
            expect(Object.keys(problem.starter_code).sort()).toEqual(['cpp', 'java', 'javascript', 'python']);
        }
    });

    it('builds a 50-case Judge0 harness for every problem in all four languages', async () => {
        const run = jest.spyOn(Judge0Runner.prototype, 'run').mockImplementation(async (lang, source, stdin) => {
            if (lang === 'javascript' || lang === 'python') {
                expect(JSON.parse(stdin ?? '')).toHaveLength(50);
            } else {
                expect(source).toContain('Test 49');
            }
            expect(source.length).toBeLessThan(250_000);
            return { status: { id: 3, description: 'Accepted' }, stdout: JSON.stringify(currentExpected.map((actual) => ({ actual, error: null, runtime: 1 }))) };
        });
        let currentExpected: unknown[] = [];
        for (const problem of problems) {
            currentExpected = problem.tests.map((tc: any) => tc.expected_output);
            for (const language of ['javascript', 'python', 'java', 'cpp'] as const) {
                const result = await new CodeRunner().execute({
                    language, code: problem.starter_code[language], starterCode: problem.starter_code[language],
                    testCases: problem.tests.map((tc: any) => ({
                        id: tc.id, input: tc.input, expectedOutput: tc.expected_output, isHidden: tc.is_hidden,
                    })),
                });
                expect(result.passed).toBe(50);
                expect(run).toHaveBeenCalledWith(language, expect.stringContaining('solve' + problem.id.slice(-2)), expect.any(String));
            }
        }
        expect(run).toHaveBeenCalledTimes(200);
    });

    it('runs the ticket-pair problem against real local language harnesses', async () => {
        env.EXECUTION_MODE = 'local';
        const question = problems[0];
        const solutions = {
            javascript: 'function solve01(prices, amount) { for (let i=0;i<prices.length;i++) for (let j=i+1;j<prices.length;j++) if (prices[i]+prices[j]===amount) return [i,j]; return []; }',
            python: 'def solve01(prices, amount):\n    for i in range(len(prices)):\n        for j in range(i+1, len(prices)):\n            if prices[i]+prices[j]==amount: return [i,j]\n    return []',
            java: 'class Solution { public int[] solve01(int[] prices, int amount) { for(int i=0;i<prices.length;i++) for(int j=i+1;j<prices.length;j++) if(prices[i]+prices[j]==amount) return new int[]{i,j}; return new int[]{}; } }',
            cpp: 'class Solution { public: vector<int> solve01(vector<int> prices, int amount) { for(int i=0;i<prices.size();i++) for(int j=i+1;j<prices.size();j++) if(prices[i]+prices[j]==amount) return {i,j}; return {}; } };',
        };
        for (const language of ['javascript', 'python', 'java', 'cpp'] as const) {
            const result = await new CodeRunner().execute({
                language, code: solutions[language], starterCode: question.starter_code[language],
                testCases: question.tests.map((tc: any) => ({
                    id: tc.id, input: tc.input, expectedOutput: tc.expected_output, isHidden: tc.is_hidden,
                })),
            });
            expect(result.compilationError).toBeNull();
            expect(result.passed).toBe(50);
        }
    }, 30_000);

    it('compiles hidden whitespace strings in Java and C++', async () => {
        env.EXECUTION_MODE = 'local';
        const question = problems[15];
        for (const language of ['java', 'cpp'] as const) {
            const result = await new CodeRunner().execute({
                language, code: question.starter_code[language], starterCode: question.starter_code[language],
                testCases: question.tests.map((tc: any) => ({
                    id: tc.id, input: tc.input, expectedOutput: tc.expected_output, isHidden: tc.is_hidden,
                })),
            });
            expect(result.compilationError).toBeNull();
            expect(result.totalTests).toBe(50);
        }
    }, 30_000);

    it('handles 50 staircase cases and 64-bit answers in all four languages', async () => {
        env.EXECUTION_MODE = 'local';
        const question = problems[40];
        const solutions = {
            javascript: 'function solve41(n) { let a=1,b=1; for(let i=0;i<n;i++){let c=a+b;a=b;b=c;} return a; }',
            python: 'def solve41(n):\n    a,b=1,1\n    for _ in range(n): a,b=b,a+b\n    return a',
            java: 'class Solution { public long solve41(int n) { long a=1,b=1; for(int i=0;i<n;i++){long c=a+b;a=b;b=c;} return a; } }',
            cpp: 'class Solution { public: long long solve41(int n) { long long a=1,b=1; for(int i=0;i<n;i++){long long c=a+b;a=b;b=c;} return a; } };',
        };
        for (const language of ['javascript', 'python', 'java', 'cpp'] as const) {
            const result = await new CodeRunner().execute({
                language, code: solutions[language], starterCode: question.starter_code[language],
                testCases: question.tests.map((tc: any) => ({
                    id: tc.id, input: tc.input, expectedOutput: tc.expected_output, isHidden: tc.is_hidden,
                })),
            });
            expect(result.compilationError).toBeNull();
            expect(result.passed).toBe(50);
        }
    }, 30_000);
});
