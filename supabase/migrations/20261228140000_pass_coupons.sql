-- Each pass has its own coupon codes, managed in /admin → Payments. The same code may be on two passes
-- with a different price. Also starts the coupon counts again.
--
-- Run this BEFORE deploying the edge functions that use it.

create table if not exists public.pass_coupons (
  plan text not null check (plan in ('drive', 'season', 'infy')),
  code text not null check (code ~ '^[A-Z0-9_-]{3,50}$'),
  price integer not null check (price > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (plan, code)
);
alter table public.pass_coupons enable row level security;
revoke all on public.pass_coupons from public, anon, authenticated;
grant select, insert, update, delete on public.pass_coupons to service_role;

-- The Infy codes move here. infy_coupons stays until nothing reads it.
insert into public.pass_coupons (plan, code, price, active, created_at, updated_at)
select 'infy', code, price, active, created_at, updated_at from public.infy_coupons
on conflict (plan, code) do nothing;

-- Only the first run resets the counts: running this file again must not wipe newer ones.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'coupon_usages' and column_name = 'archived_at'
  ) then
    -- Which pass was bought. Null on older rows, except Infy codes, which worked on nothing else.
    alter table public.coupon_usages add column plan text;
    -- Set on uses from before a reset. They are kept, and no longer counted.
    alter table public.coupon_usages add column archived_at timestamptz;

    update public.coupon_usages set plan = 'infy'
    where upper(trim(coupon_code)) in (select code from public.infy_coupons);

    -- The two days before the reset was asked for stay counted.
    update public.coupon_usages set archived_at = now()
    where created_at < timestamptz '2026-12-26 13:30:00+00';
  end if;
end $$;

notify pgrst, 'reload schema';
