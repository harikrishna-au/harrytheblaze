# Study flow: features v3

> **24 December 2026:** the study flow now runs on live data and is the site's only frame after the landing page. It is light only: ignore anything below about dark mode, the dark panel, or having no backend. `CLAUDE.md` has the current rules.

Four additions on top of `study-flow-handoff.md` (flow) and `study-flow-design-v2.md` (look). Both still apply, including everything banned there. The modern feel comes from useful tools, not effects: no glow, beams, particles, gradients or blur.

Three people build at the same time. Each edits only their own files. `store.ts`, `data.ts`, `progress.ts`, `mock/`, `App.tsx`, `main.tsx` and every page not listed are fixed. No new dependencies.

| Part | Files |
|---|---|
| A. Side menu and search | `ui.tsx`, `study.css`, `shell.css` (new), `Search.tsx` (new) |
| B. Round map | `RoundMap.tsx` (new), `map.css` (new), `pages/Home.tsx`, `pages/Companies.tsx` |
| C. Coding sheet | `pages/Coding.tsx`, `coding.css` (new) |

New CSS files are imported by the component that uses them, use the tokens from `study.css`, and prefix every class with `st-` under `.st`. B and C do not edit `study.css`.

## A. Side menu and search

- From 1100 px, screens with `<Frame nav />` get a fixed-width side menu (about 224 px, sticky, full height): logo, Search button, Home, Practice, Plan, Companies, Coding (`/coding-questions`); at the bottom, Get a pass (hidden for members) and Profile, or Sign in when signed out. The top bar is not shown at that width. Content stays centred in the space that is left, and the two-column pages still fit at 1280 px.
- Below 1100 px: today's top bar, plus a search icon button of 44 px with a name. Phones keep the four bottom tabs.
- Focus screens (`<Frame />` without `nav`) do not change: no menu, no search, no shortcut.
- One `aria-current="page"` per nav. `/practice/coding` marks Practice; `/coding-questions` marks Coding.
- Search opens with the button, or Ctrl+K / Cmd+K, on nav screens only. Show the shortcut hint only from 1100 px. Ignore the shortcut while another dialog is open.
- Build it as a native `<dialog>` with `showModal()`, holding the installed `cmdk` `Command` parts (import from `cmdk`, not the shadcn wrapper). Esc closes it and focus returns. Give it a visible Close button.
- Groups: Pages, Skills (`/practice/:id`), Companies (`/companies/:id`), Coding questions (go to `/coding-questions?q=<title>`). Render coding questions only once 2 letters are typed, 8 at most, and mark those that need a pass with the words "With a pass". Empty result: say nothing matched and suggest a company or topic name.
- Signed out, skills go to `/check` instead of a page that asks to sign in.

## B. Round map

The signature feature: the student sees the company's rounds as one path and where they are on it.

- `RoundMap({ company, scores, compact })` uses `roundSteps()` from `progress.ts` for every number and state. Never calculate or invent progress elsewhere.
- Horizontal from 760 px of its own width, vertical below (container query). An ordered list joined by a line. The line is solid up to the current round and dashed after it.
- Each stop: number (or a tick when ready), round name, skill icons with names, percent with a thin bar, and the state in words: "Ready", "You are here", "Later". Only the current stop is emphasised. No scores yet: "You are here" on round 1 and "Not started" in place of 0%.
- Under it, one sentence: what "Ready" means (a last score of 3 out of 5 or better in every skill of the round) and that it is our practice estimate, not the company's cut-off.
- **Home**: inside the dark panel, under the countdown and today's task. Today's task and the one orange button come before the map, so they stay on the first screen. The map on Home has no practice link of its own, so it never competes with today's task. The skills list below stays.
- **Company page**: the map replaces the current numbered list of rounds, keeping each round's `what` text, for signed-in and signed-out visitors. Signed out: no states or percentages, only the rounds and skills.
- Motion: the line draws once, 500 ms at most, only under `prefers-reduced-motion: no-preference`. The days-left number may count up once with the same rule; the real number must be in the HTML from the start for screen readers.

## C. Coding sheet

- Top card: a solved ring, then Easy, Medium and Hard with solved of total and a thin bar each, all from `codingProgress()`. Beside it, **Up next**: the first unsolved question with its topic and difficulty, one orange button "Open question" (external link, new tab) and a "Mark solved" button. All solved: say so.
- Tools row: search box, difficulty (All, Easy, Medium, Hard) and status (All, Not solved, Solved) as real form controls. Read and write them in the URL as `q`, `level`, `status`, with `replace`, and keep `company`. `?q=` arrives from search and must work on load.
- With any filter on, show one flat list of matches with topic names and a count ("12 questions") announced politely. Matches that need a pass are listed after the open ones, without a tick box, with the words "With a pass" linking to `/full/coding`. Show 30 at a time with a "Show more" button. No match: say so, with a "Clear filters" button.
- With no filter: the topics as now, each with a thin progress bar. The company picks section stays.
- The page keeps one orange button, so the pass card at the bottom uses a plain one.

## Quality floor

The same as v2: contrast 4.5:1, 44 px targets, no sideways scroll at 360, 760 or 1280 px, keyboard use throughout, light and dark. Text sizes from the v2 scale only. Existing button and link names stay as they are.
