# Candidate journey rollout

The plan and daily activity now sync through authenticated Arena API routes. The 327-question checklist also uses those routes, so the browser no longer needs direct access to `coding_progress`. Render must have `SUPABASE_SERVICE_ROLE_KEY` set. Browser-only checklist data from an older version cannot be attributed to an account and is not imported automatically.

## Release order

1. Apply `20261212090000_candidate_state.sql` in the Arena Supabase project. Check that `candidate_state` exists and only `service_role` can access it.
2. Deploy the Arena server and the web app from the same release. Deploy the FastAPI interview service through AWS SAM before exposing the new interview options in the web app. Confirm `/api/candidate/state` and `/api/questions/availability` return 401 without a Clerk token. A signed-in account should load its plan, activity and coding checklist on two devices.
3. Run `npm run test:smoke` from `arena-server` against a **disposable staging environment** with `TEST_ARENA_URL`, `TEST_CLERK_TOKEN`, and `TEST_FRIEND_TOKEN`. It changes and restores candidate data and creates a private room; do not run it against a real candidate account.
4. Once the new web app and Arena server are live, apply `20261212093000_lock_coding_progress.sql`. This removes the old permissive browser policy. Check that direct anon reads fail and authenticated API reads still work.

The case study and group discussion options use the existing premium interview service. Group discussion is a solo simulation with fictional participants. A real multi-person discussion would require separate room and moderation work.

The 50 Everyday India questions contain 2,500 tests. CI compares all stored answers to the reference oracle. A live Judge0 run still needs a deployed server with a valid RapidAPI key; the repository tests mock that provider.
