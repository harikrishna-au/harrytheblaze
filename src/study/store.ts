import { useSyncExternalStore } from "react";
import {
  SKILL_IDS,
  addDays,
  buildPlan,
  daysBetween,
  getCompany,
  setOwnCompanies,
  todayISO,
  type OwnCompany,
  type Ratings,
  type SkillId,
} from "@/lib/companies";
import { track } from "@/lib/analytics";
import { readTarget } from "@/lib/targetCompany";
import { saveCandidatePart } from "@/app/candidateSync";
import type { DiagnosticRecord, SavedPlan } from "@/pages/plan/diagnostic";
import type { Tier } from "@/hooks/usePremiumStatus";

/**
 * Everything the study flow knows. Screens read it with `useStudy` and change it with the functions below.
 *
 * The student's plan, scores and practice days live in the same records the rest of the site uses
 * (`htb_plan_v1`, `htb_activity_v1`), which candidateSync copies to their account. Who they are, their pass
 * and their solved questions come from the account itself: live.tsx passes them in.
 */
export interface Score {
  right: number;
  total: number;
  at: string;
}
/** What a student told us for the Jobs page, and the roles they kept. */
export interface JobsState {
  skills: string[];
  types: string[];
  cities: string[];
  /** Job ids, newest first. */
  saved: string[];
  applied: string[];
}
const NO_JOBS: JobsState = { skills: [], types: [], cities: [], saved: [], applied: [] };

/** Where a student is with one company's job. They move it on themselves; nothing is guessed. */
export type Stage = "apply" | "prepare" | "test" | "interview" | "result";
export const STAGES: Stage[] = ["apply", "prepare", "test", "interview", "result"];

/** What belongs to one company. Scores, sets and mistakes are about the student, so all companies share them. */
export interface Profile {
  drive: string | null;
  planStart: string;
  planDone: string[];
  diagnostic: DiagnosticRecord | null;
  stage: Stage | null;
}
/** What was finished today: "check", "apply", "mistakes" and "skill:coding". */
export interface DayLog {
  date: string;
  done: string[];
}

export interface StudyState {
  /** False until we know who this is and their saved plan has arrived. Screens that need either wait for it. */
  ready: boolean;
  /** The saved plan could not be fetched, so "no plan" may only mean "not loaded". */
  syncFailed: boolean;
  user: { id: string; name: string; email: string } | null;
  company: string | null;
  /** The other companies they are preparing for, by id. The one on screen is in the fields below. */
  profiles: Record<string, Profile>;
  /** Companies they added by name. */
  own: OwnCompany[];
  /** Null until they say where they are. */
  stage: Stage | null;
  log: DayLog;
  /** Null when the student does not know the date yet. */
  drive: string | null;
  setupDone: boolean;
  /** When they sent the full feedback form. Null until then, and the menu pages wait for it. */
  feedbackAt: string | null;
  scores: Partial<Record<SkillId, Score>>;
  /** Null until the readiness check is taken. */
  ratings: Ratings | null;
  diagnostic: DiagnosticRecord | null;
  planStart: string;
  planDone: string[];
  /** Dates with any practice, YYYY-MM-DD. */
  days: string[];
  /** Last score for each practice set. */
  sets: Record<string, Score>;
  /** Questions answered wrong and not yet put right, newest first. */
  missed: string[];
  jobs: JobsState;
  /** The last timed mock for each company, by company id. */
  mocks: Record<string, Score>;
  solved: string[];
  /** Questions solved in the built-in code editor. */
  lab: string[];
  /** `until` is null for access that never ends. */
  pass: { id: Exclude<Tier, "free">; until: string | null; daysLeft: number | null } | null;
  /** An Infy Pass: Infosys preparation only. Kept apart from `pass`, which opens the whole site. */
  infy: { until: string; daysLeft: number } | null;
}

/** Every coding question is open to them, with any pass. */
export const opensCoding = (s: Pick<StudyState, "pass" | "infy">) => !!(s.pass || s.infy);

/** What the study flow keeps on the saved plan, on top of what older pages read. */
interface StudyPlan extends SavedPlan {
  scores?: StudyState["scores"];
  lab?: string[];
  sets?: StudyState["sets"];
  missed?: string[];
  jobs?: Partial<JobsState>;
  mocks?: StudyState["mocks"];
  own?: OwnCompany[];
  profiles?: Record<string, Partial<Profile>>;
  stage?: Stage | null;
  log?: DayLog;
  feedbackAt?: string | null;
  /** True when `ratings` are only the neutral defaults, because no check was taken. */
  unrated?: boolean;
}

/** A plan without a date covers two weeks. */
const ASSUMED_DAYS = 14;
const PLAN = "htb_plan_v1";
const ACTIVITY = "htb_activity_v1";
/** A check taken before there is a plan to save it on: signed out, or before setup. */
const DRAFT = "st_check_draft_v1";
/** The same for the Jobs page, which is open to everyone. */
const JOBS_DRAFT = "st_jobs_draft_v1";
/** Questions tried from a job or company link before there is an account. */
const TRY = "st_try_v1";
const DATE = /^\d{4}-\d{2}-\d{2}$/;

interface Draft {
  company: string;
  ratings: Ratings;
  diagnostic: DiagnosticRecord;
}

const readJson = <T>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") as T | null;
  } catch {
    return null;
  }
};

export const defaultRatings = () => Object.fromEntries(SKILL_IDS.map((s) => [s, 3])) as Ratings;

function readPlan(): StudyPlan | null {
  const p = readJson<StudyPlan>(PLAN);
  // Before anything looks a company up: the plan may be for one they added.
  setOwnCompanies(Array.isArray(p?.own) ? p.own : []);
  return p && getCompany(p.company) && DATE.test(p.drive) && DATE.test(p.start) ? p : null;
}

function readDraft(): Draft | null {
  const d = readJson<Draft>(DRAFT);
  return d && getCompany(d.company) && d.ratings && d.diagnostic ? d : null;
}

function readDays(plan: StudyPlan | null): string[] {
  const activity = readJson<Record<string, number>>(ACTIVITY) ?? {};
  const done = Array.isArray(plan?.done) ? plan.done : [];
  return [...new Set([...Object.keys(activity).filter((d) => activity[d] > 0), ...done])];
}

/** buildPlan covers at most this many days. */
const PLAN_DAYS = 21;
/**
 * The first day of the stretch of plan that today falls in. A drive far away, or no date yet, needs more
 * than one stretch, so a new one starts when the last ends and there is always a task for today.
 */
export function currentStart(start: string, drive: string | null, today = todayISO()): string {
  const length = drive ? PLAN_DAYS : ASSUMED_DAYS;
  let from = start;
  while (
    daysBetween(from, today) >= length &&
    (drive === null || (drive > today && daysBetween(from, drive) > length))
  )
    from = addDays(from, length);
  return from;
}

/** Saved profiles from any version of the site: unknown companies and broken dates are dropped. */
function readProfiles(plan: StudyPlan | null): Record<string, Profile> {
  const out: Record<string, Profile> = {};
  for (const [id, p] of Object.entries(plan?.profiles ?? {})) {
    if (!p || !getCompany(id) || id === plan?.company) continue;
    const drive = p.drive && DATE.test(p.drive) ? p.drive : null;
    out[id] = {
      drive,
      planStart: currentStart(
        p.planStart && DATE.test(p.planStart) ? p.planStart : todayISO(),
        drive,
      ),
      planDone: Array.isArray(p.planDone) ? p.planDone : [],
      diagnostic: p.diagnostic ?? null,
      stage: p.stage && STAGES.includes(p.stage) ? p.stage : null,
    };
  }
  return out;
}
const readLog = (plan: StudyPlan | null): DayLog => {
  const today = todayISO();
  return plan?.log?.date === today && Array.isArray(plan.log.done)
    ? plan.log
    : { date: today, done: [] };
};
interface Tried {
  company: string;
  answers: Array<{ id: string; right: boolean }>;
}
const readTried = () => {
  const t = readJson<Tried>(TRY);
  return t && getCompany(t.company) && Array.isArray(t.answers) ? t : null;
};

/** The part of the state kept in the saved records. */
function readSaved() {
  const plan = readPlan();
  const draft = plan ? null : readDraft();
  const drive = plan && !plan.provisional ? plan.drive : null;
  const rated = plan && !plan.unrated ? { ...defaultRatings(), ...plan.ratings } : null;
  return {
    company: plan?.company ?? null,
    own: Array.isArray(plan?.own) ? plan.own : [],
    profiles: readProfiles(plan),
    stage: plan?.stage && STAGES.includes(plan.stage) ? plan.stage : null,
    log: readLog(plan),
    drive,
    setupDone: !!plan,
    feedbackAt: plan?.feedbackAt ?? null,
    scores: plan?.scores ?? {},
    lab: plan?.lab ?? [],
    sets: plan?.sets ?? {},
    missed: Array.isArray(plan?.missed)
      ? plan.missed
      : plan
        ? []
        : (readTried()?.answers ?? []).filter((a) => !a.right).map((a) => a.id),
    mocks: plan?.mocks ?? {},
    jobs: { ...NO_JOBS, ...(plan?.jobs ?? readJson<Partial<JobsState>>(JOBS_DRAFT) ?? {}) },
    ratings: rated ?? draft?.ratings ?? null,
    diagnostic: plan?.diagnostic ?? draft?.diagnostic ?? null,
    planStart: plan ? currentStart(plan.start, drive) : todayISO(),
    planDone: Array.isArray(plan?.done) ? plan.done : [],
    days: readDays(plan),
  };
}

let state: StudyState = {
  ready: false,
  syncFailed: false,
  user: null,
  solved: [],
  pass: null,
  infy: null,
  ...readSaved(),
};
const listeners = new Set<() => void>();
const set = (patch: Partial<StudyState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

/** For live.tsx only: facts that come from the account. */
export const publish = (
  patch: Partial<Pick<StudyState, "ready" | "syncFailed" | "user" | "solved" | "pass" | "infy">>,
) => {
  state = { ...state, ...patch };
  startFromLink();
  set({});
};

/**
 * Someone who came from a company's job, reel or page already told us the company, so they are not asked
 * again: their plan starts with it and only the date is missing. Only once we are sure they have no plan.
 */
function startFromLink() {
  const target = readTarget();
  if (!state.user || !state.ready || state.syncFailed || state.setupDone || !target) return;
  update({ company: target.id, drive: null, planStart: todayISO(), planDone: [] });
  track("plan_created", { company: target.id, days_left: null, from: "link" });
}
export const accountId = () => state.user?.id ?? null;
/** The saved records changed somewhere else: another page, another tab, or the account. */
export const reloadSaved = () => set(readSaved());

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const getState = () => state;
export const useStudy = () => useSyncExternalStore(subscribe, getState);

/** The plan needs an end date, so without one it covers the next two weeks. */
export const planEnd = (s: Pick<StudyState, "drive" | "planStart">) =>
  s.drive ?? addDays(s.planStart, ASSUMED_DAYS);

type PlanPatch = Partial<
  Pick<
    StudyState,
    | "company"
    | "own"
    | "profiles"
    | "stage"
    | "log"
    | "drive"
    | "lab"
    | "sets"
    | "missed"
    | "jobs"
    | "mocks"
    | "scores"
    | "ratings"
    | "diagnostic"
    | "planStart"
    | "planDone"
    | "feedbackAt"
  >
>;

/** Saves changes to the plan. Creates it when `company` is known and there is none yet. */
export function update(patch: PlanPatch) {
  const next = { ...state, ...patch };
  if (!next.company) return;
  const plan: StudyPlan = {
    // Keep what other pages stored on it.
    ...(readPlan() ?? {}),
    company: next.company,
    drive: planEnd(next),
    provisional: next.drive === null,
    start: next.planStart,
    ratings: next.ratings ?? defaultRatings(),
    unrated: next.ratings === null,
    done: next.planDone,
    diagnostic: next.diagnostic ?? undefined,
    scores: next.scores,
    lab: next.lab,
    sets: next.sets,
    missed: next.missed,
    jobs: next.jobs,
    mocks: next.mocks,
    own: next.own,
    profiles: next.profiles,
    stage: next.stage,
    log: next.log,
    feedbackAt: next.feedbackAt,
  };
  saveCandidatePart("plan", plan);
  try {
    localStorage.removeItem(DRAFT);
    localStorage.removeItem(JOBS_DRAFT);
    localStorage.removeItem(TRY);
  } catch {
    /* storage is off */
  }
  reloadSaved();
}

/**
 * Puts another company on screen. The one being left keeps its date, plan and stage, and gets them back when
 * the student returns to it.
 */
export function companyPatch(
  s: Pick<
    StudyState,
    "company" | "profiles" | "drive" | "planStart" | "planDone" | "diagnostic" | "stage"
  >,
  id: string,
  today = todayISO(),
): PlanPatch {
  if (s.company === id) return {};
  const { [id]: kept, ...others } = s.profiles;
  const { drive, planStart, planDone, diagnostic, stage } = s;
  return {
    company: id,
    profiles: s.company
      ? { ...others, [s.company]: { drive, planStart, planDone, diagnostic, stage } }
      : others,
    ...(kept ?? { drive: null, planStart: today, planDone: [], diagnostic: null, stage: null }),
  };
}
export function switchCompany(id: string) {
  if (!getCompany(id) || state.company === id) return;
  const known = id in state.profiles;
  update(companyPatch(state, id));
  track(known ? "company_switched" : "company_added", { company: id });
}
export function removeCompany(id: string) {
  const { [id]: _gone, ...profiles } = state.profiles;
  update({ profiles, own: state.own.filter((c) => c.id !== id) });
}
/** Adds a company we have no page for, with the rounds the student ticked, and puts it on screen. */
export function addOwnCompany(name: string, rounds: string[]) {
  const clean = name.replace(/\s+/g, " ").trim().slice(0, 40);
  const slug = clean
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!slug || !rounds.length) return;
  const id = `own-${slug}`;
  const own = [...state.own.filter((c) => c.id !== id), { id, name: clean, rounds }];
  setOwnCompanies(own);
  update({ ...companyPatch(state, id), own });
  track("company_added", { company: "own" });
}
export function setStage(stage: Stage) {
  update({ stage });
  track("stage_set", { company: state.company, stage });
}

/** They sent the full form. Kept on the plan, so no other device asks again. */
export const markFeedbackGiven = () => update({ feedbackAt: new Date().toISOString() });

/** Adds to what was finished today. */
const logged = (...what: string[]): DayLog => {
  const today = todayISO();
  const before = state.log.date === today ? state.log.done : [];
  return { date: today, done: [...new Set([...before, ...what])] };
};

/** Counts today as a day with practice. */
export function markToday() {
  const today = todayISO();
  const activity = readJson<Record<string, number>>(ACTIVITY) ?? {};
  saveCandidatePart("activity", { ...activity, [today]: (activity[today] ?? 0) + 1 });
  window.dispatchEvent(new Event("htb-activity"));
  reloadSaved();
}

/** Keeps a finished readiness check: on the plan, or on this device until there is one. */
export function saveCheck(company: string, ratings: Ratings, diagnostic: DiagnosticRecord) {
  if (state.user && state.setupDone) {
    update({ ...companyPatch(state, company), ratings, diagnostic, log: logged("check") });
  } else {
    try {
      localStorage.setItem(DRAFT, JSON.stringify({ company, ratings, diagnostic }));
    } catch {
      /* the result is still on screen */
    }
  }
  markToday();
}

/** Plan days done after practising this skill today: finishing today's task ticks it off. */
export function planDoneAfter(
  s: Pick<StudyState, "company" | "drive" | "ratings" | "planStart" | "planDone">,
  skill: SkillId,
  today = todayISO(),
): string[] {
  const company = getCompany(s.company ?? undefined);
  if (!company || s.planDone.includes(today)) return s.planDone;
  const plan = buildPlan(company, s.ratings ?? defaultRatings(), s.planStart, planEnd(s));
  const task = plan.find((d) => d.date === today);
  const matches = task?.kind === "revision" || (task?.kind === "skill" && task.skill === skill);
  return matches ? [...s.planDone, today] : s.planDone;
}

/** The account record has a size limit, so the notebook keeps the newest. */
const MAX_MISSED = 60;
/** The mistakes notebook after some answers: wrong ones go in at the front, right ones come out. */
export function missedAfter(missed: string[], answers: Array<{ id: string; right: boolean }>) {
  const wrong = answers.filter((a) => !a.right).map((a) => a.id);
  const seen = new Set(answers.map((a) => a.id));
  return [...new Set(wrong), ...missed.filter((id) => !seen.has(id))].slice(0, MAX_MISSED);
}

/** A finished practice set: its own score, the skill's latest score, the day, and the notebook. */
export function saveSet(
  skill: SkillId,
  setId: string,
  answers: Array<{ id: string; right: boolean }>,
) {
  const score = {
    right: answers.filter((a) => a.right).length,
    total: answers.length,
    at: todayISO(),
  };
  update({
    scores: { ...state.scores, [skill]: score },
    sets: { ...state.sets, [setId]: score },
    missed: missedAfter(state.missed, answers),
    planDone: planDoneAfter(state, skill),
    log: logged(`skill:${skill}`),
  });
  markToday();
}

/** A finished mock: its score, each section as that skill's latest score, the day, and the notebook. */
export function saveMock(
  company: string,
  sections: Array<{ skill: SkillId; right: number; total: number }>,
  answers: Array<{ id: string; right: boolean }>,
) {
  const at = todayISO();
  const sum = (k: "right" | "total") => sections.reduce((n, x) => n + x[k], 0);
  update({
    mocks: { ...state.mocks, [company]: { right: sum("right"), total: sum("total"), at } },
    scores: {
      ...state.scores,
      ...Object.fromEntries(
        sections.map(({ skill, right, total }) => [skill, { right, total, at }]),
      ),
    },
    missed: missedAfter(state.missed, answers),
    planDone: sections.reduce(
      (done, x) => planDoneAfter({ ...state, planDone: done }, x.skill),
      state.planDone,
    ),
    log: logged(...sections.map((x) => `skill:${x.skill}`)),
  });
  markToday();
}

/** Answers outside a set: the daily question and the mistakes notebook. They do not change a skill's score. */
export function saveAnswers(answers: Array<{ id: string; right: boolean }>, step?: "mistakes") {
  update({
    missed: missedAfter(state.missed, answers),
    ...(step ? { log: logged(step) } : {}),
  });
  markToday();
}

/** The free questions on a job or company link. Without an account they wait here until there is one. */
export function saveTry(company: string, answers: Tried["answers"]) {
  if (state.user && state.setupDone) return saveAnswers(answers);
  try {
    localStorage.setItem(TRY, JSON.stringify({ company, answers } satisfies Tried));
  } catch {
    /* the result is still on screen */
  }
  reloadSaved();
}

export function saveScore(skill: SkillId, right: number, total: number) {
  update({
    scores: { ...state.scores, [skill]: { right, total, at: todayISO() } },
    planDone: planDoneAfter(state, skill),
    log: logged(`skill:${skill}`),
  });
  markToday();
}

/** Practice that has no score still counts: the day, and today's task when it is for this skill. */
export function completeToday(skill: SkillId) {
  update({ planDone: planDoneAfter(state, skill), log: logged(`skill:${skill}`) });
  markToday();
}

/** All tests passed in the built-in code editor. */
export function recordLabSolve(id: string) {
  update({ lab: [...new Set([...state.lab, id])] });
  completeToday("coding");
}

const toggled = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

export function togglePlanDay(date: string) {
  if (!state.planDone.includes(date)) track("plan_day_done", { company: state.company });
  update({ planDone: toggled(state.planDone, date) });
}

/** Set by live.tsx: ticks a question on the account. Signed out, it lasts for this visit. */
let solve: (id: string) => void = () => {};
export const setSolver = (fn: typeof solve) => {
  solve = fn;
};
export const toggleSolved = (id: string) => {
  if (!state.solved.includes(id)) completeToday("coding");
  solve(id);
};

export const targetCompany = (s: Pick<StudyState, "company">) =>
  getCompany(s.company ?? undefined) ?? null;

/** Where a day's practice opens, and what its button says. A coding day is a question to solve, not a quiz. */
export const taskFor = (skill: SkillId, label: string) =>
  skill === "coding"
    ? { to: "/coding-questions", action: "Solve a question" }
    : { to: `/practice/${skill}`, action: `Practise ${label.toLowerCase()}` };

/** Saves Jobs page choices on the plan, or on this device until there is one. */
export function saveJobs(patch: Partial<JobsState>) {
  const jobs = { ...state.jobs, ...patch };
  // The account record has a size limit, so the lists keep the newest.
  jobs.saved = jobs.saved.slice(0, 100);
  jobs.applied = jobs.applied.slice(0, 200);
  jobs.skills = jobs.skills.slice(0, 60);
  if (state.company) return update({ jobs });
  try {
    localStorage.setItem(JOBS_DRAFT, JSON.stringify(jobs));
  } catch {
    /* it lasts for this visit */
  }
  set({ jobs });
}
export function toggleJob(list: "saved" | "applied", id: string) {
  const on = !state.jobs[list].includes(id);
  saveJobs({ [list]: on ? [id, ...state.jobs[list]] : state.jobs[list].filter((x) => x !== id) });
  if (list === "applied" && on && state.company) update({ log: logged("apply") });
}
