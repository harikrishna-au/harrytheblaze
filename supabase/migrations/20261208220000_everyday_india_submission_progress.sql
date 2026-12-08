-- Keep the submitted code with each attempt. Existing attempts have no code snapshot.
ALTER TABLE practice_submissions ADD COLUMN IF NOT EXISTS source_code text;

-- One row per candidate and question, calculated from every saved full submission.
-- The API reads this with the service role and filters by its authenticated user ID.
CREATE OR REPLACE VIEW practice_progress AS
SELECT user_id, question_id,
       count(*)::integer AS attempts,
       bool_or(total_tests > 0 AND passed = total_tests) AS solved,
       max(submitted_at) AS last_submitted_at
FROM practice_submissions
GROUP BY user_id, question_id;

REVOKE ALL ON practice_progress FROM PUBLIC, anon, authenticated;
GRANT SELECT ON practice_progress TO service_role;
NOTIFY pgrst, 'reload schema';
