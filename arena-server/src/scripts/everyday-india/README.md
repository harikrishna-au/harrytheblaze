# Everyday India Coding 50

This collection is separate from the existing 327-question catalog and from Arena matchmaking. It uses practice_questions, practice_test_cases, and practice_submissions; the Arena questions and test_cases tables stay unchanged.

1. Apply supabase/migrations/20261208170000_everyday_india_practice.sql to the Supabase project used by the Arena server (ixgusnrurhurhpezhzem at the time this was prepared).
2. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the server-side execution environment. Never put the service role key in Vite or the browser.
3. From arena-server, run npm run seed:everyday-india. The command is repeatable; IDs and test IDs are stable.
4. Check that practice_questions has 50 rows and practice_test_cases has 2,500 rows, with one visible and 49 hidden tests per question.
5. Deploy the Arena server and frontend branch together. Signed-in users can then open /everyday-india-coding.

problems.md is the editorial source. The first three cases per question in fixtures.json are curated. oracle.py and generate_cases.py create the other 47 distinct cases per question and verify all expected answers. Run python3 arena-server/src/scripts/everyday-india/generate_cases.py and then node arena-server/src/scripts/everyday-india/build.mjs from the repository root to regenerate seed.json. The builder checks all 50 IDs, input names, uniqueness, and test counts.

Judge0 does not store a question catalog. On Run example or Submit all tests, the server reads the cases from Supabase, sends the user's program and cases to Judge0 through its existing RapidAPI integration, and compares the output. Hidden inputs and expected outputs remain server-side.
