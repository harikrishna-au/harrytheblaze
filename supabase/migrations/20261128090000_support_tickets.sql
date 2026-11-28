-- Support tickets: "I paid but didn't get premium", bugs, account help.
-- No policies on purpose: with RLS on and no policy, anon/authenticated roles can't read or write.
-- Everything goes through the support-ticket and admin-support edge functions (service role).
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text,                       -- Clerk user id (null for signed-out, non-payment tickets)
  email text NOT NULL,
  name text,
  category text NOT NULL DEFAULT 'Other',
  message text NOT NULL,
  payment_ref text,                   -- Razorpay payment id / order id the user quotes
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'rejected')),
  admin_note text,                    -- shown to the user
  premium_granted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS support_tickets_status_created_idx ON public.support_tickets (status, created_at DESC);
CREATE INDEX IF NOT EXISTS support_tickets_user_idx ON public.support_tickets (user_id);
