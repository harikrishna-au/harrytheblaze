// Recovery coach, pure logic (no network, no database). Tested with
//   node supabase/functions/_shared/agent-recovery.test.ts
//
// A student logs a drive they attended using fixed choices only: company, round, outcome and up to
// four "what got in my way" tags. Nothing typed by the student is ever stored or sent to a model.
//
// Wording rule: this coach reports what the STUDENT marked ("you marked running out of time in
// 3 of 4 drives"). It never claims to know why a company said no.

import { COMPANY_NAMES, SKILL_LABEL, type Coach, type CoachTask, type SkillId } from "./agent-core.ts";

export const RECOVERY_PROMPT_VERSION = "recovery-v1";

export const ROUNDS = {
  online_test: "Online test",
  coding: "Coding round",
  technical: "Technical interview",
  hr: "HR interview",
  group_discussion: "Group discussion",
  other: "Another round",
} as const;
export type RoundId = keyof typeof ROUNDS;

export const OUTCOMES = {
  cleared: "Cleared it",
  not_cleared: "Did not clear",
  waiting: "Waiting to hear",
} as const;
export type OutcomeId = keyof typeof OUTCOMES;

export interface Blocker {
  label: string;
  /** Where to practise it. null means the fix is not a skill. */
  skill: SkillId | null;
  /** One concrete next step, in our words. */
  step: string;
}

export const BLOCKERS: Record<string, Blocker> = {
  ran_out_of_time: { label: "Ran out of time", skill: "aptitude", step: "Do one timed set and skip any question that takes more than 90 seconds on the first pass." },
  accuracy: { label: "Too many wrong answers", skill: "reasoning", step: "Do one reasoning set slowly, then write down the reason for every miss before moving on." },
  coding_stuck: { label: "Got stuck on the coding problem", skill: "coding", step: "Solve one problem from your weakest topic in 20 minutes, and write the plan in comments before any code." },
  concepts_gap: { label: "Gaps in core concepts (OOPs, DBMS, OS)", skill: "interview", step: "Pick one concept you hesitated on and explain it out loud in two minutes without notes." },
  nerves: { label: "Nerves or blanking out", skill: "interview", step: "Answer three questions out loud on a recording, then listen back. Doing it on tape is what makes the room feel familiar." },
  communication: { label: "Could not explain clearly", skill: "english", step: "Do one communication round, replay your answer, and fix one habit such as fillers or a slow start." },
  unfamiliar_format: { label: "Did not know the format", skill: null, step: "Read the company page for the round format, then do one full timed mock so nothing about the layout is new." },
  project_explain: { label: "Could not explain my project", skill: "interview", step: "Write your project in four sentences: the problem, what you built, one hard part, one result. Say it aloud twice." },
  tech_issue: { label: "Technical or connection trouble", skill: null, step: "Before the next test, check your laptop, charger, browser and network the night before, and keep a phone hotspot ready." },
};
export const BLOCKER_IDS = Object.keys(BLOCKERS);

// ─── What a student can log ──────────────────────────────────────────────────

export interface DriveLog {
  company: string;
  round: RoundId;
  outcome: OutcomeId;
  blockers: string[];
}

const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/** Strict check of one drive log. Returns clean values or null. Anything unknown is dropped. */
export function normalizeDriveLog(raw: unknown): DriveLog | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const meta = (r.meta && typeof r.meta === "object" ? r.meta : r) as Record<string, unknown>;

  const company = typeof r.company === "string" ? r.company : "";
  if (!has(COMPANY_NAMES, company)) return null;

  const round = typeof meta.round === "string" ? meta.round : "";
  if (!has(ROUNDS, round)) return null;

  const outcome = typeof meta.outcome === "string" ? meta.outcome : "";
  if (!has(OUTCOMES, outcome)) return null;

  const blockers: string[] = [];
  if (Array.isArray(meta.blockers)) {
    for (const b of meta.blockers) {
      if (typeof b === "string" && has(BLOCKERS, b) && !blockers.includes(b)) blockers.push(b);
      if (blockers.length === 4) break;
    }
  }
  return { company, round: round as RoundId, outcome: outcome as OutcomeId, blockers };
}

/** What goes into student_events.meta. */
export const driveMeta = (d: DriveLog) => ({ round: d.round, outcome: d.outcome, blockers: d.blockers });

// ─── Facts: summary of the student's own logs ────────────────────────────────

export interface DriveRow {
  company: string | null;
  meta: unknown;
  created_at: string;
}

export interface RecoveryFacts {
  drives: number;
  cleared: number;
  notCleared: number;
  waiting: number;
  /** Most marked first, at most 3. */
  topBlockers: Array<{ id: string; count: number }>;
  /** The round where the most drives did not clear, if any did not. */
  weakestRound: RoundId | null;
  daysSinceLast: number;
}

const DAY = 24 * 60 * 60 * 1000;

export function summarizeDrives(rows: DriveRow[], nowMs: number): RecoveryFacts {
  const logs: Array<DriveLog & { at: number }> = [];
  for (const row of rows.slice(0, 20)) {
    const log = normalizeDriveLog({ company: row.company, meta: row.meta });
    const at = Date.parse(row.created_at);
    if (log && Number.isFinite(at)) logs.push({ ...log, at });
  }

  const count = (o: OutcomeId) => logs.filter((l) => l.outcome === o).length;

  const tally = new Map<string, number>();
  for (const l of logs) for (const b of l.blockers) tally.set(b, (tally.get(b) ?? 0) + 1);
  const topBlockers = [...tally.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([id, c]) => ({ id, count: c }));

  const failedByRound = new Map<RoundId, number>();
  for (const l of logs) if (l.outcome === "not_cleared") failedByRound.set(l.round, (failedByRound.get(l.round) ?? 0) + 1);
  const order = Object.keys(ROUNDS) as RoundId[];
  const weakestRound = [...failedByRound.entries()]
    .sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0]))[0]?.[0] ?? null;

  const last = logs.reduce((m, l) => Math.max(m, l.at), 0);
  return {
    drives: logs.length,
    cleared: count("cleared"),
    notCleared: count("not_cleared"),
    waiting: count("waiting"),
    topBlockers,
    weakestRound,
    daysSinceLast: last ? Math.max(0, Math.floor((nowMs - last) / DAY)) : 0,
  };
}

// ─── Cache key ───────────────────────────────────────────────────────────────

const bucket = (n: number) => (n === 0 ? "0" : n === 1 ? "1" : n <= 3 ? "2-3" : "4+");

/** Coarse on purpose, so students with the same pattern share one answer. */
export function recoveryKey(f: RecoveryFacts): string {
  return [
    RECOVERY_PROMPT_VERSION,
    `n${bucket(f.drives)}`,
    `x${bucket(f.notCleared)}`,
    `c${bucket(f.cleared)}`,
    `b:${f.topBlockers.slice(0, 2).map((b) => b.id).join(",")}`,
    `w:${f.weakestRound ?? "-"}`,
  ].join("|");
}

// ─── The answer with no model ────────────────────────────────────────────────

const stepFor = (id: string, minutes: number): CoachTask => ({ skill: BLOCKERS[id].skill, minutes, text: BLOCKERS[id].step.slice(0, 110) });

export function rulesRecovery(f: RecoveryFacts): Coach {
  if (f.drives === 0) {
    return {
      headline: "Log a drive to get started",
      why: "Once you log a drive and what got in your way, this coach can show you the pattern across drives.",
      tasks: [{ skill: null, minutes: 2, text: "Log the last drive or test you attended, even a practice one." }],
      tip: "Log it the same day. You remember the details better.",
    };
  }

  if (f.notCleared === 0) {
    return {
      headline: "No setbacks logged so far",
      why: `You have logged ${f.drives} drive${f.drives === 1 ? "" : "s"} and none is marked as not cleared. Keep logging so a pattern shows up if one starts.`,
      tasks: f.topBlockers[0] ? [stepFor(f.topBlockers[0].id, 15)] : [{ skill: null, minutes: 10, text: "Redo one question you found hard in your last drive." }],
      tip: "Log the next one as soon as it ends.",
    };
  }

  const top = f.topBlockers[0];
  const second = f.topBlockers[1];
  const roundLine = f.weakestRound ? ` The round that did not clear most often was the ${ROUNDS[f.weakestRound].toLowerCase()}.` : "";

  if (!top) {
    return {
      headline: "Add what got in your way",
      why: `You logged ${f.notCleared} drive${f.notCleared === 1 ? "" : "s"} that did not clear but no blockers.${roundLine} Tick what got in your way on the next log to see a pattern.`,
      tasks: f.weakestRound ? [{ skill: null, minutes: 15, text: `Do one timed practice for the ${ROUNDS[f.weakestRound].toLowerCase()} and note what slowed you down.` }] : [{ skill: null, minutes: 15, text: "Do one timed practice round and note what slowed you down." }],
      tip: "Be specific. One honest tag is worth more than none.",
    };
  }

  const tasks = [stepFor(top.id, 12)];
  if (second) tasks.push(stepFor(second.id, 8));
  return {
    headline: `Your pattern: ${BLOCKERS[top.id].label.toLowerCase()}`,
    why: `You marked "${BLOCKERS[top.id].label.toLowerCase()}" in ${top.count} of ${f.drives} drive${f.drives === 1 ? "" : "s"}.${roundLine} This comes from your own logs, not from the companies.`.slice(0, 200),
    tasks,
    tip: f.daysSinceLast > 14
      ? "It has been a while since your last log. Start with the first step today."
      : "One drive that goes wrong shows you what to fix. It does not predict the next one.",
  };
}

// ─── Model prompt ────────────────────────────────────────────────────────────

export function recoveryMessages(f: RecoveryFacts): Array<{ role: "system" | "user"; content: string }> {
  const system = [
    "You write a short recovery note for an Indian college student after campus drives that did not all go well.",
    "Use ONLY the facts given. These facts are what the STUDENT chose to log. You do not know why any company decided anything: never say or imply a recruiter's reason.",
    "Do not invent statistics or company rules. Never promise a job or a result. Warm, direct, specific. No emojis, no links.",
    "Name the pattern in their own logs, then give 1 to 3 concrete steps that fit in 20 minutes total.",
    'Reply with JSON only: {"headline": string (max 70 chars), "why": string (max 200 chars), "tasks": [{"skill": one of aptitude|reasoning|english|coding|cognitive|interview or null, "minutes": number, "text": string (max 110 chars)}], "tip": string (max 130 chars)}',
  ].join(" ");

  const facts = {
    drives_logged: f.drives,
    cleared: f.cleared,
    not_cleared: f.notCleared,
    waiting: f.waiting,
    blockers_student_marked_most_first: f.topBlockers.map((b) => ({ label: BLOCKERS[b.id].label, times: b.count, practise: BLOCKERS[b.id].skill ? SKILL_LABEL[BLOCKERS[b.id].skill as SkillId] : null })),
    round_that_did_not_clear_most: f.weakestRound ? ROUNDS[f.weakestRound] : null,
    days_since_last_log: f.daysSinceLast,
  };
  return [
    { role: "system", content: system },
    { role: "user", content: JSON.stringify(facts) },
  ];
}
