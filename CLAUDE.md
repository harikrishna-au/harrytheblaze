# you're selected: notes for coding agents

This is a React, Vite, TypeScript and Tailwind site (youreselected.in) for campus placement prep. The code arena server lives in `arena-server/`.

## Modern web guidance

The Modern Web Guidance skill (from the Chrome team) is installed in `.claude/skills/modern-web-guidance`. Use it before writing any HTML, CSS or client-side JavaScript, and prefer the native platform feature it recommends over a library.

**Browser support:** this project's Baseline target is Baseline Widely available. Students use a wide range of phones and older laptops, so only use newer features when they are feature-detected and degrade gracefully.

## Look and feel

- The site uses one visual language: the tokens in `src/app/app.css` (`.ws`), square corners, ruled cards with a hard shadow, orange accent, Anton headings. The code arena lobby follows the same tokens. Do not introduce a second theme.
- Light and dark both follow the shell's theme switch.
- Only the live code editor (`/arena/session/…`) is full-screen and always dark.
