-- Run once in the Supabase SQL editor. Corrects the three live job listings (audit, 22 Dec 2026).
begin;

-- Infosys: the saved link opened a "permission declined" page. This is the form it pointed to.
update public.jobs
set apply_url = 'https://surveys.infosysapps.com/r/a/SEcampusregistration2027batch'
where id = '7f25a0d5-7ef9-48da-b259-4fd4af987177';

-- Capgemini: the date comes from job sites, not from a Capgemini page, so the text says so.
update public.jobs
set details = details || jsonb_build_object(
  'important_dates',
  'Reported last date: 26 December 2026, 11:59 AM (morning). Check the exact time in your Superset account.')
where id = 'bfd72999-3116-4181-9b2d-c9de9988ffaf';

-- Cisco: minimum qualifications from the official Cisco page, job 2030154.
update public.jobs
set details = details || jsonb_build_object(
  'eligibility',
  E'Bachelor''s degree::Needs 2 years of related experience\nMaster''s degree::No experience needed\nMust know::Test automation with Python, and optical technologies (DWDM, ROADM, line systems)')
where id = '09056edd-757d-493a-be05-5705b2138fbb';

commit;

select company, apply_url, details->>'important_dates' as dates, details->>'eligibility' as eligibility
from public.jobs where active;
