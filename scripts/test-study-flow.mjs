import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

// The store keeps a student's plan in the browser. A small stand-in is enough here.
const kept = new Map();
globalThis.localStorage = {
  getItem: (k) => kept.get(k) ?? null,
  setItem: (k, v) => kept.set(k, String(v)),
  removeItem: (k) => kept.delete(k),
};
const { outputFiles } = await build({
  stdin: {
    contents: `export * as store from "./src/study/store";
      export { planDoneAfter, planEnd, defaultRatings } from "./src/study/store";
      export { roundSteps, codingProgress } from "./src/study/progress";
      export { questionsFor } from "./src/study/data";
      export * as sets from "./src/study/sets";
      export { milestones } from "./src/study/progress";
      export * as drive from "./src/study/drive";
      export { setOwnCompanies, roundSkills, GENERAL } from "./src/lib/companies";
      export { rememberTarget } from "./src/lib/targetCompany";
      export * as guru from "./src/study/guru/brain";
      export * as gate from "./src/study/feedbackDue";
      export * as mock from "./src/study/mockTest";
      export * as explored from "./src/study/explored";
      export * as jobs from "./src/study/jobs/match";
      export * as tips from "./src/study/guru/tips";
      export { siteTour } from "./src/study/guru/tours";
      export { QUESTION_TYPES } from "./src/study/questionTypes";
      export { FREE_COUNT, TOTAL_PROBLEMS } from "./src/pages/coding-questions/data";
      export { COMPANIES, SKILL_IDS, buildPlan, getCompany, todayISO } from "./src/lib/companies";`,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
  logLevel: "silent",
  define: { "import.meta.env": "{}" },
  alias: { "@clerk/clerk-react": "./src/study/mock/clerk.tsx" },
  jsx: "automatic",
  banner: {
    js: 'import { createRequire } from "node:module"; const require = createRequire("file:///");',
  },
});
const m = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
);
// Set after loading, so libraries that style a real page on import leave this one alone.
globalThis.window = new EventTarget();

test("practising ticks off a plan day only when it is that day's task", () => {
  const s = {
    company: "accenture",
    drive: "2026-03-20",
    ratings: null,
    planStart: "2026-03-01",
    planDone: [],
  };
  const plan = m.buildPlan(
    m.getCompany("accenture"),
    m.defaultRatings(),
    s.planStart,
    m.planEnd(s),
  );
  const day = plan.find((d) => d.kind === "skill");
  const other = day.skill === "coding" ? "english" : "coding";
  assert.deepEqual(m.planDoneAfter(s, day.skill, day.date), [day.date]);
  assert.deepEqual(m.planDoneAfter(s, other, day.date), []);
  const done = { ...s, planDone: [day.date] };
  assert.deepEqual(m.planDoneAfter(done, day.skill, day.date), [day.date]);
  const rest = plan.find((d) => d.kind === "rest");
  if (rest) assert.deepEqual(m.planDoneAfter(s, "coding", rest.date), []);
  assert.deepEqual(m.planDoneAfter({ ...s, company: null }, day.skill, day.date), []);
});

test("the round map has one current round until every round is ready", () => {
  const sc = (right) => ({ right, total: 5, at: "2026-03-01" });
  for (const company of m.COMPANIES) {
    const none = m.roundSteps(company, {});
    assert.equal(none[0].status, "current");
    assert.equal(none.filter((r) => r.status === "current").length, 1);
    assert.ok(none.every((r) => r.percent === 0 && r.practised === 0));
    const all = Object.fromEntries(company.rounds.flatMap((r) => r.skills).map((s) => [s, sc(3)]));
    assert.ok(m.roundSteps(company, all).every((r) => r.status === "ready" && r.percent === 60));
    const [first] = company.rounds;
    const low = m.roundSteps(company, { ...all, [first.skills[0]]: sc(2) })[0];
    assert.equal(low.status, "current");
    assert.equal(low.next, first.skills[0]);
  }
});

test("coding progress counts only questions the student can open", () => {
  const free = m.codingProgress([], false);
  assert.equal(free.total, m.FREE_COUNT);
  assert.equal(
    free.levels.reduce((n, l) => n + l.total, 0),
    m.FREE_COUNT,
  );
  assert.equal(m.codingProgress([], true).total, m.TOTAL_PROBLEMS);
  const after = m.codingProgress([free.next.problem.id, "not-a-question"], false);
  assert.equal(after.solved, 1);
  assert.notEqual(after.next.problem.id, free.next.problem.id);
});

test("every question has a type, and a shortened question loses none of its numbers", () => {
  const questions = m.SKILL_IDS.flatMap((skill) => m.questionsFor(skill));
  assert.deepEqual(questions.map((q) => q.id).sort(), Object.keys(m.QUESTION_TYPES).sort());
  for (const q of questions) {
    const { type, ask, figure } = m.QUESTION_TYPES[q.id];
    assert.ok(type, q.id);
    if (!ask) continue;
    assert.ok(figure, `${q.id} shortens its prompt, so a figure must carry the rest`);
    const shown = ask + JSON.stringify(figure);
    for (const n of q.prompt.match(/\d+/g) ?? []) assert.ok(shown.includes(n), `${q.id} lost ${n}`);
  }
});

const PLAN = "htb_plan_v1";
const savedPlan = () => JSON.parse(kept.get(PLAN) ?? "null");
const { store } = m;

test("a plan saved by the older pages opens in the study flow", () => {
  kept.clear();
  const ratings = { ...m.defaultRatings(), coding: 1 };
  kept.set(
    PLAN,
    JSON.stringify({
      company: "tcs",
      drive: "2026-03-20",
      start: "2026-03-01",
      ratings,
      done: ["2026-03-02"],
    }),
  );
  store.reloadSaved();
  const s = store.getState();
  assert.equal(s.setupDone, true);
  assert.equal(s.company, "tcs");
  assert.equal(s.drive, "2026-03-20");
  assert.equal(s.ratings.coding, 1);
  assert.deepEqual(s.planDone, ["2026-03-02"]);
  assert.deepEqual(s.days, ["2026-03-02"]);
});

test("changing one thing keeps the rest, and an unknown date is marked as assumed", () => {
  kept.clear();
  store.reloadSaved();
  store.update({ company: "wipro", drive: null, planStart: "2026-03-01", planDone: [] });
  assert.equal(savedPlan().provisional, true);
  assert.equal(savedPlan().drive, "2026-03-15");
  assert.equal(savedPlan().unrated, true);
  assert.equal(store.getState().drive, null);
  assert.equal(store.getState().ratings, null, "neutral defaults are not a check result");

  store.saveScore("coding", 4, 5);
  store.update({ drive: "2026-04-01" });
  assert.equal(savedPlan().scores.coding.right, 4);
  assert.equal(savedPlan().provisional, false);
  assert.equal(Object.values(JSON.parse(kept.get("htb_activity_v1")))[0], 1);
});

test("a check taken before there is a plan is kept, then moves onto the plan", () => {
  kept.clear();
  store.reloadSaved();
  const ratings = { ...m.defaultRatings(), english: 5 };
  store.saveCheck("infosys", ratings, { takenAt: "2026-03-01", baselineReadiness: 50 });
  assert.equal(savedPlan(), null);
  assert.equal(store.getState().ratings.english, 5);
  store.update({ company: "infosys", drive: null });
  assert.equal(savedPlan().ratings.english, 5);
  assert.equal(savedPlan().diagnostic.baselineReadiness, 50);
  assert.equal(kept.has("st_check_draft_v1"), false);
});

test("a damaged saved plan is treated as no plan", () => {
  for (const bad of [
    "{",
    "null",
    '{"company":"nobody"}',
    '{"company":"tcs","drive":"soon","start":"2026-03-01"}',
  ]) {
    kept.set(PLAN, bad);
    store.reloadSaved();
    assert.equal(store.getState().setupDone, false);
  }
});

test("the plan never runs out before the drive", () => {
  const start = "2026-03-01";
  const at = (drive, today) => store.currentStart(start, drive, today);
  assert.equal(at("2026-03-15", "2026-03-10"), start, "a near drive keeps one plan");
  assert.equal(at("2026-06-01", "2026-03-21"), start, "still inside the first 21 days");
  assert.equal(at("2026-06-01", "2026-03-22"), "2026-03-22");
  assert.equal(at("2026-06-01", "2026-04-30"), "2026-04-12");
  assert.equal(at(null, "2026-03-20"), "2026-03-15", "no date yet: two weeks at a time");
  assert.equal(at("2026-03-15", "2026-04-30"), start, "a drive that has passed is not extended");
  const company = m.getCompany("accenture");
  for (let n = 0; n < 60; n++) {
    const day = new Date(Date.UTC(2026, 2, 1 + n)).toISOString().slice(0, 10);
    const plan = m.buildPlan(company, m.defaultRatings(), at("2026-05-01", day), "2026-05-01");
    assert.ok(
      plan.some((d) => d.date === day),
      `no task on ${day}`,
    );
  }
});

test("solving code ticks off a coding day, and a coding day only", () => {
  kept.clear();
  store.reloadSaved();
  const ratings = { aptitude: 5, reasoning: 5, english: 5, coding: 1, cognitive: 5, interview: 5 };
  store.update({ company: "infosys", drive: null, ratings, planStart: m.todayISO(), planDone: [] });
  store.recordLabSolve("EIC-01");
  store.recordLabSolve("EIC-01");
  assert.deepEqual(savedPlan().lab, ["EIC-01"]);
  assert.deepEqual(savedPlan().done, [m.todayISO()]);

  store.update({ ratings: { ...ratings, coding: 5, english: 1 }, planDone: [] });
  store.recordLabSolve("EIC-02");
  assert.deepEqual(savedPlan().done, []);
  assert.equal(savedPlan().lab.length, 2);
});

test("every practice set is complete, and answers are not always in the same place", () => {
  const all = m.SKILL_IDS.flatMap((s) => m.sets.setsFor(s));
  const questions = all.flatMap((s) => s.questions);
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length);
  const places = [0, 0, 0, 0];
  for (const q of questions) {
    assert.ok(q.options.length === 4 && new Set(q.options).size === 4, q.id);
    assert.ok(q.options[q.correctIndex] && q.explanation && q.prompt, q.id);
    places[q.correctIndex]++;
  }
  assert.ok(Math.max(...places) < questions.length * 0.4, String(places));
  for (const s of m.SKILL_IDS) {
    const exam = m.sets.setsFor(s).filter((x) => x.exam);
    assert.equal(m.sets.setsFor(s).length, 4 + exam.length);
    assert.ok(
      exam.every((x) => !x.free),
      "exam-style sets come with a pass",
    );
    assert.equal(m.sets.setsFor(s).filter((x) => x.free).length, 2);
    assert.equal(m.sets.nextSet(s, {}, false).id, `${s}-warmup`);
    const both = Object.fromEntries(
      m.sets
        .setsFor(s)
        .filter((x) => x.free)
        .map((x) => [x.id, { right: 5, total: 5 }]),
    );
    assert.ok(m.sets.nextSet(s, both, false).free, "never sends a free student to a locked set");
    assert.ok(!m.sets.nextSet(s, both, true).free);
  }
});

test("the daily question is always a free one, and changes every day", () => {
  let last = "";
  for (let d = new Date("2026-12-01"); d < new Date("2027-12-01"); d.setDate(d.getDate() + 1)) {
    const { question, set } = m.sets.dailyQuestion(d.toISOString().slice(0, 10));
    assert.ok(set.free);
    assert.notEqual(question.id, last);
    last = question.id;
  }
});

test("a wrong answer goes in the notebook, a right one takes it out, and both are saved", () => {
  kept.clear();
  store.reloadSaved();
  store.update({ company: "tcs", drive: null });
  store.saveSet("aptitude", "apt-percent", [
    { id: "apt-percent-1", right: false },
    { id: "apt-percent-2", right: true },
    { id: "apt-percent-3", right: false },
  ]);
  assert.deepEqual(savedPlan().missed, ["apt-percent-1", "apt-percent-3"]);
  assert.equal(savedPlan().sets["apt-percent"].right, 1);
  assert.equal(savedPlan().scores.aptitude.total, 3);
  store.saveAnswers([{ id: "apt-percent-1", right: true }]);
  assert.deepEqual(store.getState().missed, ["apt-percent-3"]);
  assert.equal(savedPlan().scores.aptitude.total, 3);
  const many = Array.from({ length: 90 }, (_, i) => ({ id: `x${i}`, right: false }));
  assert.equal(store.missedAfter([], many).length, 60);
});

test("milestones never pass their goal", () => {
  const s = { sets: {}, scores: {}, days: [], solved: Array(80).fill("x"), lab: [], ratings: null };
  for (const g of m.milestones(s, 40, 15)) assert.ok(g.now <= g.goal);
});

const facts = {
  name: "Asha",
  signedIn: true,
  ready: true,
  company: { id: "accenture", name: "Accenture" },
  daysLeft: 9,
  readiness: 48,
  weakest: "english",
  today: {
    text: "Today is coding.",
    to: "/coding-questions",
    label: "Solve a question",
    done: false,
  },
  streak: 3,
  missed: 2,
  pass: null,
  prices: { drive: 299, driveDays: 60, season: 699, seasonDays: 180 },
};

test("Guruji answers from the student's own facts, and leaves subject questions to the AI", () => {
  const ask = (q, f = {}) => m.guru.answer(q, { ...facts, ...f });
  const opens = (a) => a.actions.map((x) => x.to ?? x.run);
  assert.deepEqual(opens(ask("What should I do today?")), ["/coding-questions", "/plan"]);
  assert.deepEqual(opens(ask("what should i do today", { signedIn: false })), [
    "/check",
    "/signup",
  ]);
  assert.match(ask("How much is the pass?").text, /₹299 for 60 days/);
  assert.match(
    ask("how much is the pass", { pass: { name: "Drive Pass", daysLeft: 1 } }).text,
    /1 day left/,
  );
  assert.ok(opens(ask("I paid but it is still locked")).includes("support"));
  assert.ok(opens(ask("can I get a refund?")).includes("/refund"));
  assert.equal(opens(ask("how does infosys test?"))[0], "/companies/infosys");
  assert.match(ask("infosys rounds").text, /HR interview/);
  assert.ok(opens(ask("change my drive date")).includes("/setup"));
  assert.ok(opens(ask("show me around")).includes("tour"));
  for (const q of [
    "Explain time complexity in coding",
    "What is normalisation?",
    "why is the sky blue",
  ])
    assert.equal(ask(q).sure, false, q);
  // A coupon belongs to whoever shared it. He says where to enter one, never what it is.
  assert.ok(!/NANDHU/i.test(ask("any coupon code?").text));
});

test("the tour fits the student: signed out it ends at sign-up, and members hear nothing about passes", () => {
  const titles = (f) => m.siteTour({ ...facts, ...f }).map((s) => s.title);
  assert.ok(titles({}).includes("What a pass adds"));
  assert.ok(!titles({ pass: { name: "Drive Pass", daysLeft: 9 } }).includes("What a pass adds"));
  for (const f of [{}, { signedIn: false, ready: false }])
    for (const s of m.siteTour({ ...facts, ...f }))
      assert.ok(s.to && s.target && s.body.length < 220);
});

test("the AI can only point to pages Guruji knows", async () => {
  const { GURU_PAGE_IDS } = await import("../supabase/functions/_shared/agent-guru.ts");
  assert.deepEqual(Object.keys(GURU_PAGE_IDS).sort(), Object.keys(m.guru.GURU_PAGES).sort());
});

const role = (x = {}) => ({
  id: "1",
  code: null,
  title: "Engineer",
  company: "Acme",
  type: "Full-time",
  location: "Pune",
  skills_required: ["Java", "SQL", "React.js", "AWS"],
  description: null,
  apply_url: null,
  package_lpa: 5,
  created_at: null,
  details: null,
  ...x,
});
const me = (skills, x = {}) => ({ skills, types: [], cities: [], ...x });

test("a match score is the real overlap: nothing in common is zero, everything is 100", () => {
  const { matchJob } = m.jobs;
  assert.equal(matchJob(role(), me([])).score, 0);
  assert.equal(
    matchJob(role(), me(["Photoshop"], { types: ["Full-time"], cities: ["Pune"] })).score,
    0,
  );
  assert.equal(matchJob(role(), me(["java", "SQL"])).score, 50);
  assert.equal(matchJob(role(), me(["Core Java", "MySQL", "React", "aws"])).score, 100);
  // A long list of other skills adds nothing.
  assert.equal(matchJob(role(), me(["java", "SQL", ..."abcdefghijkl"])).score, 50);
  assert.equal(matchJob(role({ skills_required: [] }), me(["java"])).score, null);
  assert.equal(matchJob(role({ skills_required: null }), me(["java"])).score, null);
});

test("skills are compared by meaning, and Java is not JavaScript", () => {
  const { matchJob } = m.jobs;
  const has = (asked, mine) =>
    matchJob(role({ skills_required: [asked] }), me([mine])).score === 100;
  for (const [a, b] of [
    ["JavaScript", "js"],
    ["Node.js", "NodeJS"],
    ["OOPs", "Object-Oriented Programming"],
    ["SQL", "PostgreSQL"],
    ["Python / Java", "python"],
    ["C++ or Java", "cpp"],
    ["HTML5", "HTML"],
    [".NET", "dotnet"],
    ["JavaScript", "TypeScript"],
    ["Data Structures (DSA)", "DSA"],
  ])
    assert.ok(has(a, b), `${a} from ${b}`);
  for (const [a, b] of [
    ["Java", "JavaScript"],
    ["C", "C++"],
    ["C++", "C"],
    ["C#", "C"],
    ["PostgreSQL", "SQL"],
    ["CI/CD", "CD"],
  ])
    assert.ok(!has(a, b), `${a} is not ${b}`);
});

test("wishes move the score a little, and asking for experience caps it", () => {
  const { matchJob } = m.jobs;
  const all = ["Java", "SQL", "React", "AWS"];
  assert.equal(matchJob(role(), me(all, { cities: ["Pune"] })).score, 100);
  assert.equal(matchJob(role(), me(all, { cities: ["Delhi"] })).score, 89);
  assert.equal(matchJob(role({ location: "Remote" }), me(all, { cities: ["Delhi"] })).score, 100);
  const senior = matchJob(
    role({ details: { eligibility: "Experience::3-5 years of experience" } }),
    me(all),
  );
  assert.equal(senior.score, 40);
  assert.match(senior.caution, /3\+ years/);
  assert.equal(
    matchJob(role({ details: { eligibility: "0-1 years of experience" } }), me(all)).caution,
    null,
  );
  assert.equal(
    matchJob(role({ description: "Freshers welcome. 2 years experience is a plus." }), me(all))
      .caution,
    null,
  );
});

test("job filters read messy listings", () => {
  const { passes, NO_FILTERS, citiesOf, modeOf, payOf, tally } = m.jobs;
  const ok = (j, f, score = null) => passes(role(j), { ...NO_FILTERS, ...f }, score);
  assert.deepEqual(citiesOf(role({ location: "Bangalore / Gurgaon, India" })), [
    "Bengaluru",
    "Gurugram",
  ]);
  assert.deepEqual(citiesOf(role({ location: "Pan India" })), []);
  assert.equal(modeOf(role({ location: "Gurgaon (Hybrid)" })), "Hybrid");
  assert.equal(payOf(role({ package_lpa: "4.5" })), 4.5);
  assert.ok(ok({ location: "Bangalore" }, { city: ["Bengaluru"] }));
  assert.ok(ok({ location: "Pan India" }, { city: ["Kochi"] }));
  assert.ok(!ok({}, { city: ["Kochi"] }));
  assert.ok(ok({ location: "Bengaluru" }, { q: "bangalore engineer" }));
  assert.ok(!ok({ package_lpa: null }, { pay: 3 }));
  assert.ok(ok({ package_lpa: null }, {}));
  assert.ok(!ok({}, { match: 50 }, null));
  assert.ok(ok({}, { match: 50 }, 50));
  assert.ok(!ok({ created_at: null }, { days: 7 }));
  assert.ok(!ok({ details: { eligibility: "2+ years experience" } }, { fresher: true }));
  assert.ok(ok({}, { fresher: true }));
  assert.deepEqual(
    tally([role(), role({ type: "Internship" }), role()], (j) => [j.type]),
    [
      ["Full-time", 2],
      ["Internship", 1],
    ],
  );
});

test("a closing date is read only when the listing really names one", () => {
  const { closesOn } = m.jobs;
  const on = (important_dates) => closesOn(role({ details: { important_dates } }));
  assert.equal(on("Reported last date: 26 December 2026, 11:59 AM. Check Superset."), "2026-12-26");
  assert.equal(on("Drive: 2 Jan 2027\nApply by Jan 9th, 2027"), "2027-01-09");
  assert.equal(on("Last date: 5th Feb 2027"), "2027-02-05");
  assert.equal(on("Last date: announced soon"), null);
  assert.equal(on("Test on 12 March 2027"), null);
  assert.equal(on("Last date: 40 Foo 2027"), null);
});

test("Guruji only says what is true for this student", () => {
  const { tipFor } = m.tips;
  const f = { company: null, daysLeft: null, today: null, streak: 0, missed: 0, weakest: null };
  const accenture = { ...f, company: { id: "accenture", name: "Accenture" }, daysLeft: 1 };
  assert.match(tipFor("/today", accenture).text, /^1 day to Accenture/);
  // A drive that has passed, or no date, is never counted down.
  assert.doesNotMatch(tipFor("/today", { ...accenture, daysLeft: -2 }).text, /days? to/);
  assert.doesNotMatch(tipFor("/today", f).text, /days? to/);
  assert.match(tipFor("/today", { ...f, streak: 4 }).text, /^4 days in a row/);
  assert.match(
    tipFor("/today", { ...f, today: { done: true }, missed: 1 }).text,
    /one mistake right/,
  );
  assert.equal(tipFor("/mistakes", f), null);
  assert.equal(tipFor("/pass", f), null);
});

test("each filter choice counts the roles it would show with the other filters on", () => {
  const { counter, findCities, NO_FILTERS } = m.jobs;
  const rows = [
    { job: role({ location: "Pune", package_lpa: 6 }), score: 80 },
    { job: role({ location: "Pune", package_lpa: null }), score: 40 },
    { job: role({ location: "Kochi", package_lpa: 4 }), score: null },
    { job: role({ location: "Pan India", package_lpa: 9 }), score: 60 },
  ];
  const f = { ...NO_FILTERS, city: ["Kochi"], pay: 5 };
  const city = counter(rows, f, { city: [] });
  // Pay stays on, the picked city does not count against the others, Pan India fits any city.
  assert.equal(city({ city: ["Pune"] }), 2);
  assert.equal(city({ city: ["Kochi"] }), 1);
  assert.equal(city({}), 2);
  assert.equal(counter(rows, f, { pay: 0 })({ pay: 3 }), 2);
  assert.equal(counter(rows, NO_FILTERS, { match: 0 })({ match: 50 }), 2);
  assert.deepEqual(findCities(["Bengaluru", "Pune"], " Banga"), ["Bengaluru"]);
  assert.deepEqual(findCities(["Bengaluru", "Pune"], "pun"), ["Pune"]);
  assert.deepEqual(findCities(["Bengaluru", "Pune"], "x"), []);
});

test("saved roles and skills are kept before there is a plan, then move onto it", () => {
  kept.clear();
  store.reloadSaved();
  store.saveJobs({ skills: ["Java"] });
  store.toggleJob("saved", "a");
  store.reloadSaved();
  assert.deepEqual(store.getState().jobs.saved, ["a"]);
  store.update({ company: "tcs", drive: null });
  assert.deepEqual(savedPlan().jobs.skills, ["Java"]);
  store.toggleJob("saved", "a");
  store.toggleJob("applied", "b");
  store.reloadSaved();
  assert.deepEqual(store.getState().jobs.saved, []);
  assert.deepEqual(savedPlan().jobs.applied, ["b"]);
});

const user = { id: "u1", name: "Asha Rao", email: "a@example.com" };
/** Starts from an empty device with this student signed in. */
const start = (target) => {
  kept.clear();
  m.store.publish({ user: null, ready: false, syncFailed: false });
  m.store.reloadSaved();
  if (target) m.rememberTarget(target);
};

test("a company from a link becomes the plan at sign-up, and only when there is no plan", () => {
  start("capgemini");
  m.store.publish({ user, ready: false });
  assert.equal(m.store.getState().company, null, "waits until the saved plan has been looked for");
  m.store.publish({ ready: true, syncFailed: true });
  assert.equal(m.store.getState().company, null, "a failed load is not an empty account");
  m.store.publish({ syncFailed: false });
  assert.equal(m.store.getState().company, "capgemini");
  assert.equal(m.store.getState().drive, null);
  m.rememberTarget("infosys");
  m.store.publish({ ready: true });
  assert.equal(m.store.getState().company, "capgemini", "browsing never changes a plan");
});

test("each company keeps its own date, days and stage, and scores are shared", () => {
  start("capgemini");
  m.store.publish({ user, ready: true });
  const later = "2099-05-01";
  m.store.update({ drive: later, planDone: ["2026-12-01"], stage: "test" });
  m.store.saveScore("english", 4, 5);
  m.store.switchCompany("infosys");
  let s = m.store.getState();
  assert.deepEqual([s.company, s.drive, s.planDone, s.stage], ["infosys", null, [], null]);
  assert.equal(s.scores.english.right, 4);
  m.store.switchCompany("capgemini");
  s = m.store.getState();
  assert.equal(s.drive, later);
  assert.ok(s.planDone.includes("2026-12-01"));
  assert.equal(s.stage, "test");
  assert.deepEqual(Object.keys(s.profiles), ["infosys"]);
});

test("a student can add any company, with only the rounds they ticked", () => {
  start("tcs");
  m.store.publish({ user, ready: true });
  m.store.addOwnCompany("  Acme  Labs ", ["aptitude", "interview"]);
  const s = m.store.getState();
  assert.equal(s.company, "own-acme-labs");
  assert.deepEqual(m.roundSkills(m.getCompany(s.company)), ["aptitude", "reasoning", "interview"]);
  // It comes back from the saved record alone, as on another device.
  m.setOwnCompanies([]);
  m.store.reloadSaved();
  assert.equal(m.store.getState().company, "own-acme-labs");
  m.store.switchCompany("tcs");
  m.store.removeCompany("own-acme-labs");
  assert.equal(m.getCompany("own-acme-labs"), undefined);
  assert.ok(!m.COMPANIES.some((c) => c.id.startsWith("own-") || c.id === "general"));
});

test("questions tried before an account are kept, and wrong ones reach the notebook", () => {
  start("capgemini");
  const three = m.sets.tryQuestions(m.getCompany("capgemini"));
  assert.equal(three.length, 3);
  for (const c of [...m.COMPANIES, m.GENERAL]) {
    const tested = m.roundSkills(c);
    for (const q of m.sets.tryQuestions(c)) assert.ok(tested.includes(q.skill), c.id);
  }
  m.store.saveTry(
    "capgemini",
    three.map((x, i) => ({ id: x.question.id, right: i > 0 })),
  );
  m.store.publish({ user, ready: true });
  assert.deepEqual(m.store.getState().missed, [three[0].question.id]);
});

test("a plan never spends a day on a skill the company does not test", () => {
  for (const c of [...m.COMPANIES, m.GENERAL]) {
    const tested = m.roundSkills(c);
    const plan = m.buildPlan(c, m.defaultRatings(), "2027-01-01", "2027-01-22");
    for (const d of plan) if (d.skill) assert.ok(tested.includes(d.skill), `${c.id} ${d.skill}`);
  }
});

const day0 = "2027-01-10";
const facts0 = (x = {}) => ({
  company: "capgemini",
  drive: "2027-01-20",
  stage: "prepare",
  jobs: { skills: [], types: [], cities: [], saved: [], applied: [] },
  log: { date: day0, done: [] },
  ratings: m.defaultRatings(),
  scores: {},
  missed: [],
  planStart: day0,
  planDone: [],
  ...x,
});
const capJob = (last) =>
  role({ id: "j1", company: "Capgemini", details: last ? { important_dates: last } : null });

test("Guruji picks the next step by fixed rules, three a day at most", () => {
  const cap = m.getCompany("capgemini");
  const plan = (x, job = null) => m.drive.dayPlan(cap, facts0(x), job, day0);
  const ids = (x, job) => plan(x, job).steps.map((s) => s.id);

  const open = capJob("Last date to apply: 12 January 2027");
  assert.equal(plan({ stage: "apply" }, open).next.id, "apply");
  assert.match(plan({ stage: "apply" }, open).next.why, /2 days/);
  // Closed, or already applied: no longer asked.
  assert.ok(
    !ids({ stage: "apply" }, capJob("Last date to apply: 9 January 2027")).includes("apply"),
  );
  const applied = { ...facts0().jobs, applied: ["j1"] };
  assert.ok(!ids({ stage: null, jobs: applied }, open).includes("apply"));

  assert.equal(plan({ ratings: null }).next.id, "check");
  assert.deepEqual(ids({ missed: ["a"] }), ["skill", "mistakes", "round"]);
  assert.deepEqual(ids({ drive: "2027-01-11", missed: ["a"] }), ["mistakes", "rest"]);
  assert.equal(plan({ stage: "interview" }).next.skill, "interview");
  assert.equal(plan({ stage: "result" }).next, null);
  for (const c of [...m.COMPANIES, m.GENERAL]) {
    const d = m.drive.dayPlan(
      c,
      facts0({ company: c.id, ratings: null, missed: ["a"] }),
      open,
      day0,
    );
    assert.ok(d.steps.length <= 3 && d.next && d.say, c.id);
    for (const s of d.steps) assert.ok(s.why && s.to.startsWith("/") && s.action, c.id);
  }
});

test("finishing a step opens the next one, and the day ends", () => {
  const cap = m.getCompany("capgemini");
  const at = (done, x = {}) =>
    m.drive.dayPlan(cap, facts0({ log: { date: day0, done }, missed: ["a"], ...x }), null, day0);
  const first = at([]);
  const second = at([`skill:${first.next.skill}`]);
  assert.equal(second.next.id, "mistakes");
  assert.equal(second.steps.length, 3);
  const third = at([`skill:${first.next.skill}`, "mistakes"], { missed: [] });
  assert.equal(third.next.id, "round");
  const all = at([`skill:${first.next.skill}`, "mistakes", `skill:${third.next.skill}`], {
    missed: [],
  });
  assert.equal(all.next, null);
  assert.match(all.say, /done/i);
  // Yesterday's finished steps do not count today.
  const old = facts0({ log: { date: "2027-01-09", done: ["mistakes"] }, missed: ["a"] });
  assert.ok(m.drive.dayPlan(cap, old, null, day0).steps.every((s) => !s.done));
});

test("a job counts as open until the day its listing names has passed", () => {
  const { isOpen, companyJobs } = m.drive;
  assert.equal(isOpen(capJob("Last date to apply: 10 January 2027"), day0), true);
  assert.equal(isOpen(capJob("Last date to apply: 9 January 2027"), day0), false);
  assert.equal(isOpen(capJob(null), day0), true);
  const jobs = [
    role({
      id: "old",
      company: "Capgemini",
      details: { important_dates: "Last date: 1 Jan 2027" },
    }),
    role({ id: "new", company: "Capgemini India", details: null }),
    role({ id: "no", company: "Infosys", details: null }),
  ];
  assert.deepEqual(
    companyJobs(jobs, "capgemini", day0).map((j) => j.id),
    ["new", "old"],
  );
});

test("a listing with a closing hour closes at that hour, in Indian time", () => {
  const line =
    "Reported last date: 26 December 2026, 11:59 AM (morning). Check the exact time in your account.";
  const job = capJob(line);
  const { closingTime, deadlineOf } = m.jobs;
  assert.equal(closingTime(job), "11:59");
  assert.equal(closingTime(capJob("Last date: 26 Dec 2026, 6.30 pm")), "18:30");
  assert.equal(closingTime(capJob("Last date: 26 Dec 2026, 12:15 AM")), "00:15");
  assert.equal(closingTime(capJob("Last date: 26 Dec 2026")), null);
  const open = (iso, today) => m.drive.isOpen(job, today, new Date(iso));
  assert.equal(open("2026-12-26T11:00:00+05:30", "2026-12-26"), true);
  assert.equal(open("2026-12-26T12:00:00+05:30", "2026-12-26"), false);
  assert.equal(open("2026-12-25T23:00:00+05:30", "2026-12-25"), true);
  // The part that matters, whole, without the advice after it.
  assert.equal(deadlineOf(job), "Reported last date: 26 December 2026, 11:59 AM (morning)");
});

test("a company's full-time role comes before its internship, however new", () => {
  const jobs = [
    role({
      id: "intern",
      company: "Infosys",
      type: "Internship",
      title: "Internship",
      details: null,
    }),
    role({
      id: "se",
      company: "Infosys",
      type: "Full-time",
      title: "Systems Engineer",
      details: null,
    }),
  ];
  assert.deepEqual(
    m.drive.companyJobs(jobs, "infosys", day0).map((j) => j.id),
    ["se", "intern"],
  );
});

test("a mobile number is read however it is typed, and only real Indian mobiles pass", async () => {
  const { toMobile, maskMobile } = await import("../supabase/functions/_shared/contact.ts");
  for (const ok of [
    "9812345210",
    "98123 45210",
    "098123-45210",
    "+91 98123 45210",
    "919812345210",
    "0091 9812345210",
    "(+91) 98123.45210",
  ])
    assert.equal(toMobile(ok), "+919812345210", ok);
  for (const bad of [
    "",
    "981234521",
    "98123452100",
    "5812345210",
    "9999999999",
    "+1 415 555 0100",
    "call me",
    "9812345210; drop",
    null,
    9812345210,
  ])
    assert.equal(toMobile(bad), null, String(bad));
  assert.equal(maskMobile("+919812345210"), "+91 98••• ••210");
});

test("the number is asked for once, once more after two weeks, then never", async () => {
  const { mayAsk } = await import("../supabase/functions/_shared/contact.ts");
  const now = new Date("2026-12-25T10:00:00Z");
  const ask = (c) => mayAsk({ phone: null, skips: 0, skippedAt: null, ...c }, now);
  assert.equal(ask({}), true);
  assert.equal(ask({ skips: 1, skippedAt: "2026-12-20T10:00:00Z" }), false);
  assert.equal(ask({ skips: 1, skippedAt: "2026-12-11T09:00:00Z" }), true);
  assert.equal(ask({ skips: 2, skippedAt: "2026-01-01T10:00:00Z" }), false);
  assert.equal(ask({ phone: "+919812345210" }), false);
});

test("the full feedback form is required once, after 15 minutes and 40% of the site", () => {
  const s = {
    ready: true,
    syncFailed: false,
    user: { id: "u", name: "Asha", email: "" },
    setupDone: true,
    feedbackAt: null,
  };
  const enough = { seconds: 15 * 60, share: 0.4 };
  assert.equal(m.gate.feedbackDue(s, { seconds: 0, share: 0 }), false, "a new student");
  assert.equal(m.gate.feedbackDue(s, { ...enough, seconds: 890 }), false, "too little time");
  assert.equal(m.gate.feedbackDue(s, { ...enough, share: 0.39 }), false, "too little seen");
  assert.equal(m.gate.feedbackDue(s, enough), true);
  assert.equal(m.gate.feedbackDue({ ...s, feedbackAt: "2026-03-20T10:00:00Z" }, enough), false);
  for (const wait of [{ user: null }, { ready: false }, { syncFailed: true }, { setupDone: false }])
    assert.equal(m.gate.feedbackDue({ ...s, ...wait }, enough), false);
  for (const p of ["/today", "/practice/coding/start", "/game/x", "/ai-interview/hr", "/profile"])
    assert.equal(m.gate.waitsForFeedback(p), true, p);
  for (const p of [
    "/pass",
    "/pass/done",
    "/playbook",
    "/hiring",
    "/placement/x",
    "/terms",
    "/login",
    "/setup",
    "/feedback",
    "/companies/tcs",
    "/arena/session/1/results",
  ])
    assert.equal(m.gate.waitsForFeedback(p), false, p);
});

test("how much of the site a student has seen counts only the parts open to them", () => {
  const { partOf, exploredShare } = m.explored;
  for (const [path, part] of [
    ["/practice/coding/start", "practice"],
    ["/game/communication-p2", "speaking"],
    ["/game/matrix", "games"],
    ["/forge/profile", "resume"],
    ["/today", undefined],
    ["/pass", undefined],
  ])
    assert.equal(partOf(path), part, path);
  assert.equal(exploredShare([], m.GENERAL, false), 0);
  const free = exploredShare(["practice", "jobs", "check", "mistakes", "senior"], m.GENERAL, false);
  assert.ok(free < 0.4, "5 of the 13 open without a pass");
  assert.equal(exploredShare(["resume"], m.GENERAL, false), 0, "locked parts do not count");
  for (const c of m.COMPANIES) {
    const all = [
      "practice",
      "coding",
      "lab",
      "speaking",
      "games",
      "interview",
      "check",
      "mistakes",
      "hackwithinfy",
      "arena",
      "jobs",
      "resume",
      "senior",
      "mock",
    ];
    assert.equal(exploredShare(all, c, true), 1, c.id);
  }
});

test("sending the form is kept on the plan and survives later changes", () => {
  m.store.update({ company: "accenture" });
  m.store.markFeedbackGiven();
  const at = m.store.getState().feedbackAt;
  assert.ok(at);
  m.store.switchCompany("infosys");
  assert.equal(m.store.getState().feedbackAt, at);
});

test("a mock has every written section, and never a locked question without a pass", () => {
  for (const c of [...m.COMPANIES, m.GENERAL])
    for (const hasPass of [false, true]) {
      const items = m.mock.buildMock(c, hasPass);
      const each = hasPass ? 10 : 5;
      assert.equal(items.length, m.mock.mockSkills(c).length * each, c.id);
      assert.equal(new Set(items.map((x) => x.question.id)).size, items.length, "no repeats");
      for (const { question } of items) {
        const { set } = m.sets.findQuestion(question.id);
        if (!hasPass) assert.ok(set.free, `${question.id} needs a pass`);
      }
    }
});

test("a mock scores by section, and a question not reached is not right", () => {
  const items = m.mock.buildMock(m.getCompany("tcs"), false);
  const first = items[0];
  const score = m.mock.mockScore(items, { [first.question.id]: first.question.correctIndex });
  assert.equal(score.find((x) => x.skill === first.skill).right, 1);
  assert.equal(
    score.reduce((n, x) => n + x.right, 0),
    1,
  );
  assert.equal(
    score.reduce((n, x) => n + x.total, 0),
    items.length,
  );
  assert.equal(m.mock.clock(61), "1:01");
});

test("a finished mock is saved for its company and leaves the finished sets alone", () => {
  m.store.update({ company: "tcs" });
  const sets = m.store.getState().sets;
  m.store.saveMock(
    "tcs",
    [{ skill: "aptitude", right: 3, total: 5 }],
    [{ id: "apt-percent-1", right: false }],
  );
  const s = m.store.getState();
  assert.equal(s.mocks.tcs.right, 3);
  assert.equal(s.scores.aptitude.total, 5);
  assert.ok(s.missed.includes("apt-percent-1"));
  assert.deepEqual(s.sets, sets);
  m.store.switchCompany("infosys");
  assert.equal(m.store.getState().mocks.tcs.right, 3);
});
