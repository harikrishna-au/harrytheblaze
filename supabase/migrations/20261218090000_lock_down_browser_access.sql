-- Close tables the browser could change with the public (anon) key.
--
-- The site signs people in with Clerk, so Supabase never knows who the browser is:
-- every browser request runs as "anon". Rules like "USING (true)" therefore let
-- anyone read or change every row. Writes now go through edge functions that check
-- the Clerk token (student-content, connect-admin, the payment functions).

-- profiles: the browser only reads premium status. Writing let anyone make
-- themselves premium without paying.
drop policy if exists "Users can update their own profile" on public.profiles;
revoke insert, update, delete, truncate on public.profiles from anon, authenticated;

-- payment_transactions: server only. Anyone could read every payment and insert rows.
drop policy if exists "Public insert" on public.payment_transactions;
drop policy if exists "Public select" on public.payment_transactions;
revoke all on public.payment_transactions from anon, authenticated;

-- resumes: anyone could read, overwrite or delete any student's resume.
drop policy if exists "Users can upsert own resume" on public.resumes;
revoke all on public.resumes from anon, authenticated;

-- blogs: the public reads published posts only; submissions and moderation go
-- through student-content and connect-admin.
drop policy if exists blogs_author_update on public.blogs;
drop policy if exists blogs_read_own on public.blogs;
drop policy if exists blogs_admin_delete on public.blogs;
drop policy if exists blogs_user_insert on public.blogs;
revoke insert, update, delete, truncate on public.blogs from anon, authenticated;

-- jobs: the public reads active jobs; posting and editing go through connect-admin.
drop policy if exists "Admin full access" on public.jobs;
revoke insert, update, delete, truncate on public.jobs from anon, authenticated;

-- communication_questions had row level security switched off.
alter table public.communication_questions enable row level security;
drop policy if exists "Allow anon insert for seeding" on public.communication_questions;
revoke insert, update, delete, truncate on public.communication_questions from anon, authenticated;
revoke insert, update, delete, truncate on public.communication_questions_v2 from anon, authenticated;

-- Server-only tables. Row level security already blocks the browser here (no
-- policies); removing the grants as well means a policy added by mistake later
-- cannot open them.
do $$
declare t text;
begin
  foreach t in array array[
    'agent_runs', 'booking_events', 'bookings', 'coupon_usages', 'message_rate_limits',
    'rooms', 'se_purchases', 'session_history', 'student_events', 'submissions',
    'support_emails', 'support_tickets', 'test_cases', 'user_states', 'users',
    'completed_questions', 'questions'
  ] loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke all on public.%I from anon, authenticated', t);
    end if;
  end loop;
end $$;

-- Expert placement proofs (offer letters, ID cards) were in a public bucket.
update storage.buckets set public = false where id = 'expert-proofs';
drop policy if exists "Anyone can view expert proofs" on storage.objects;
drop policy if exists "Authenticated can upload expert proofs" on storage.objects;

-- Keep only the object path; the owner and admin get signed links from functions.
update public.experts
set proof_url = 'expert-proofs/' || substring(proof_url from '/expert-proofs/(.*)$')
where proof_url like '%/expert-proofs/%';
