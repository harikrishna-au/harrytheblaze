// Agent harness, pure logic. No network, no database, no Deno APIs, so it can be tested with
//   node supabase/functions/_shared/agent-core.test.ts
//
// The rule for every agent: plain code decides everything it can (who, when, what the facts
// are, whether there is budget left). The model only turns a small, validated set of facts into
// a short note, and anything it returns is checked before a student sees it. If the model is
// off, over budget or wrong, the student still gets a sensible answer from `rulesCoach`.

export const PROMPT_VERSION = "prepare-v1";

export const SKILL_IDS = ["aptitude", "reasoning", "english", "coding", "cognitive", "interview"] as const;
export type SkillId = (typeof SKILL_IDS)[number];

// Mirrors src/lib/companies.ts. Keep in step when a company is added there.
export const COMPANY_NAMES: Record<string, string> = {
  infosys: "Infosys",
  accenture: "Accenture",
  cognizant: "Cognizant",
  tcs: "TCS",
  wipro: "Wipro",
  capgemini: "Capgemini",
  hcltech: "HCLTech",
};

export const SKILL_LABEL: Record<SkillId, string> = {
  aptitude: "Quantitative aptitude",
  reasoning: "Logical reasoning",
  english: "English and communication",
  coding: "Coding",
  cognitive: "Cognitive games",
  interview: "Interviews",
};

// Mirrors the one-line tasks in src/lib/companies.ts (SKILLS[x].task).
const SKILL_TASK: Record<SkillId, string> = {
  aptitude: "Revise 5 formula cards, then solve 6 aptitude questions against the clock.",
  reasoning: "Do one timed reasoning set. Review every miss before you move on.",
  english: "Do one communication round, then replay your answer and fix one habit.",
  coding: "Solve 1 question from your weakest topic, 20 minutes, no hints until the timer ends.",
  cognitive: "Play two games you have not played this week and beat your last score.",
  interview: "Answer 5 interview questions out loud, then listen back or run the AI mock.",
};

// ─── Facts: the only thing that ever reaches the model ───────────────────────

export interface PrepareFacts {
  company: string;
  companyName: string;
  daysLeft: number;
  /** Self-rated readiness estimate, 0 to 100. Not a test result. */
  readiness: number;
  /** Biggest gaps first, at most 3. */
  gaps: SkillId[];
  streak: number;
  doneToday: boolean;
  /** Plan days that passed without being ticked, most recent 21 days. */
  missedDays: number;
}

const int = (v: unknown, min: number, max: number): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, Math.round(n)));
};

/**
 * Turns whatever the browser sent into clean facts, or null. Nothing here is free text:
 * the company and skills are checked against fixed lists, the rest are clamped numbers.
 * That keeps both prompt injection and prompt size out of the picture.
 */
export function normalizePrepareInput(raw: unknown): PrepareFacts | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  const company = typeof r.company === "string" ? r.company : "";
  if (!Object.prototype.hasOwnProperty.call(COMPANY_NAMES, company)) return null;

  const daysLeft = int(r.daysLeft, 0, 365);
  if (daysLeft === null || daysLeft < 1) return null;

  const readiness = int(r.readiness, 0, 100);
  if (readiness === null) return null;

  const seen = new Set<SkillId>();
  if (Array.isArray(r.gaps)) {
    for (const g of r.gaps) {
      if (typeof g === "string" && (SKILL_IDS as readonly string[]).includes(g)) seen.add(g as SkillId);
      if (seen.size === 3) break;
    }
  }

  return {
    company,
    companyName: COMPANY_NAMES[company],
    daysLeft,
    readiness,
    gaps: [...seen],
    streak: int(r.streak, 0, 60) ?? 0,
    doneToday: r.doneToday === true,
    missedDays: int(r.missedDays, 0, 21) ?? 0,
  };
}

// ─── Cache key: same situation, same answer ──────────────────────────────────

const daysBucket = (d: number) => (d <= 3 ? String(d) : d <= 7 ? "4-7" : d <= 14 ? "8-14" : "15+");
const streakBucket = (s: number) => (s === 0 ? "0" : s <= 2 ? "1-2" : s <= 6 ? "3-6" : "7+");
const missedBucket = (m: number) => (m === 0 ? "0" : m <= 2 ? "1-2" : "3+");

/** Coarse on purpose: many students share one situation, so one answer serves them all. */
export function situationKey(f: PrepareFacts): string {
  return [
    PROMPT_VERSION,
    f.company,
    `d${daysBucket(f.daysLeft)}`,
    `r${Math.round(f.readiness / 10) * 10}`,
    `g:${f.gaps.join(",")}`,
    `s${streakBucket(f.streak)}`,
    `t${f.doneToday ? 1 : 0}`,
    `m${missedBucket(f.missedDays)}`,
  ].join("|");
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ─── The answer a student sees ───────────────────────────────────────────────

export interface CoachTask {
  skill: SkillId | null;
  minutes: number;
  text: string;
}
export interface Coach {
  headline: string;
  why: string;
  tasks: CoachTask[];
  tip: string;
}

/** The answer with no model at all. Also what a student gets when the budget is used up. */
export function rulesCoach(f: PrepareFacts): Coach {
  const top = f.gaps[0];
  const days = `${f.daysLeft} day${f.daysLeft === 1 ? "" : "s"}`;

  if (f.daysLeft <= 2) {
    return {
      headline: "Final stretch: revise, don't cram",
      why: `${f.companyName} is ${days} away. New topics now cost more than they give.`,
      tasks: [
        { skill: top ?? null, minutes: 10, text: top ? `Re-read your notes on ${SKILL_LABEL[top].toLowerCase()} and redo two questions you missed.` : "Re-read your notes and redo two questions you missed." },
        { skill: null, minutes: 10, text: "Check the official notice for the reporting time, documents and ID you need." },
      ],
      tip: "Sleep and a calm morning are worth more than one extra question.",
    };
  }

  if (f.doneToday) {
    return {
      headline: "Today's 20 minutes are done",
      why: `${f.companyName} is ${days} away${f.streak > 1 ? ` and you are on a ${f.streak}-day streak` : ""}. Keep it going tomorrow.`,
      tasks: top ? [{ skill: top, minutes: 10, text: `Optional extra: ${SKILL_TASK[top]}` }] : [{ skill: null, minutes: 10, text: "Optional extra: redo one question you got wrong this week." }],
      tip: "A short session you repeat beats a long one you skip.",
    };
  }

  const second = f.gaps[1];
  const tasks: CoachTask[] = [];
  if (top) tasks.push({ skill: top, minutes: 12, text: SKILL_TASK[top] });
  if (second) tasks.push({ skill: second, minutes: 8, text: SKILL_TASK[second] });
  if (tasks.length === 0) tasks.push({ skill: null, minutes: 20, text: "Redo one question you got wrong this week and explain it out loud." });

  return {
    headline: top ? `Today: ${SKILL_LABEL[top]}` : "Today: stay sharp",
    why: top
      ? `${f.companyName} is ${days} away and ${SKILL_LABEL[top].toLowerCase()} is your biggest gap. Your readiness estimate is ${f.readiness}/100.`
      : `${f.companyName} is ${days} away and you rated yourself strong everywhere. Keep your speed up.`,
    tasks,
    tip: f.missedDays >= 3
      ? `You missed ${f.missedDays} plan days. Don't try to catch up. Do today's 20 minutes and carry on.`
      : "Do it before you open your phone for anything else.",
  };
}

// ─── Model prompt and output checking ────────────────────────────────────────

export function buildMessages(f: PrepareFacts): Array<{ role: "system" | "user"; content: string }> {
  const system = [
    "You write a short daily coaching note for an Indian college student preparing for a campus hiring drive.",
    "Use ONLY the facts you are given. Do not invent statistics, company rules, or what a company will ask.",
    "Never promise a job or a result. Be warm, direct and specific. No emojis, no links.",
    "The student has about 20 minutes today. Tasks must add up to 20 minutes or less.",
    'Reply with JSON only: {"headline": string (max 70 chars), "why": string (max 200 chars), "tasks": [{"skill": one of the given skill ids or null, "minutes": number, "text": string (max 110 chars)}] (1 to 3 items), "tip": string (max 130 chars)}',
  ].join(" ");

  const facts = {
    company: f.companyName,
    days_left: f.daysLeft,
    readiness_estimate_out_of_100: f.readiness,
    biggest_gaps_in_order: f.gaps.map((g) => ({ id: g, label: SKILL_LABEL[g] })),
    streak_days: f.streak,
    finished_todays_task: f.doneToday,
    missed_plan_days_recently: f.missedDays,
  };
  return [
    { role: "system", content: system },
    { role: "user", content: JSON.stringify(facts) },
  ];
}

const clean = (v: unknown, max: number): string => {
  if (typeof v !== "string") return "";
  // eslint-disable-next-line no-control-regex
  return v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
};
// Links, promises of a result, and claims about why a company decided something are never shown.
const hasLink = (s: string) =>
  /https?:\/\/|www\.|\.(com|in|org|io)\b|guarantee|definitely (get|crack)|will (get|crack|clear) (the|a|it)|recruiters? (rejected|thought|felt|saw|did not like)|(rejected|turned down) you because/i.test(s);

/** Returns a safe Coach, or null if the model's answer is unusable. Null means "use the rules". */
export function validateCoach(raw: unknown): Coach | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;

  const headline = clean(o.headline, 70);
  const why = clean(o.why, 200);
  const tip = clean(o.tip, 130);
  if (!headline || !why || !Array.isArray(o.tasks)) return null;

  const tasks: CoachTask[] = [];
  for (const t of o.tasks.slice(0, 3)) {
    if (!t || typeof t !== "object") continue;
    const tt = t as Record<string, unknown>;
    const text = clean(tt.text, 110);
    if (!text) continue;
    const skill = typeof tt.skill === "string" && (SKILL_IDS as readonly string[]).includes(tt.skill) ? (tt.skill as SkillId) : null;
    tasks.push({ skill, minutes: int(tt.minutes, 5, 30) ?? 10, text });
  }
  if (tasks.length === 0) return null;
  if ([headline, why, tip, ...tasks.map((t) => t.text)].some(hasLink)) return null;

  return { headline, why, tasks, tip: tip || "Small and steady beats long and rare." };
}

// ─── Money ───────────────────────────────────────────────────────────────────

export interface Rates {
  /** US dollars per million tokens. Check the provider's price list before trusting these. */
  inUsdPerM: number;
  outUsdPerM: number;
  usdInr: number;
}

export const DEFAULT_RATES: Rates = { inUsdPerM: 0.15, outUsdPerM: 0.6, usdInr: 93 };

export function costInr(promptTokens: number, completionTokens: number, rates: Rates = DEFAULT_RATES): number {
  const usd = (promptTokens * rates.inUsdPerM + completionTokens * rates.outUsdPerM) / 1_000_000;
  return Math.round(usd * rates.usdInr * 10_000) / 10_000;
}

export type BudgetDecision = "allow" | "user_cap" | "global_cap";

/** Order matters: the global switch wins, so one busy day can never overspend the whole budget. */
export function decideBudget(o: {
  userFreshRuns24h: number;
  userLimit: number;
  spend24hInr: number;
  dailyBudgetInr: number;
}): BudgetDecision {
  if (o.spend24hInr >= o.dailyBudgetInr) return "global_cap";
  if (o.userFreshRuns24h >= o.userLimit) return "user_cap";
  return "allow";
}
