-- Passes replace ₹299 lifetime Premium (Drive Pass ₹499 / 60 days, Season Pass ₹1,199 / 6 months).
-- Every existing paid user moves to the Season Pass:
--   * lifetime buyers keep access with no end date (they paid for lifetime), now shown as
--     "Season Pass, founding member";
--   * monthly subscribers with access get a Season Pass running at least 6 months from today.
-- Nobody loses access, and no end date is moved earlier.

update public.profiles
set plan_type = 'season', updated_at = now()
where is_premium = true
  and premium_expires_at is null
  and coalesce(plan_type, 'none') in ('lifetime', 'none');

update public.profiles
set plan_type = 'season',
    premium_expires_at = greatest(premium_expires_at, now() + interval '180 days'),
    updated_at = now()
where is_premium = true
  and premium_expires_at > now()
  and plan_type = 'monthly';

-- Which pass each payment was for. Written once when the order is created; verify and the
-- webhook read it from here because the webhook replaces raw_response with the payment.
--   drive / season → that pass
--   legacy         → lifetime (every row from before passes, marked here)
--   null           → nothing is granted (fail closed)
-- Run this BEFORE deploying the new edge functions (create-razorpay-order writes this column),
-- and deploy them straight after: an order started on the old code in between would have no
-- plan and need a manual unlock from support.
alter table public.payment_transactions
  add column if not exists plan text check (plan in ('drive', 'season', 'legacy'));

update public.payment_transactions
set plan = raw_response->'notes'->>'plan'
where plan is null
  and raw_response->'notes'->>'plan' in ('drive', 'season');

update public.payment_transactions
set plan = 'legacy'
where plan is null;
