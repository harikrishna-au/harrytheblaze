-- ============================================================================
-- Run this RIGHT AFTER 000_init_schema.sql.
--
-- Your website sends the Supabase "publishable" key to every browser. Without
-- row level security, anyone holding that key could read or change these tables
-- straight through Supabase's public API, including every hidden test case and
-- every player's email. Turning RLS on with NO policies blocks all of that.
-- The arena server is not affected: it uses the secret / service role key,
-- which bypasses RLS.
-- ============================================================================
ALTER TABLE users               ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_states         ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions           ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_cases          ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms               ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_history     ENABLE ROW LEVEL SECURITY;
ALTER TABLE completed_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions         ENABLE ROW LEVEL SECURITY;
