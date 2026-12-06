// Opportunity coach, pure logic. Tested with
//   node supabase/functions/_shared/agent-opportunity.test.ts
//
// Which companies should a student aim at first? Plain code answers that: it compares the
// student's own 1 to 5 self-ratings with how much each company is reported to lean on each skill.
// The model only writes a one-line reason per company. It never picks or reorders anyone,
// and it never talks about openings, salaries or odds.
//
// This is a fit estimate from self-ratings. It is not a prediction of selection.

import { COMPANY_NAMES, SKILL_IDS, SKILL_LABEL, type SkillId } from "./agent-core.ts";
import { BLOCKERS } from "./agent-recovery.ts";

export const OPPORTUNITY_PROMPT_VERSION = "opportunity-v1";

// Mirrors `weight` in src/lib/companies.ts. agent-opportunity.test.ts fails if they drift apart.
export const WEIGHTS: Record<string, Record<SkillId, number>> = {
  infosys: { aptitude: 3, reasoning: 3, english: 3, coding: 5, interview: 4, cognitive: 1 },
  accenture: { aptitude: 2, reasoning: 3, english: 4, coding: 3, interview: 3, cognitive: 5 },
  cognizant: { aptitude: 3, reasoning: 3, english: 4, coding: 3, interview: 3, cognitive: 5 },
  tcs: { aptitude: 5, reasoning: 4, english: 4, coding: 3, interview: 3, cognitive: 1 },
  wipro: { aptitude: 4, reasoning: 4, english: 5, coding: 4, interview: 3, cognitive: 1 },
  capgemini: { aptitude: 3, reasoning: 3, english: 4, coding: 4, interview: 3, cognitive: 3 },
  hcltech: { aptitude: 4, reasoning: 3, english: 4, coding: 3, interview: 3, cognitive: 1 },
};

export type Ratings = Record<SkillId, number>;

export interface OpportunityFacts {
  ratings: Ratings;
  /** Blockers the student marked most in their drive logs (server-side data), at most 2. */
  topBlockers: string[];
}

const rating = (v: unknown): number => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(5, Math.max(1, Math.round(n))) : 3;
};

/** Clean ratings from the browser. Missing or odd values become 3 (okay). Returns null if nothing usable was sent. */
export function normalizeRatings(raw: unknown): Ratings | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (!SKILL_IDS.some((s) => Object.prototype.hasOwnProperty.call(r, s))) return null;
  return Object.fromEntries(SKILL_IDS.map((s) => [s, rating(r[s])])) as Ratings;
}

export interface Pick {
  company: string;
  name: string;
  /** 0 to 100, how closely your ratings match what this company leans on. */
  fit: number;
  /** The skill with the biggest gap for this company, or null if you rated yourself strong on all. */
  focus: SkillId | null;
  tier: "best" | "close" | "stretch";
}

/** Same formula as readiness() in src/lib/companies.ts: weight x (rating - 1), out of weight x 4. */
export function fitFor(company: string, ratings: Ratings): number {
  const w = WEIGHTS[company];
  let got = 0;
  let max = 0;
  for (const s of SKILL_IDS) {
    got += w[s] * (ratings[s] - 1);
    max += w[s] * 4;
  }
  return max === 0 ? 0 : Math.round((got / max) * 100);
}

function focusFor(company: string, ratings: Ratings): SkillId | null {
  const w = WEIGHTS[company];
  const gaps = SKILL_IDS.map((s) => ({ s, g: w[s] * (5 - ratings[s]) }))
    .filter((x) => x.g > 0)
    .sort((a, b) => b.g - a.g || a.s.localeCompare(b.s));
  return gaps[0]?.s ?? null;
}

/** Top three companies by fit. Ties go to the name that comes first, so the answer is stable. */
export function rankCompanies(ratings: Ratings): Pick[] {
  const tiers = ["best", "close", "stretch"] as const;
  return Object.keys(WEIGHTS)
    .map((company) => ({ company, name: COMPANY_NAMES[company], fit: fitFor(company, ratings), focus: focusFor(company, ratings) }))
    .sort((a, b) => b.fit - a.fit || a.name.localeCompare(b.name))
    .slice(0, 3)
    .map((p, i) => ({ ...p, tier: tiers[i] }));
}

export function opportunityKey(picks: Pick[], topBlockers: string[]): string {
  return [
    OPPORTUNITY_PROMPT_VERSION,
    picks.map((p) => `${p.company}:${Math.round(p.fit / 10) * 10}:${p.focus ?? "-"}`).join(","),
    `b:${topBlockers.slice(0, 2).join(",")}`,
  ].join("|");
}

// ─── The shape the model writes and the cache stores ─────────────────────────

export interface OpportunityNote {
  headline: string;
  why: string;
  /** One line per company id. */
  lines: Record<string, string>;
  tip: string;
}

const TIER_WORD = { best: "closest fit right now", close: "close behind", stretch: "a stretch worth aiming at" } as const;

/** The note with no model at all. */
export function rulesOpportunity(picks: Pick[], topBlockers: string[]): OpportunityNote {
  const lines: Record<string, string> = {};
  for (const p of picks) {
    lines[p.company] = p.focus
      ? `Your ratings fit ${p.name} at ${p.fit}/100. Closing your ${SKILL_LABEL[p.focus].toLowerCase()} gap helps most here.`
      : `Your ratings fit ${p.name} at ${p.fit}/100 and you rated yourself strong on everything it leans on.`;
  }
  const first = picks[0];
  const blocker = topBlockers[0] && BLOCKERS[topBlockers[0]] ? BLOCKERS[topBlockers[0]].label.toLowerCase() : null;
  return {
    headline: first ? `Start with ${first.name}` : "Rate your skills first",
    why: first
      ? `${first.name} is your ${TIER_WORD[first.tier]}, based on how you rated yourself. This is a fit estimate, not a prediction.`
      : "Rate yourself on the six skills and we will show where your strengths fit best.",
    lines,
    tip: blocker
      ? `You marked "${blocker}" in your drive logs. Fix that first and your fit numbers will mean more.`
      : "Open each company page to see the rounds, then build a plan for the one you pick.",
  };
}

// ─── Model prompt and output checking ────────────────────────────────────────

export function opportunityMessages(picks: Pick[], topBlockers: string[]): Array<{ role: "system" | "user"; content: string }> {
  const system = [
    "You help an Indian college student decide which hiring drives to prepare for first.",
    "The ranking is already decided by code: do NOT change it and do NOT mention any company that is not listed.",
    "Use ONLY the facts given. No salaries, no openings, no dates, no odds of selection, no promises. No emojis, no links.",
    'Reply with JSON only: {"headline": string (max 70 chars), "why": string (max 200 chars), "lines": {"<company id>": string (max 140 chars, one reason why it fits and one thing to work on)}, "tip": string (max 130 chars)}',
  ].join(" ");

  const facts = {
    ranked_by_fit_estimate_from_self_ratings: picks.map((p) => ({
      id: p.company,
      name: p.name,
      fit_out_of_100: p.fit,
      biggest_gap: p.focus ? SKILL_LABEL[p.focus] : null,
      position: TIER_WORD[p.tier],
    })),
    blockers_student_marked_in_drive_logs: topBlockers.filter((b) => BLOCKERS[b]).map((b) => BLOCKERS[b].label),
  };
  return [
    { role: "system", content: system },
    { role: "user", content: JSON.stringify(facts) },
  ];
}

const clean = (v: unknown, max: number) =>
  // eslint-disable-next-line no-control-regex
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
const BAD = /https?:\/\/|www\.|\.(com|in|org|io)\b|guarantee|definitely (get|crack)|will (get|crack|clear) (the|a|it)|\b(lpa|salary|package|ctc|vacanc|opening)/i;

/**
 * Checks what the model wrote. `allowed` is the list of company ids the code ranked, so a line for
 * any other company is dropped. Returns null if the headline or reason is unusable.
 */
export function validateOpportunity(raw: unknown, allowed: string[]): OpportunityNote | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const headline = clean(o.headline, 70);
  const why = clean(o.why, 200);
  const tip = clean(o.tip, 130);
  if (!headline || !why) return null;

  const lines: Record<string, string> = {};
  if (o.lines && typeof o.lines === "object") {
    for (const id of allowed) {
      const t = clean((o.lines as Record<string, unknown>)[id], 140);
      if (t) lines[id] = t;
    }
  }
  if (Object.keys(lines).length === 0) return null;
  if ([headline, why, tip, ...Object.values(lines)].some((t) => BAD.test(t))) return null;
  return { headline, why, lines, tip: tip || "Open each company page to see the rounds." };
}

/** Always returns a line for every pick: the model's if it wrote one, else the rules line. */
export function withFallbackLines(note: OpportunityNote, picks: Pick[], topBlockers: string[]): OpportunityNote {
  const fallback = rulesOpportunity(picks, topBlockers).lines;
  return { ...note, lines: Object.fromEntries(picks.map((p) => [p.company, note.lines[p.company] ?? fallback[p.company]])) };
}
