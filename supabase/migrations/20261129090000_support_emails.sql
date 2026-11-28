-- Log of every email the app sends on behalf of support (reply button, premium granted, ticket closed).
-- RLS on with no policies: only the admin-support edge function (service role) can read or write it.
CREATE TABLE IF NOT EXISTS public.support_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id text,                 -- support_tickets.id, or "msg:<id>" for old widget messages
  kind text NOT NULL,             -- reply | premium_granted | ticket_closed
  to_email text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  status text NOT NULL CHECK (status IN ('sent', 'failed')),
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.support_emails ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS support_emails_created_idx ON public.support_emails (created_at DESC);
CREATE INDEX IF NOT EXISTS support_emails_ticket_idx ON public.support_emails (ticket_id);
