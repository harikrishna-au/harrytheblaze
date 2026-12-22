-- Run once in the Supabase SQL editor. Hides the Cisco job: it needs 2 years of experience or a
-- master's degree, and Cisco's page does not state the salary shown. Nothing is deleted.
-- To show it again, run the same update with active = true.
update public.jobs
set active = false
where id = '09056edd-757d-493a-be05-5705b2138fbb'
returning company, title, active;
