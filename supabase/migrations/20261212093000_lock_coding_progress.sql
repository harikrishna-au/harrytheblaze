-- Apply after the frontend and Arena server are using /api/candidate/coding.
DROP POLICY IF EXISTS "coding_progress is app-scoped by user_id" ON public.coding_progress;
REVOKE ALL ON public.coding_progress FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.coding_progress TO service_role;
NOTIFY pgrst, 'reload schema';
