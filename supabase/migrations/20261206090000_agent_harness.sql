-- Agent harness: what students do (events) and what the AI agents cost (agent_runs).
-- No policies on purpose: with RLS on and no policy, anon/authenticated roles can't read or write.
-- Everything goes through the student-events and agent-* edge functions (service role).

-- One row per thing a student did that a coach could learn from. Small, structured, no free text.
CREATE TABLE IF NOT EXISTS public.student_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,                       -- Clerk user id
  kind text NOT NULL CHECK (kind IN (
    'plan_day_done', 'game_done', 'practice_done', 'mock_done', 'drive_attended', 'drive_result'
  )),
  company text CHECK (company IS NULL OR company ~ '^[a-z0-9-]{1,30}$'),
  topic text CHECK (topic IS NULL OR topic ~ '^[a-z0-9 _-]{1,40}$'),
  score numeric,
  max_score numeric,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,     -- small, validated by the function (max 1 KB)
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.student_events ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS student_events_user_created_idx ON public.student_events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS student_events_user_kind_idx ON public.student_events (user_id, kind);

-- One row per agent answer. It is the cache (same situation, same answer), the spend log
-- (tokens and rupees) and the audit trail. Inputs are stored only as a hash, never raw.
CREATE TABLE IF NOT EXISTS public.agent_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text,                                -- Clerk user id; null for shared/batch runs
  agent text NOT NULL,                         -- 'prepare', later 'recovery', 'opportunity'
  cache_key text NOT NULL,                     -- sha256 of the normalised situation + prompt version
  output jsonb,                                -- validated answer shown to the student
  model text,
  prompt_tokens integer NOT NULL DEFAULT 0,
  completion_tokens integer NOT NULL DEFAULT 0,
  cost_inr numeric(10, 4) NOT NULL DEFAULT 0,
  status text NOT NULL CHECK (status IN ('pending', 'ok', 'cached', 'rules', 'error')),
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.agent_runs ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS agent_runs_cache_idx ON public.agent_runs (cache_key, created_at DESC) WHERE status = 'ok';
CREATE INDEX IF NOT EXISTS agent_runs_user_idx ON public.agent_runs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS agent_runs_created_idx ON public.agent_runs (created_at DESC);

-- Rupees spent on agents in the last 24 hours. The edge functions call this before every model
-- call, so one busy day cannot overspend the budget. Service role only.
CREATE OR REPLACE FUNCTION public.agent_spend_24h()
RETURNS numeric
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(SUM(cost_inr), 0) FROM public.agent_runs WHERE created_at >= now() - interval '24 hours';
$$;

REVOKE ALL ON FUNCTION public.agent_spend_24h() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.agent_spend_24h() TO service_role;

-- Atomically check both caps and reserve the estimated cost, so parallel requests cannot all
-- pass the check before any of them has been charged. A single advisory lock serialises
-- reservations (they are tiny and fast). A 'pending' row carries the estimate until
-- the caller replaces it with the real cost; a crashed call keeps the estimate, which errs safe.
-- Per-student count includes failed calls that still cost money.
CREATE OR REPLACE FUNCTION public.agent_reserve(
  p_user text, p_agent text, p_key text, p_user_limit integer, p_budget numeric, p_est numeric
)
RETURNS TABLE (decision text, run_id uuid)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_spend numeric;
  v_user_runs integer;
  v_id uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('agent_budget'));

  SELECT COALESCE(SUM(cost_inr), 0) INTO v_spend
    FROM agent_runs WHERE created_at >= now() - interval '24 hours';
  IF v_spend + p_est > p_budget THEN
    RETURN QUERY SELECT 'global_cap'::text, NULL::uuid;
    RETURN;
  END IF;

  SELECT count(*) INTO v_user_runs FROM agent_runs
   WHERE user_id = p_user AND agent = p_agent AND created_at >= now() - interval '24 hours'
     AND (status IN ('ok', 'pending') OR (status = 'error' AND cost_inr > 0));
  IF v_user_runs >= p_user_limit THEN
    RETURN QUERY SELECT 'user_cap'::text, NULL::uuid;
    RETURN;
  END IF;

  INSERT INTO agent_runs (user_id, agent, cache_key, status, cost_inr)
    VALUES (p_user, p_agent, p_key, 'pending', p_est) RETURNING id INTO v_id;
  RETURN QUERY SELECT 'allow'::text, v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.agent_reserve(text, text, text, integer, numeric, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.agent_reserve(text, text, text, integer, numeric, numeric) TO service_role;
