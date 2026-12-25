-- WhatsApp numbers students choose to give. Only the student-contact function (service role) can read or
-- write this table: it is closed to the browser. A number cannot be stored without the permission given.
CREATE TABLE IF NOT EXISTS public.student_contacts (
  user_id text PRIMARY KEY,
  phone text CHECK (phone ~ '^\+91[6-9][0-9]{9}$'),
  agreed_at timestamptz,
  agreed_text text,
  source text CHECK (source IN ('setup', 'home', 'profile')),
  skips smallint NOT NULL DEFAULT 0,
  skipped_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT phone_needs_permission CHECK (
    (phone IS NULL AND agreed_at IS NULL)
    OR (phone IS NOT NULL AND agreed_at IS NOT NULL AND agreed_text IS NOT NULL)
  )
);
ALTER TABLE public.student_contacts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.student_contacts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_contacts TO service_role;
COMMENT ON TABLE public.student_contacts IS
  'WhatsApp numbers with permission. Message only rows where phone is not null.';
NOTIFY pgrst, 'reload schema';
