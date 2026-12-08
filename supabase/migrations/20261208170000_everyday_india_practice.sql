-- Independent practice collection. Arena matchmaking continues to read only questions/test_cases.
CREATE TABLE IF NOT EXISTS practice_questions (
    id text PRIMARY KEY CHECK (id ~ '^EIC-[0-9]{2}$'),
    collection text NOT NULL DEFAULT 'everyday-india-50',
    position integer NOT NULL CHECK (position BETWEEN 1 AND 50),
    title text NOT NULL,
    description text NOT NULL,
    difficulty text NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
    category text NOT NULL,
    examples jsonb NOT NULL DEFAULT '[]',
    constraints jsonb NOT NULL DEFAULT '[]',
    hints jsonb NOT NULL DEFAULT '[]',
    starter_code jsonb NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (collection, position)
);

CREATE TABLE IF NOT EXISTS practice_test_cases (
    id text PRIMARY KEY,
    question_id text NOT NULL REFERENCES practice_questions(id) ON DELETE CASCADE,
    input jsonb NOT NULL,
    expected_output jsonb NOT NULL,
    is_hidden boolean NOT NULL DEFAULT true,
    position integer NOT NULL,
    UNIQUE (question_id, position)
);
CREATE INDEX IF NOT EXISTS practice_test_cases_question_idx ON practice_test_cases(question_id, position);

CREATE TABLE IF NOT EXISTS practice_submissions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id text NOT NULL,
    question_id text NOT NULL REFERENCES practice_questions(id),
    language text NOT NULL,
    passed integer NOT NULL,
    total_tests integer NOT NULL,
    submitted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS practice_submissions_user_idx ON practice_submissions(user_id, submitted_at DESC);

-- Only the server's service role reads hidden cases or writes submissions.
ALTER TABLE practice_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE practice_test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE practice_submissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON practice_questions, practice_test_cases, practice_submissions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON practice_questions, practice_test_cases, practice_submissions TO service_role;
