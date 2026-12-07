# The three coaches: design

Guruji, Captain and Buddy are personal guides that live in the corner where Bunty sits. When a student
opens their part of the site, Bunty steps aside and that coach arrives, says something that fits the page
and the student, and can be tapped to open a side panel with their own tools.

This file records the thinking, so the build stays consistent. It was written before the code.

## 1. The idea in one paragraph

A student does not want "an AI". They want someone who knows where they are and says the next useful thing.
So each coach has a territory (the pages where they are the right person), a briefing (what they know about
this student right now), a voice, and a panel (what they can do for you). Plain code decides what is true
and what to suggest. The model only helps phrase things, and only where we already pay for it.

## 2. Territories: who owns which page

| Coach | Job | Pages |
|---|---|---|
| Guruji | Teaches. Improves your skills. | Coding problems, Today, Games, Communication tests, Mock tests, HackWithInfy, Infosys pages, Dashboard, Study plan, AI interview (lobby only) |
| Captain | Leads you into applying and shows the way. | Companies, Company pages, Resume builder, Job match, Placement, Talk to a senior |
| Buddy | Supports you, journals your learning, tracks progress. | My profile, My path |
| Bunty | The site helper. | Everything else (home, blog, arena lobby, about, legal) |

Rules:
- One coach per page. The longest matching prefix wins, like the sidebar highlight.
- Mid-game, mid-arena and mid-interview pages stay quiet (no coach, no Bunty), as Bunty already does.
- Each coach also has a dedicated page under `/coaches/<name>` where they are the page header, so the corner
  coach is hidden there. `/coaches` (the hub) uses Guruji as the greeter.
- Moving between two territories is a relay: the first coach leaves, then the next arrives. Never two at once.

## 3. The hand-off

Bunty and the coaches share one hand-off so the swap always looks right:
1. Territory page opens: Bunty plays his exit clip, then reports "gone" (or was never there).
2. The incoming coach slides in only after that report (3.6 seconds fallback so nobody waits forever).
3. Leaving a territory: the coach slides out, Bunty waits 0.65 seconds, then peeks back in.
4. Coach to coach: out (0.6 seconds), then in. Same sequence, no Bunty.

## 4. What a coach knows (the briefing)

All of it is data the student already has on this device or account. Nothing new is collected for this.

| Fact | Where it comes from |
|---|---|
| Streak, longest streak, active days this week | Practice activity on this device |
| Problems practised | Practice activity on this device |
| Plan: company, drive date, days left, days done | The study plan on this device |
| Skill self-ratings | Ratings on this device |
| Stage, biggest worry, target companies, daily time | First-run answers (account, mirrored on device) |
| Journal and mood | The journal in this browser, under the signed-in account (new, see 7) |
| Drive logs and patterns | Buddy's drive log (server, fixed choices only) |

The briefing is a plain object (a "snapshot"). Building it and every coach line from it are pure functions,
so they can be tested without a browser or a model.

## 5. The briefing becomes behaviour

For each coach there is one function: `(snapshot, page) -> brief`. A brief has:
- `nudge`: one short line shown in the bubble when the coach arrives (once per page per session).
- `headline` and `lines`: the "Right now" card in the panel.
- `actions`: up to three next steps, each a link on the site.
- `mood`: which clip to play when arriving (happy when things are going well, worried if not, and so on).

Nudges are earned, not constant. A coach speaks on arrival, then stays quiet unless the student taps them
or something happens (a game finishes, a note arrives). Reduced motion keeps all text and drops the clips.

## 6. The panel

Tapping the coach opens a panel (a side drawer on desktop, a bottom sheet on phones). Closing it returns focus.
Every panel has the same frame:
1. Header: the coach, their role, a close button.
2. Right now: the brief, in two or three lines.
3. Their tools (below).
4. Footer: a link to the coach's own page, and a line saying whether AI or rules wrote any note.

Tools per coach:
- Guruji: Today's lesson (the next practice for your weakest skill, with a one-tap start), My skills (six bars,
  from your ratings), Get today's note (the existing AI note, with the same daily limit).
- Captain: My targets (the ranked companies from your ratings), This week's path (what to do to be ready to apply),
  Get where to aim (the existing AI note), and Application checklist (resume, profile, dates), kept on this device.
- Buddy: Check-in (one tap, five faces), Journal (short entries), My progress (streak, week, problems, plan days),
  and Log a drive (the existing fixed-choice form on his page).

## 7. Privacy decisions

- The journal is the first thing we store that a student types. It is saved in the student's own browser under
  their signed-in account (key per Clerk user id), so a shared college computer never shows one student's notes
  to the next. There is no journal while signed out. It is never sent to a server or a model, can be copied and
  deleted at any time, and is capped at 200 entries. Anyone who can use the browser while the student is signed in
  can read it, and the panel tells students to sign out on shared computers.
- The AI notes keep the old rules: only the facts above go in, never typed text, with the daily limits and the
  global budget unchanged.
- Buddy is not a counsellor. If a check-in is very low, he is kind and points to a real person and a helpline.
  He never gives medical advice and never says why a company decided something.
- Captain never applies for a student and never quotes openings or salaries he does not have.

## 8. Phases

1. This build: territories, the shared hand-off, the dock, the three panels, the briefing and the journal.
2. Next: let a finished game, solved problem or logged drive fire a coach reaction automatically.
3. Next: short "ask" questions from a fixed list, answered by rules first, then the model within budget.
4. Later: sync the journal to the account if students ask (needs a privacy review first).

## 9. Not doing (yet)

- Free-text chat with a model. Costs and abuse risk need a plan first.
- Captain sending applications. He guides; the student acts.
- Voice. The clips have no audio on purpose.
