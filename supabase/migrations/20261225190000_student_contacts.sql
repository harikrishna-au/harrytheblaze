-- Mobile numbers students choose to give, for account safety (sign-in codes later). WhatsApp reminders are a
-- separate choice: whatsapp_at is null when they did not tick it. Only the student-contact function (service
-- role) can read or write this table: it is closed to the browser. The numbers are not verified.
CREATE TABLE IF NOT EXISTS public.student_contacts (
  user_id text PRIMARY KEY,
  phone text CHECK (phone ~ '^\+91[6-9][0-9]{9}$'),
  agreed_at timestamptz,
  agreed_text text,
  whatsapp_at timestamptz,
  whatsapp_text text,
  source text CHECK (source IN ('setup', 'home', 'profile')),
  skips smallint NOT NULL DEFAULT 0,
  skipped_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT phone_needs_permission CHECK (
    (phone IS NULL AND agreed_at IS NULL)
    OR (phone IS NOT NULL AND agreed_at IS NOT NULL AND agreed_text IS NOT NULL)
  ),
  CONSTRAINT whatsapp_needs_permission CHECK (
    whatsapp_at IS NULL OR (phone IS NOT NULL AND whatsapp_text IS NOT NULL)
  )
);
ALTER TABLE public.student_contacts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.student_contacts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_contacts TO service_role;
COMMENT ON TABLE public.student_contacts IS
  'Unverified mobile numbers for account safety. Send WhatsApp messages only where whatsapp_at is not null.';
NOTIFY pgrst, 'reload schema';
