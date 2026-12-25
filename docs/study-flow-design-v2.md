# Study flow: design v2

> **24 December 2026:** the study flow now runs on live data and is the site's only frame after the landing page. It is light only: ignore anything below about dark mode, the dark panel, or having no backend. `CLAUDE.md` has the current rules.

The flow in `docs/study-flow-handoff.md` is right and stays. The look is not: the owner finds it far too basic, a big drop from the landing page. Raise the visual quality of every screen until it feels like the same product as the landing page (`src/pages/Home.tsx`, `src/pages/home/`), while staying calm enough to study in. Not a plain form, and not the old glossy site either.

This file overrides the "Visual rules" of the first brief where they differ. Everything else there still applies: routes, behaviour, copy rules, exports, access.

## The idea: a drive countdown desk

A student has a date coming. The one thing to remember is **the countdown**: company, days left and readiness, shown large on a strong dark panel at the top of Home. Everything around it is quiet and well made.

## What to do

1. **Brand.** Replace the text brand in the top bar with `/logo.svg` (light) and `/logo-light.svg` (dark), about 32 px high, with alt text and fixed width and height. Check which file suits which ground.
2. **Type.** Anton (already loaded, `"Anton", Impact, sans-serif`) for page titles and big numbers only: sentence case or capitals, but the same everywhere. Inter for all else. Scale: 56 (countdown number, 44 on phones), 36 (page title, 30 on phones), 20, 16, 14, 12. Use rem. Question text stays Inter, 20 to 22.
3. **Colour with meaning.** Keep the tokens and add only: a dark panel ground (`#130e0b` in light, `#29231d` in dark), the landing page's deep green, and one soft tint for each of the six skills for its icon tile, with a readable icon colour in both themes. Orange stays for the main action and the current progress. No raw colours in TSX.
4. **Home.** From 960 px: a wide main column and a narrow side column. Below that: one column.
   - Countdown panel: company, days left as the big number, date, readiness ring with its number, edit link. States: no date, drive day, date passed, no check yet (no invented readiness).
   - Today's task card: skill icon, task, about how long, the one orange button.
   - Skills: icon tile, name, a thin score bar, score or "Not started". A grid of small cards from 640 px, rows on phones.
   - Side column: the week with an honest day count, the next three plan days, the pass offer as a quiet card (hidden for members).
5. **Practice, Companies, Plan.** Same skill icons and tiles. Practice and Companies are picture cards: one drawn scene per skill and per company (`src/study/Art.tsx`), showing what the round or drive is like, never a real company logo. Small rows keep the icon and monogram tiles. Plan is a timeline: today stands out, done days are ticked.
6. **Skill, company and preview pages.** A proper header with the icon tile, two columns from 960 px where it helps, the numbered rounds as a clear sequence.
7. **Questions and check.** Stay the calmest screens. One card (`src/study/Question.tsx`) shows every question; its type and figure are listed by question id in `src/study/questionTypes.ts`, so a new question needs an entry there (a test checks this). Better spacing, segmented progress, stronger selected, right and wrong states. The result shows a ring with the score, the next step, then every answer (`src/study/Review.tsx`): a strip to jump by number and one card each, wrong ones open.
8. **Sign in and sign up.** From 960 px, a dark brand panel beside the form with one true line and the three steps of the flow. On phones, only the form. The submit button must stay visible at 360 x 640 without scrolling on Sign in.
9. **Passes.** Two pass cards side by side from 640 px, still real radio buttons. Clear total. The receipt feels finished.
10. **Motion.** Small and useful: press and hover feedback, the ring and bars filling once. Under 250 ms (ring up to 600), except the ease-in-out menu highlight and card focus, which may take up to 340, and icon animations, which play once and may take up to 600. Nothing under `prefers-reduced-motion`. No page-load reveals.

## Still banned

Gradients, blur, glass, glow, hard offset shadows, badges for decoration, confetti, videos, popups that open by themselves, fake numbers, fake testimonials, struck-through prices, "official", "guaranteed", "real questions". One orange button per screen. Text on orange is ink.

## Quality floor

- Text contrast 4.5:1 or better in light and dark. Targets 44 px or more. No sideways scroll at 360 px.
- Real `<progress>`, radios, checkboxes, `<details>` and `<dialog>` stay real. Visible keyboard focus. State never by colour alone. The ring has a text value.
- Keep the spacing utilities working: `:where(.st)` sets heading and paragraph margins to 0 on purpose; `.st-choice.right:has(input)` and `.wrong:has(input)` must win over the selected style.
- Every rule stays scoped under `.st` classes in `study.css`. theme.css forces Anton and capitals on headings with `!important`, so be explicit about which headings use Inter.

## Behaviour that must not change

`store.ts` and `data.ts` are fixed. Finishing today's skill marks the day done. After a result the main button is "Back to Home". Company changes only after setup is saved. Sign-out uses a full page load to `/`. The receipt hides the amount when unknown. Dialogs do not close on a backdrop click. All button and link names used now stay the same, because tests click them by name.
