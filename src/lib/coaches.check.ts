// Run with:  node src/lib/coaches.check.ts
// Checks the pure coach logic: territories, the snapshot, the journal and what each coach says.
import assert from "node:assert/strict";
import { territoryOf, buntyStepsAside, isQuietPath } from "./coachTerritory.ts";
import { buildSnapshot, type SnapshotInput } from "./coachSnapshot.ts";
import { briefFor } from "./coachBrains.ts";
import {
  addEntry,
  parseJournal,
  removeEntry,
  journalAsText,
  MAX_ENTRIES,
  loadJournal,
  saveJournal,
  clearJournal,
} from "./journal.ts";

let passed = 0;
const test = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log(`ok  ${name}`);
};

const skillInfo = {
  aptitude: { label: "Quantitative aptitude", to: "/infosys-se" },
  reasoning: { label: "Logical reasoning", to: "/infosys-se/mock" },
  english: { label: "English and communication", to: "/game/communication-patterns" },
  coding: { label: "Coding", to: "/coding-questions?d=Easy" },
  cognitive: { label: "Cognitive games", to: "/games" },
  interview: { label: "Interviews", to: "/ai-interview" },
} as const;

const base = (over: Partial<SnapshotInput> = {}): SnapshotInput => ({
  today: "2026-12-07",
  activity: {},
  planDone: [],
  plan: null,
  ratings: null,
  journal: [],
  fits: [],
  apply: { done: 0, total: 4 },
  signedIn: true,
  skillInfo: { ...skillInfo },
  ...over,
});

// ── territories ──
test("each page belongs to the right coach", () => {
  assert.equal(territoryOf("/coding-questions"), "guruji");
  assert.equal(territoryOf("/coding-questions/arrays"), "guruji");
  assert.equal(territoryOf("/companies"), "captain");
  assert.equal(territoryOf("/companies/tcs"), "captain");
  assert.equal(territoryOf("/forge/profile"), "captain");
  assert.equal(territoryOf("/profile"), "buddy");
  assert.equal(territoryOf("/path"), "buddy");
  assert.equal(territoryOf("/coaches"), "guruji");
});
test("longest prefix wins and a lookalike does not match", () => {
  assert.equal(territoryOf("/profile-x"), null);
  assert.equal(territoryOf("/arena/profile"), null);
  assert.equal(territoryOf("/dashboard/accenture"), "guruji");
});
test("quiet pages and coach pages have no corner coach, and Bunty still steps aside on coach pages", () => {
  assert.equal(territoryOf("/game/matrix/play"), null);
  assert.equal(territoryOf("/arena/session/abc"), null);
  assert.equal(territoryOf("/ai-interview/xyz"), null);
  assert.equal(territoryOf("/coaches/buddy"), null);
  assert.equal(isQuietPath("/game/bart"), true);
  assert.equal(buntyStepsAside("/coaches/buddy"), true);
  assert.equal(buntyStepsAside("/"), false);
  assert.equal(buntyStepsAside("/blog"), false);
});
test("query strings and trailing slashes are ignored", () => {
  assert.equal(territoryOf("/coding-questions?q=Arrays"), "guruji");
  assert.equal(territoryOf("/companies/"), "captain");
});

// ── snapshot ──
test("streak counts back from today, or from yesterday", () => {
  const s = buildSnapshot(
    base({ activity: { "2026-12-07": 2, "2026-12-06": 1, "2026-12-05": 1 } }),
  );
  assert.equal(s.streak, 3);
  assert.equal(s.practisedToday, true);
  const y = buildSnapshot(base({ activity: { "2026-12-06": 1, "2026-12-05": 1 } }));
  assert.equal(y.streak, 2);
  assert.equal(y.practisedToday, false);
  assert.equal(y.daysSincePractice, 1);
});
test("plan days count as practice and the week is a rolling seven days", () => {
  const s = buildSnapshot(
    base({ activity: { "2026-12-01": 5, "2026-12-03": 2 }, planDone: ["2026-12-07"] }),
  );
  assert.equal(s.activeDaysThisWeek, 3); // 12-01 is 6 days back (still in), 12-03, and today via the plan
  assert.equal(s.problemsThisWeek, 7);
  assert.equal(s.streak, 1);
  assert.equal(s.longest, 1);
});
test("weakest skills come lowest first, ties in the usual skill order", () => {
  const s = buildSnapshot(
    base({
      ratings: { aptitude: 4, reasoning: 2, english: 2, coding: 5, cognitive: 3, interview: 4 },
    }),
  );
  assert.deepEqual(
    s.weakest.map((w) => w.skill),
    ["reasoning", "english"],
  );
  assert.equal(buildSnapshot(base()).weakest.length, 0);
});
test("plan days left and the daily minutes are worked out", () => {
  const s = buildSnapshot(
    base({
      plan: { company: "tcs", companyName: "TCS", drive: "2026-12-20" },
      planDone: ["2026-12-05"],
      answers: { daily: "60" },
    }),
  );
  assert.equal(s.plan?.daysLeft, 13);
  assert.equal(s.plan?.daysDone, 1);
  assert.equal(s.answers.dailyMinutes, 60);
  assert.equal(buildSnapshot(base({ answers: { daily: "vary" } })).answers.dailyMinutes, null);
});

// ── journal ──
test("the journal keeps only well-formed entries and trims text", () => {
  const list = parseJournal([
    { date: "2026-12-07", mood: 4, note: "  learned\u0000 BFS   today " },
    { date: "bad", mood: 3 },
    { date: "2026-12-07", mood: 9 },
    null,
    "x",
  ]);
  assert.equal(list.length, 1);
  assert.equal(list[0].note, "learned BFS today");
});
test("adding, removing and the cap work", () => {
  let l = addEntry([], { date: "2026-12-07", mood: 7, note: "x".repeat(500) });
  assert.equal(l[0].mood, 5);
  assert.equal(l[0].note.length, 280);
  for (let k = 0; k < MAX_ENTRIES + 5; k++) l = addEntry(l, { date: "2026-12-07", mood: 3 });
  assert.equal(l.length, MAX_ENTRIES);
  assert.equal(removeEntry(l, l[0].id).length, MAX_ENTRIES - 1);
  assert.match(
    journalAsText(addEntry([], { date: "2026-12-07", mood: 2, note: "hard day" })),
    /2026-12-07 {2}Low {2}hard day/,
  );
});
test("the journal feeds the snapshot", () => {
  const journal = addEntry(
    addEntry([], { date: "2026-12-05", mood: 2, now: new Date("2026-12-05T10:00:00Z") }),
    { date: "2026-12-07", mood: 4, now: new Date("2026-12-07T10:00:00Z") },
  );
  const s = buildSnapshot(base({ journal }));
  assert.equal(s.journal.checkedInToday, true);
  assert.equal(s.journal.lastMood, 4);
  assert.equal(s.journal.avgMood7, 3);
});

test("each account has its own journal, signed-out has none, and the old shared key is deleted unread", () => {
  const store = new Map<string, string>();
  const g = globalThis as unknown as Record<string, unknown>;
  g.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  g.window = { dispatchEvent: () => true };
  g.Event = class {
    type: string;
    constructor(t: string) {
      this.type = t;
    }
  };
  store.set(
    "htb_journal_v1",
    JSON.stringify([{ date: "2026-12-07", mood: 1, note: "someone else" }]),
  );
  assert.deepEqual(loadJournal("alice"), []);
  assert.equal(store.has("htb_journal_v1"), false);
  assert.equal(
    saveJournal("alice", addEntry([], { date: "2026-12-07", mood: 4, note: "alice note" })),
    true,
  );
  assert.equal(loadJournal("alice").length, 1);
  assert.equal(loadJournal("bob").length, 0);
  assert.equal(loadJournal(null).length, 0);
  assert.equal(saveJournal(null, []), false);
  clearJournal("alice");
  assert.equal(loadJournal("alice").length, 0);
});

// ── what the coaches say ──
test("Guruji greets a brand-new student with a small start", () => {
  const b = briefFor("guruji", buildSnapshot(base()), "/coding-questions");
  assert.equal(b.mood, "point");
  assert.match(b.headline, /start small/i);
  assert.match(b.nudge ?? "", /easy problem/i);
  assert.ok(b.actions.some((a) => a.to === "/today"));
});
test("Guruji protects a streak, celebrates a practised day and welcomes someone back", () => {
  const keep = briefFor(
    "guruji",
    buildSnapshot(base({ activity: { "2026-12-06": 1, "2026-12-05": 1 } })),
    "/today",
  );
  assert.match(keep.headline, /Keep your 2-day streak/);
  const done = briefFor("guruji", buildSnapshot(base({ activity: { "2026-12-07": 3 } })), "/today");
  assert.equal(done.mood, "happy");
  const back = briefFor("guruji", buildSnapshot(base({ activity: { "2026-12-01": 1 } })), "/today");
  assert.equal(back.mood, "getup");
  assert.match(back.lines[0], /6 days/);
});
test("Guruji points at the weakest skill and a near drive changes the advice", () => {
  const ratings = { aptitude: 4, reasoning: 4, english: 4, coding: 2, cognitive: 4, interview: 4 };
  const b = briefFor(
    "guruji",
    buildSnapshot(
      base({ ratings, plan: { company: "tcs", companyName: "TCS", drive: "2026-12-12" } }),
    ),
    "/plan",
  );
  assert.equal(b.actions[0].to, "/coding-questions?d=Easy");
  assert.ok(b.lines.some((l) => /TCS drive is in 5 days/.test(l) && /coding/.test(l)));
});
test("Captain asks for ratings first, then ranks and shows the gap", () => {
  const first = briefFor("captain", buildSnapshot(base()), "/companies");
  assert.match(first.headline, /Rate your skills/);
  const ratings = { aptitude: 4, reasoning: 4, english: 4, coding: 2, cognitive: 4, interview: 4 };
  const b = briefFor(
    "captain",
    buildSnapshot(
      base({ ratings, fits: [{ company: "tcs", name: "TCS", fit: 71, focus: "coding" }] }),
    ),
    "/companies",
  );
  assert.equal(b.headline, "Start with TCS");
  assert.ok(b.lines.some((l) => /coding/.test(l)));
  assert.ok(b.lines.some((l) => /estimate/.test(l)));
  assert.equal(b.actions[0].to, "/companies/tcs");
  assert.match(b.nudge ?? "", /closest fit/i);
});
test("Captain never states odds, salaries or openings", () => {
  const ratings = { aptitude: 5, reasoning: 5, english: 5, coding: 5, cognitive: 5, interview: 5 };
  for (const page of ["/companies", "/forge", "/radar", "/connect", "/placement"]) {
    const b = briefFor(
      "captain",
      buildSnapshot(
        base({ ratings, fits: [{ company: "tcs", name: "TCS", fit: 100, focus: null }] }),
      ),
      page,
    );
    const all = [b.headline, b.nudge ?? "", ...b.lines].join(" ");
    assert.doesNotMatch(all, /guarantee|will get|lpa|salary|package|vacanc/i);
  }
});
test("Buddy asks how you are, is gentle after a low day and glad after a good one", () => {
  assert.match(briefFor("buddy", buildSnapshot(base()), "/profile").headline, /How are you today/);
  const low = briefFor(
    "buddy",
    buildSnapshot(base({ journal: addEntry([], { date: "2026-12-07", mood: 1 }) })),
    "/profile",
  );
  assert.match(low.headline, /Rough patch/);
  assert.match(low.lines[0], /not you/);
  const good = briefFor(
    "buddy",
    buildSnapshot(base({ journal: addEntry([], { date: "2026-12-07", mood: 5 }) })),
    "/profile",
  );
  assert.equal(good.mood, "happy");
});
test("Buddy reports the real numbers for the week", () => {
  const b = briefFor(
    "buddy",
    buildSnapshot(base({ activity: { "2026-12-07": 3, "2026-12-06": 2 } })),
    "/path",
  );
  assert.ok(b.lines.some((l) => /2 active days, 5 problems/.test(l)));
  assert.ok(b.lines.some((l) => /Streak: 2 days/.test(l)));
});
test("no coach uses emoji, em dashes or promises", () => {
  const s = buildSnapshot(
    base({
      activity: { "2026-12-07": 1 },
      ratings: { aptitude: 2, reasoning: 3, english: 3, coding: 3, cognitive: 3, interview: 3 },
      fits: [{ company: "tcs", name: "TCS", fit: 50, focus: "aptitude" }],
    }),
  );
  for (const who of ["guruji", "captain", "buddy"] as const) {
    const b = briefFor(who, s, "/plan");
    const all = [b.headline, b.nudge ?? "", ...b.lines, ...b.actions.map((a) => a.label)].join(" ");
    assert.doesNotMatch(all, /[—–]|\p{Extended_Pictographic}/u);
    assert.doesNotMatch(all, /guarantee|definitely|will crack/i);
  }
});

console.log(`\nAll ${passed} coach checks passed`);
