# Coding 50 launch pilot

## One student journey

1. Share a college-specific QR link to EIC-01: `npm run campus:qr -- your-college-slug`. The command writes an SVG and its URL under `docs/campus-qr/`.
2. A new student scans it, signs up, and returns to that same question. The UTM tags survive sign-in and are saved with first-party analytics events.
3. The student runs the visible example, submits against all tests, sees Bunty celebrate, then opens the next question or returns to the list. The solved mark and submission history should still be there on a second device.
4. Review **Admin → Analytics → Coding 50 journey** and **Campaigns and campus QR codes**. Solvers count a first accepted submission, not a page view. Campaign attribution uses a browser ID; switching devices may split one student's journey.

For Meta, use the same question link with `utm_source=meta&utm_medium=paid_social&utm_campaign=campaign-name`. Keep the ad promise about the free coding question, and verify the ad account's Pixel and consent flow in Events Manager before spending.

## Release checks

- Local: run `npm run test:launch`, `npm run build`, and the Arena backend tests before release.
- Web: sign out, open a tagged EIC-01 link, sign up, and confirm the editor opens at EIC-01 with the campaign query intact. Repeat on a phone.
- Arena: run `npm run test:smoke` from `arena-server` with `TEST_ARENA_URL`, `TEST_CLERK_TOKEN`, and `TEST_FRIEND_TOKEN` pointing at a disposable staging service and two disposable accounts. This checks account isolation and a two-person room.
- Judge0: run `npm run test:judge0-live` from `arena-server` with `TEST_ARENA_URL`, `TEST_CLERK_TOKEN`, `TEST_CLERK_TOKEN_SECOND_DEVICE` (the same disposable account in a fresh session), and `TEST_FRIEND_TOKEN` (a different disposable account). It runs EIC-01's visible test in JavaScript, Python, Java and C++, submits JavaScript against all 50 cases, then verifies saved progress and history from the second session and isolation from the friend. It writes one submission to the first account.
- To test the actual production Judge0 configuration, additionally set `TEST_ALLOW_PRODUCTION=yes` and `TEST_DISPOSABLE_ACCOUNT_ID` to the first token's Clerk user ID. These guards prevent an accidental production submission. Do not use a real student's account.
- Analytics: deploy the `admin-analytics` Supabase function with this release. A successful code submission should create `coding_submit` and, only on the first accepted solution, `question_done`. Check campaign totals after a normal browser session with Do Not Track off.
- Admin → Analytics → **Check coding now** runs a tiny program through the deployed Judge0 connection without saving a student submission. A green result checks the provider link only; the 50-case submission and fresh-session smoke above are still required before a campus demo.
- Premium: use a designated test purchase and verify checkout, entitlement, and receipt/refund handling before advertising paid features. Do not use a real student account for this.
- Interviews: the new case study and group discussion cards remain unavailable until the deployed AWS service returns those types from `/api/interview/capabilities`. This prevents the existing AWS build from silently starting an HR interview instead.

## Pilot notes

Have 20–30 students try the journey without coaching. Record whether they opened a question, ran code, submitted, solved, and returned the next day. Note each failure with the device and browser. Treat the first cohort as a baseline; choose ad budget and conversion targets from observed data.
