# Study flow: build brief

> **24 December 2026:** the study flow now runs on live data and is the site's only frame after the landing page. It is light only: ignore anything below about dark mode, the dark panel, or having no backend. `CLAUDE.md` has the current rules.

Branch `ui/study-flow`. Rebuild everything after the landing page as a clean, plain, study-focused UI, with mock data and no backend. The landing page (`src/pages/Home.tsx`, `src/pages/home/`) stays exactly as it is.

Users: Indian engineering students, 20 to 24, mostly on mid-range Android phones, often stressed about a drive date. The look they already know is LeetCode, Coursera or a Google form. "Boring" is the goal: familiar, calm, obvious.

## Rules

1. Edit only `src/study/**`. Do not touch any other file. `package.json`, `vite.config.ts` and `.gitignore` are already set up.
2. No new dependencies. No network calls. No real keys, sign-ins or payments.
3. Do not commit, push, switch branch or deploy.
4. Read the Apple design skill first (`SKILL.md`, then `references/hig/layout.md`, `typography.md`, `color.md`, `accessibility.md`, `buttons.md`, `lists-and-tables.md`, `onboarding.md`). Use its principles for hierarchy, spacing and restraint. Do not copy iOS chrome, glass or blur.
5. This brief replaces the "Look and feel" section of `CLAUDE.md` (hard shadows, square corners, Anton) for `src/study/` only.
6. Browser target: Baseline Widely available. Prefer native elements (`<dialog>` with `showModal()`, `<progress>`, `<details>`, real `<form>`s) over libraries.

## Visual rules

- Keep the palette and Inter. Tokens are in `study.css`; use them, never raw colours in TSX.
- Five text sizes only: 28, 20, 16, 14, 12 px. Sentence case. No all-caps.
- One column, 720 px at most. Space and thin dividers separate things. At most one boxed card per screen.
- One orange (`.st-btn.main`) button per screen. Everything else is a plain button or link. Text on orange is ink, never white (white is 3.4:1).
- No gradients, blur, decorative shadows, page-load motion, mascots, tours, popups that open by themselves, or badges.
- Corners: 12 px cards, 8 px controls. Touch targets at least 44 px.
- Light and dark both work.

You may refine `study.css` within these rules for better hierarchy and appearance.

## Already written (keep, improve only if needed)

| File | What it has |
|---|---|
| `store.ts` | State in localStorage, `useStudy`, `update`, `saveScore`, `toggleSolved`, `togglePlanDay`, `buyPass`, `signOut`, `planEnd`, `defaultRatings`, `targetCompany`, `TEST_USERS`, `loadTestUser` |
| `data.ts` | `questionsFor(skill)`, `SHORT_LABEL`, `PASSES`, `TEST_COUPONS`, `FULL_ITEMS`, `fullItemsFor`, `mainFullItem` |
| `study.css` | All styles, scoped under `.st` |
| `ui.tsx` | `Frame` (with or without nav), `Page`, `Back`, `RowLink`, `RequireUser`, `niceDate`, theme helpers |
| `pages/Auth.tsx` | `Login`, `Signup`, `Verify`, `Forgot`, `Field` |
| `mock/` | Stand-ins for Clerk and Supabase |

Small fix needed in `Verify`: when `user` is already set, go to the return path instead of `/signup`.

Reuse from the main app, do not copy: `COMPANIES`, `SKILLS`, `SKILL_IDS`, `buildPlan`, `daysBetween`, `addDays`, `todayISO` from `@/lib/companies`; `DIAGNOSTIC_QUESTIONS`, `evaluateDiagnostic` from `@/pages/plan/diagnostic`; `CODING_TOPICS`, `FREE_IDS`, `FREE_COUNT`, `TOTAL_PROBLEMS` from `@/pages/coding-questions/data`; `readTarget`, `rememberTarget` from `@/lib/targetCompany`; `safeReturnPath` from `@/lib/authReturn`.

## To build

`main.tsx` (entry: same CSS imports as `src/main.tsx`, `HelmetProvider`, no trackers, no service worker) and `App.tsx` (router).

Two kinds of screen: **nav** screens use `<Frame nav />`; **focus** screens use `<Frame />` so nothing competes with the task.

| Route | Frame | Access | Screen |
|---|---|---|---|
| `/` | none | all | The existing `Home`, untouched. If the URL has `?checkout=drive` or `season`, go to `/pass?plan=…` (keep `coupon`) |
| `/login` `/signup` `/verify` `/forgot` | focus | signed out | Done, in `Auth.tsx` |
| `/setup` | focus | signed in | One page: company (prefilled from `readTarget()`), drive date, or "I don't know the date yet". Then go to `return_to`, default `/today`. Also used to edit later |
| `/today` | nav | set up | Home, see below |
| `/practice` | nav | set up | Six skills as rows, most important for the company first, with last score |
| `/practice/:skill` | nav | set up | Free set (main button), then the paid practice as rows to `/full/:id`. Coding also links to `/coding-questions` |
| `/practice/:skill/start` | focus | set up | Question runner, feedback after each answer |
| `/coding-questions` | nav | all | Topics as `<details>`; free questions with a tick box and an external link; how many more a pass opens. `?company=` is accepted |
| `/check` | focus | all, no sign-in | Readiness check with `DIAGNOSTIC_QUESTIONS`, answers shown at the end. Asks for a company first if none is known; accepts `?company=`. Signed-out students see their result, then "Create a free account to save this" |
| `/plan` | nav | see text | Signed out: go to `/check`, keeping the query. Set up: the days from `buildPlan`, today first, each with a tick box; past days folded |
| `/companies` `/companies/:id` | nav | all | List; then rounds, what to practise in order, tips, FAQ. Public, because the landing page links here. Main button: prepare for this company |
| `/full/:id` | nav | all | Preview of one paid item: what is inside, one sample question, what you get back, price. Never a popup. With a pass it says the round opens here in the live app |
| `/pass` | focus | all | Both passes as radio buttons, what is included, coupon, total, pay. Signed out: `/login?return_to=…` keeping plan and coupon |
| `/pass/done` | focus | signed in with a pass | Receipt: pass, end date, one button to continue |
| `/profile` | nav | signed in | Name, email, company and date (edit), pass, theme choice, sign out |
| `/test` | focus | all | Buttons for each entry in `TEST_USERS` |
| `/games` `/ai-interview` `/dashboard` `/dashboard/:id` | | | Redirect to `/practice/cognitive`, `/practice/interview`, `/today`, `/companies/:id` |
| `*` | nav | all | "This page is not part of the UI test", with a link home |

### Home (`/today`)

Answers four questions in this order, and nothing else:
1. **How long is left?** Company, days left, date, and an edit link. No date: ask for it in one line.
2. **What do I do now?** The one card, the one orange button. No check yet: the 5-minute check. Otherwise today's plan task, linking to that skill. If today is done, say so and offer the weakest skill.
3. **Where am I weak?** Skills this company tests, with the last score or "Not started".
4. **What does a pass add?** One plain row from `mainFullItem()` with the price. Hidden for members.

Also show the last seven days of practice (`.st-week`), small.

### Question runner

One question at a time. "Question 2 of 5" and a `<progress>`. Options are radio buttons in a `<fieldset>`. "Check answer", then right or wrong in words as well as colour, the explanation, then "Next question". Leaving after the first answer asks first, in a `<dialog>`. The end screen shows the score, every wrong answer with its explanation, and one next step. Refreshing or going back must not crash it. An unknown skill in the URL shows the not-found page.

### Payment

Never contact Razorpay. "Pay" opens a `<dialog>` headed "Test payment" with: succeed, fail, close. Fail and close return to `/pass` with the same pass still chosen and a plain message that nothing was charged. A coupon shows its effect on the right pass, or says which pass it works on.

## Copy

Short, plain verbs. The same action keeps the same name. Never "official", "real questions", "guaranteed". Say "practice" and "-style". Do not invent numbers, testimonials or features: describe paid items only with what is in `FULL_ITEMS`. No struck-through prices.

## Done when

- `npx tsc --noEmit -p tsconfig.app.json` shows no error in `src/study/`
- `npm run build:ui` passes, and `npm run build` still passes
- The whole path works: landing, sign up, code, setup, home, practice, result, preview, pay, receipt
- Every screen works at 360 px and 1280 px, in light and dark, by keyboard alone
- `git status` shows changes only in `src/study/` beyond what was there at the start

Finish with a short list of what you built and anything you left out.

## Files and exports

Three people build this at the same time. Each edits only their own files. Screens are named exports.

| Part | Files | Exports |
|---|---|---|
| A | `main.tsx`, `App.tsx`, `study.css`, `ui.tsx`, `pages/Auth.tsx` (the `Verify` fix), `pages/Home.tsx`, `pages/Account.tsx` | `Home.tsx`: `Today`. `Account.tsx`: `Setup`, `Profile`, `TestStudents`, `NotFound` |
| B | `pages/Practice.tsx`, `pages/Runner.tsx`, `pages/Check.tsx`, `pages/Coding.tsx` | `Practice.tsx`: `PracticeList`, `PracticeSkill`. `Runner.tsx`: `Runner`. `Check.tsx`: `Check`. `Coding.tsx`: `CodingQuestions` |
| C | `pages/Plan.tsx`, `pages/Companies.tsx`, `pages/Full.tsx`, `pages/Pass.tsx` | `Plan.tsx`: `Plan`. `Companies.tsx`: `CompanyList`, `CompanyPage`. `Full.tsx`: `FullPreview`. `Pass.tsx`: `Pass`, `PassDone` |

`App.tsx` imports every screen by these names and owns all routes, frames, guards and redirects. `store.ts` and `data.ts` are fixed: nobody changes them. B and C import `NotFound` from `./Account` for unknown ids. B and C use the classes already in `study.css` and list any style they were missing at the end.

## 24 December 2026: Guruji, sets and new sections

- New screens: `/progress`, `/mistakes`, `/mistakes/start`. `/practice/:skill/start?set=<id>` opens one set.
- Guruji needs one deploy to answer open questions with AI: `supabase functions deploy agent-guru agent-prepare agent-recovery agent-opportunity` (they share `_shared`). Until then he uses his own rules, and says so when he does not know. Limits: 10 AI answers per student per day, inside the shared daily budget of all coaches.
- `candidateSync` now marks progress the server has not confirmed (`htb_candidate_unsaved`) and sends it on the next visit, so a slow server cannot replace newer work with an older copy.
