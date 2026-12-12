CREATE TABLE IF NOT EXISTS public.candidate_state (
  user_id text PRIMARY KEY,
  plan jsonb,
  activity jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.candidate_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.candidate_state FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.candidate_state TO service_role;

NOTIFY pgrst, 'reload schema';
