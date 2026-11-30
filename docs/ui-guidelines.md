# Harry The Blaze: UI guidelines

The rule set for the product screens (everything after sign-in, plus the problem list). The marketing pages keep their own look; they borrow the colours and the sharp corners, nothing else.

## 0. What we are building

A place an Indian engineering student opens **every day** during placement season: solve today's problem, see the streak, see how many days are left to the drive. Think of the daily habit of LeetCode, the clean problem list of HackerRank and the topic depth of GeeksforGeeks, made for Indian drives (TCS, Infosys, Wipro, Accenture, Cognizant, Capgemini, HCLTech).

Who uses it: final and pre-final year students, 20 to 24, mostly on a mid-range Android phone, often on mobile data, often at night, often with a drive date they are afraid of.

The one job of every screen: **get the student to their next useful 20 minutes in one tap.**

## 1. Principles

1. **Return value over first impression.** A screen is judged on its hundredth visit, not its first. No intro animations on the product screens.
2. **Dense, then quiet.** Lists are compact (44 px rows, 14 px text). Everything around a list is quiet. One thing per screen is allowed to be loud.
3. **Today first.** The default landing for a signed-in student is Today, not a menu.
4. **Progress is visible and honest.** Counts come from data, never typed. If it is an estimate, say so.
5. **Mobile is the main device.** Design at 360 px wide first. Thumb reach: primary actions at the bottom half.
6. **Light and dark are equals.** Students practise at night. Both themes are tested, not one derived from the other.
7. **Sharp and flat.** Square corners, 1 px borders, no decorative shadows. Hard offset shadow only on the single primary action of a screen.
8. **Say less.** Sentence case, plain verbs. A label is only there if the user would otherwise be unsure.

## 2. Foundations

### Colour (tokens live in `src/app/app.css`)
| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f5f5f3` | `#0e0e0c` | page |
| `--surface` | `#ffffff` | `#151513` | panels, rows |
| `--raised` | `#efeeea` | `#1d1d1a` | hover, table head |
| `--line` | `#e1dfd9` | `#2a2a26` | 1 px borders |
| `--line-strong` | `#15140f` | `#f2f1ec` | focus, selected, primary border |
| `--text` / `--text-2` / `--text-3` | `#15140f` / `#55524b` / `#7a766d` | `#f2f1ec` / `#b5b2a8` / `#8b887e` | body, secondary, hints (all pass 4.5:1 on their surface) |
| `--accent` | `#f4581f` | `#ff6a33` | primary action, today, streak. Never for body text |
| `--easy` / `--medium` / `--hard` | `#16715b` / `#9a6408` / `#b4322a` | `#4cc3a3` / `#e0a93b` / `#f0776e` | difficulty only |

Rules: flame is for **one** primary action per screen plus the today marker. Difficulty colours are used for difficulty and nothing else. Never put coloured text on the accent.

### Type
One family: **Inter**, with tabular numerals on every number. No second display face in the product.
| Role | Size / line | Weight |
|---|---|---|
| Page title | 28 / 34 | 650 |
| Section title | 18 / 24 | 600 |
| Body | 14 / 21 | 400 |
| Dense row | 14 / 20 | 500 title, 400 meta |
| Caption | 12 / 16 | 400 |

Sentence case everywhere. No all-caps labels. Line length at most 70 characters. Numbers (streak, counts, days left) may be set larger, in 650 weight.

### Space, shape, depth
- 4 px grid: 4, 8, 12, 16, 24, 32, 48. Row height 44 px (touch minimum). Gutters 16 px mobile, 24 px desktop.
- Radius **0**. The only round things are real circles: avatars, status dots.
- Borders 1 px `--line`. Selected or focused: 2 px `--line-strong`.
- Shadow: none, except the primary button (3 px hard offset in ink, sinks on press).

### Icons
Lucide, 16 px in rows and 20 px in navigation, 1.75 stroke. An icon never stands alone without an accessible name.

### Motion
Only motion that answers an action: a tick drawing in, a row expanding, a count changing. 120 to 180 ms, ease-out. Nothing moves on page load in the product screens. `prefers-reduced-motion` turns all of it off.

## 3. Layout

- **Shell:** 56 px top bar (search, streak, theme, account) and a 220 px left sidebar on desktop (1024 px and up). Below 1024 px the sidebar becomes a 56 px bottom tab bar with five items.
- **Navigation, in this order:** Today, Problems, Companies, Plan, More (Mocks, Games, Connect, Blog). Same order everywhere.
- **Content width:** lists up to 960 px, reading text up to 70 characters. Two columns only from 1100 px (main plus a 320 px side rail).
- **Breakpoints:** 360 (design base), 640, 1024, 1280.

## 4. Components

- **Problem table.** Columns: status, title, topic, difficulty, source. On mobile: status, title with topic under it, difficulty at the right. Rows are real links or buttons with a visible focus ring. Filters: search (`/` focuses it), difficulty, topic, status. Locked rows look locked and say how many more exist.
- **Status mark.** A 20 px square with a tick when done. Never colour alone.
- **Difficulty chip.** Text plus colour (never colour alone), square, 12 px.
- **Register.** The signature: a 12-week ruled attendance sheet. One column per week, seven rows (Mon to Sun), an ink tick on every day with practice, a flame ring on today. Always paired with the streak count and a text summary for screen readers.
- **Streak chip.** Flame icon plus number, in the top bar. Tapping opens Today.
- **Daily problem card.** Title, topic, difficulty, source, two actions: Solve (primary) and Mark done. Same problem for everyone on a given date.
- **Buttons.** Primary (flame, hard shadow, one per screen), secondary (border), ghost (text). Minimum 44 px tall.
- **Inputs.** 44 px tall, 1 px border, focus 2 px `--line-strong`. Labels above, always visible.
- **Empty states.** Say what to do next, with one action. "Nothing solved yet. Start with today's problem."
- **Errors.** Say what happened and how to fix it. No apologies, no jokes.
- **Paywall row.** Inline in the list, never a modal on first contact. Shows the count it unlocks.

## 5. Patterns

- **The daily loop:** open, see Today, tap Solve, come back, tap Mark done, watch the register fill. That loop must work in under 10 seconds of attention.
- **First run:** no tour. Today shows the daily problem and one line: "Set your drive date to get a plan." Everything else is discoverable from the sidebar.
- **Signed out:** the register, the streak and the plan work on this device with no account. Ticked problems are kept only after sign-in, and a quiet line says so.
- **Offline:** the shell, Today and the problem list load from the installed app; links out need a connection and say so.

## 6. Copy and legal rules

- Plain verbs: Solve, Mark done, Unlock, Set drive date. The same action keeps the same name everywhere.
- Never "real questions", "actual exam", "official", "guaranteed", "leaked". Say "practice problems", "in the style of", "commonly reported".
- Never show a struck-through price unless the higher price was really charged.
- Never show a testimonial unless the person agreed and we hold proof.
- No company logos. Company names only as plain text.
- The independent-platform note (`LegalNote`) is on every footer.
- Numbers in copy come from data (counts) or are left out.

## 7. Accessibility and performance (Indian-device budget)

- Contrast 4.5:1 for text, 3:1 for borders and icons that carry meaning. Both themes.
- Every control reachable by keyboard with a visible 2 px focus ring. Touch targets 44 px.
- No information by colour alone (difficulty is also text, status is also a tick).
- No heavy images, no video autoplay, no blur or backdrop filters on product screens.
- Budgets: product screen under 200 KB of JavaScript after the shell loads, first useful paint under 2 s on 4G, lists render 300 rows without lag (virtualise beyond that).
- Respect `prefers-reduced-motion` and `prefers-color-scheme` on first visit.

## 8. Before you merge a screen

- [ ] Works at 360 px, 768 px and 1280 px, in light and dark
- [ ] One primary action only
- [ ] No radius, no decorative shadow, no all-caps labels, no numbered decoration
- [ ] Copy follows section 6, sentence case
- [ ] Keyboard: tab through everything, focus always visible
- [ ] Empty, loading and error states written
- [ ] Counts come from data

## 9. What is built, and what is next

Built (see `src/app/`): the shell with light and dark themes, Today with the daily problem and the register, the problem table with search, topic, difficulty and status filters (state kept in the URL), keyboard `/` for search, and the paywall row. Path, Plan, Companies and each company page now sit in the shell in the Gurukul theme (design system: Gurukul artifact). Games, mocks, AI interview and Connect still use the marketing look.

## 10. Roadmap to LeetCode and HackerRank level

What the guidelines above can ship now: shell, Today, register, problem table, themes. What needs engineering and a legal decision first:

1. **In-browser editor and judge** (Monaco plus a sandboxed runner such as Judge0 or Piston). Needs backend, abuse protection and cost control.
2. **Our own problem statements.** Linking out to LeetCode and GeeksforGeeks is safe. Hosting statements means writing them ourselves, not copying.
3. **Company tracks** with ordered lists, not just tags.
4. **Weekly contest and a college leaderboard.** Students open an app for people they know.
5. **Editorials and discussion**, moderated, with the takedown process.
6. **Spaced repetition:** the problem you got wrong comes back in 3 days.
7. **Reminders** by PWA push or WhatsApp (with consent), timed to the evening.
8. **Hindi and regional-language UI** for interview prep.
