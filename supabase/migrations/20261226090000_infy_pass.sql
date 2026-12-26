-- Infy Pass: ₹199 for 60 days, Infosys preparation only (SE Playbook and mock, every coding question,
-- the HackWithInfy guides). It is kept apart from profiles.is_premium on purpose: everything else on the
-- site opens on that flag, so an Infy Pass can never open it.
--
-- Run this BEFORE deploying the edge functions that use it.

-- Orders for it are recorded with the others.
alter table public.payment_transactions drop constraint if exists payment_transactions_plan_check;
alter table public.payment_transactions
  add constraint payment_transactions_plan_check check (plan in ('drive', 'season', 'legacy', 'infy'));

-- One row per buyer. Only the edge functions (service role) read or write it.
create table if not exists public.infy_passes (
  user_id text primary key,
  order_id text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.infy_passes enable row level security;
revoke all on public.infy_passes from public, anon, authenticated;
grant select, insert, update, delete on public.infy_passes to service_role;

-- Coupon codes for the Infy Pass only, managed in /admin → Payments. `price` is what the buyer pays.
create table if not exists public.infy_coupons (
  code text primary key check (code ~ '^[A-Z0-9_-]{3,30}$'),
  price integer not null check (price > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.infy_coupons enable row level security;
revoke all on public.infy_coupons from public, anon, authenticated;
grant select, insert, update, delete on public.infy_coupons to service_role;

notify pgrst, 'reload schema';
