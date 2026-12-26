# you're selected: notes for coding agents

This is a React, Vite, TypeScript and Tailwind site (youreselected.in) for campus placement prep. The code arena server lives in `arena-server/`.

## Modern web guidance

The Modern Web Guidance skill (from the Chrome team) is installed in `.claude/skills/modern-web-guidance`. Use it before writing any HTML, CSS or client-side JavaScript, and prefer the native platform feature it recommends over a library.

**Browser support:** this project's Baseline target is Baseline Widely available. Students use a wide range of phones and older laptops, so only use newer features when they are feature-detected and degrade gracefully.

## Look and feel

- Light only. There is no dark mode, and no black banners, panels or buttons after the landing page. Only the live code editor (`/arena/session/…`) is full-screen and dark.
- Every page after the landing page sits in one frame, `Frame` in `src/study/ui.tsx`: side menu, phone tabs, company switch, search. Four places everywhere: Home, Practice, Guruji, Jobs (`PLACES`). Do not add a fifth. Do not add a second shell or theme.
- Screens in `src/study/` use the tokens in `study.css`: Anton for page titles and big numbers, Inter for the rest, rounded cards, a coloured icon per skill, a warm panel for the one thing that matters, no hard shadows, one orange button per screen.
- Icons: `Icon3d` (`src/study/Icon3d.tsx`, files in `public/icons3d`) draws each tool and skill on its own colour, from about 50 px up. Smaller places keep the line icons (`SkillTile`), and page bands and skill cards keep the flat scenes in `Art.tsx`. New drawings go through `scripts/make-icons3d.mjs`: soft clay render, on white, the tool's main colour with one orange accent.
- Cards that open something use the soft shadow `--lift`, not an outline. Only floating menus (top bar, phone tabs) are frosted.
- Say where AI is used. Guruji's steps are rules; anything AI wrote or scored says so.
- Pages built earlier use `<Frame classic />`, and `src/study/classic.css` recolours them to match. New work goes in `src/study/`.
- The long legal notice lives on `/terms` (`src/study/pages/Legal.tsx`) and the landing page only. The frame's footer is four links. Do not add notices or test-build labels to every screen.
- The landing page (`src/pages/Home.tsx`, `src/pages/home/`, `landing.css`) has its own opening and story on the same tokens. `Roll.tsx` is the shortlist: sample names roll past and stop at the visitor's own line, which they can type on. It is never saved, and never says they were selected. `Story.tsx` shows one company from apply to result on one screen: it plays through once, with a pause button, and stops when a step is chosen. The page ends on the same list. Motion is plain CSS, tied to the scroll only where the browser supports it, and anything longer than five seconds has a pause button. `home.css` and `ui.tsx` are the older look and are only for `/start/…`. There is no splash video: the list is the opening.

### Study flow (`src/study/`)

- `store.ts` holds the state every screen reads. The plan, scores and practice days are saved in `htb_plan_v1` and `htb_activity_v1`, which `candidateSync` copies to the account. `live.tsx` feeds in the account, the pass and solved questions.
- Everything for sale has one order page: `/pass` for passes, `/playbook` for the Infosys SE Playbook (₹99, also part of every active pass). `Offers.tsx` draws the offer cards. Link to these, do not open payment pop-ups.
- The Infy Pass (₹199, 60 days) opens Infosys preparation only: the Playbook and mock, every coding question, the HackWithInfy guides. It is `infy` on the study state, never `pass`, and is kept in `infy_passes`, never `is_premium`. Use `opensCoding(state)` for coding questions and `InfosysRoute` for Infosys pages. Its coupons are in `infy_coupons`, managed in `/admin` → Payments, and work on no other pass.
- One company is on screen at a time. The plan keeps the others in `profiles`, each with its own date, finished days and stage; scores, sets and mistakes are shared. Change company only with `switchCompany` (or `companyPatch` inside a larger `update`), never by setting `company` alone. `GENERAL` is for students without a company, and students can add their own (`addOwnCompany`): both come back from `getCompany` but are never in `COMPANIES`, so they stay off public pages. We never make up rounds for a company we do not know.
- A company in the link (reel, job, company page) becomes the plan at sign-up (`startFromLink` in `store.ts`), so it is not asked again.
- `drive.ts` is how Guruji decides the day: at most three steps, in order, each with its reason. Plain rules, no AI, tested in `test:ui`. Practice screens record what was finished through the store's save functions; do not mark steps done anywhere else.
- `StageBar.tsx`: Apply, Prepare, Test, Interview, Result. Only the student moves it.
- `tools.tsx` lists every tool once. `skills` or `only` on a tool decides which companies show it; Home and `/more` both read it.
- Home (`pages/Home.tsx`): the day, the open job, the rounds, the company's tools, one offer. Keep it to these. `HomeAlert` shows one alert at a time, the most serious first. Cards with nothing real to show stay hidden. `Install.tsx` offers the app on Home, at most every two weeks.
- Job pages (`pages/Job.tsx`, `/placement/:code`) are where most people arrive, nearly all on phones and inside Instagram. The page stays in the first download. Its server-drawn first paint is in `api/placement-meta.ts`: change both together. A job past its last date turns into preparation for the test. `/prepare/:company` (`pages/FirstTry.tsx`) is three free questions before sign-up: it shows a score, never a level.
- One reminder to get a pass may slide in, at most once a day (`Reminder.tsx`), sooner once they have finished a round: never during a question, game, interview or payment, and never on a page that already shows an offer.
- Every AI-scored practice ends in `AiReport.tsx`.
- Guruji (`src/study/guru/`) is the site's assistant, on every page with the menu. `brain.ts` answers from the student's own plan with plain rules; only a question no rule fits goes to the AI (`agent-guru`). `tours.ts` holds the site tour and "Explain this page": when a screen changes, check its stops still point at something (`data-guru="…"`). He is animated (`useLively.ts`): he greets, fidgets, naps, and on computers says one short line on some pages (`tips.ts`), once per page in a visit, with an × that quiets him for three days. On phones he only speaks when something is finished, so he never covers a page. His chat never opens by itself. His own page is `/guruji`; on phones his button is also in the top bar.
- Questions live in `sets.ts`: four sets of five per skill, the first two free. Wrong answers go to the mistakes notebook (`missed` on the plan) until answered right.
- Jobs (`/hiring`, `pages/Jobs.tsx`, `src/study/jobs/`): one list with filters kept in the address, saved and applied roles, and a match score. `filters.tsx` is the filter bar: one button per filter that shows what is picked, opening a small panel on wide screens and a sheet on phones; the count beside each choice allows for every other filter. `match.ts` holds the scoring as plain rules: no shared skill is 0, nothing is ever added for show, and every score can be explained. Free students see scores on the 3 newest roles, a pass shows all. `/radar` redirects here; `RadarPage.tsx` and `NowHiring.tsx` are no longer used.
- `/more` (`pages/More.tsx`) is the site as a four-stage road with the student's own progress on each tool. A new tool goes into one of its stages in `tools.tsx`; one with no score of its own also goes in `opened.ts`.
- Page headers use `PageHeader art tone` with a scene from `Art.tsx`. New sections are styled in `sections.css`.
- Other asks and offers live in the page and never open by themselves: `Ask.tsx` for feedback, `Offers.tsx` for passes, at most one of the two on a result screen. `rest()` and `resting()` in `src/lib/feedback.ts` keep them from repeating.
- Lists are searched and narrowed with `SearchBox.tsx` and the `st-pill` buttons in `filters.css` (Jobs and Coding questions). A few choices are plain buttons; many go in a panel, as on Jobs.
- Sign in and create account (`pages/Auth.tsx`, `auth.css`): the fields are Clerk's own, styled through its stable `cl-` class names. `mock/clerk.tsx` uses the same names, so `dev:ui` shows the real look.
- Profile (`pages/Profile.tsx`, `profile.css`): who they are, their company, their pass, then four tiles and the account list. `pages/Activity.tsx` is the calendar, linked coding sites and arena; `pages/ResumeDetails.tsx` only shows what the resume builder saved. The account window is Clerk's own, in the colours of `clerkLook.ts`.
- Companies are shown by their name in our own big grey letters, dark once picked (`CompanyPicker.tsx`). No pictures of companies, and never a logo, a company's own lettering or its colours. The test date is picked on `DriveCalendar.tsx`.
- Mobile numbers (`contact.ts`, `ContactForm.tsx`, the `student-contact` function, table `student_contacts`): always optional, for account safety (sign-in codes later). WhatsApp reminders are a separate tick, never ticked for them: message only where `whatsapp_at` is set. The numbers are not verified, so never trust one for sign-in until it is. New students are asked on setup, others once on Home and once more after two weeks (`mayAsk`). Nothing asks until the function has answered. Never use numbers from the feedback form for this, and never log one.
- Keep pages short, on phones above all: about three screens, never a long stack of cards. `compact.css` turns cards into grids or a row to swipe on phones. A list longer than about eight goes in `<Short>` (`Short.tsx`), which shows what is still to do first and has one button for the rest.
- Prices come from `usePasses()`, never from `data.ts` directly.
- `npm run dev:ui` runs the whole site with a pretend sign-in and backend (`src/study/mock/`). `/test` there switches between sample students. Only the network is faked, so it exercises the real code.
- `npm run test:ui` tests the store, plan and questions.
- The flow is in `docs/study-flow-handoff.md`, the design in `docs/study-flow-design-v2.md`.
