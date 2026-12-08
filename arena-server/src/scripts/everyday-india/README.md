# Everyday India Coding 50

This collection is separate from the existing 327-question catalog and from Arena matchmaking. It uses practice_questions, practice_test_cases, and practice_submissions; the Arena questions and test_cases tables stay unchanged.

1. Apply supabase/migrations/20261208170000_everyday_india_practice.sql to the Supabase project used by the Arena server (ixgusnrurhurhpezhzem at the time this was prepared).
2. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the server-side execution environment. Never put the service role key in Vite or the browser.
3. From arena-server, run npm run seed:everyday-india. The command is repeatable; IDs and test IDs are stable.
4. Check that practice_questions has 50 rows and practice_test_cases has 150 rows, with one visible and two hidden tests per question.
5. Deploy the Arena server and frontend branch together. Signed-in users can then open /everyday-india-coding.

problems.md is the editorial source. fixtures.json contains the case inputs and expected outputs. Run node arena-server/src/scripts/everyday-india/build.mjs from the repository root to regenerate seed.json after editing either source. The builder checks all 50 IDs, input names, and test counts.

Judge0 does not store a question catalog. On Run example or Submit all tests, the server reads the cases from Supabase, sends the user's program and cases to Judge0 through its existing RapidAPI integration, and compares the output. Hidden inputs and expected outputs remain server-side.
