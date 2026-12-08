import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import 'dotenv/config';

// Run after supabase/migrations/20261208170000_everyday_india_practice.sql:
// npm run seed:everyday-india (from arena-server, with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before seeding');
const db = createClient(url, key, { auth: { persistSession: false } });
const data = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'seed.json'), 'utf8'));
if (!Array.isArray(data) || data.length !== 50) throw new Error('Expected exactly 50 practice problems');
if (data.some((problem: { tests?: unknown[] }) => problem.tests?.length !== 50)) {
    throw new Error('Expected 50 test cases for each practice problem');
}

for (const problem of data) {
    const { tests, ...question } = problem;
    const { error: questionError } = await db.from('practice_questions').upsert(question, { onConflict: 'id' });
    if (questionError) throw new Error(`Could not seed ${problem.id}: ${questionError.message}`);
    const { error: testError } = await db.from('practice_test_cases').upsert(
        tests.map((test: Record<string, unknown>) => ({ ...test, question_id: problem.id })),
        { onConflict: 'id' },
    );
    if (testError) throw new Error(`Could not seed tests for ${problem.id}: ${testError.message}`);
}
console.log('Seeded Everyday India Coding 50: 50 questions, 2,500 test cases');
