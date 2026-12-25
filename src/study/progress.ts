import type { Company, SkillId } from "@/lib/companies";
import { CODING_TOPICS, FREE_IDS } from "@/pages/coding-questions/data";
import type { StudyState } from "./store";

/** A round counts as ready when every skill in it has a last score of at least this share. */
const READY = 0.6;

export interface RoundStep {
  name: string;
  what: string;
  skills: SkillId[];
  /** Skills in this round with any score. */
  practised: number;
  /** Average last score, 0 to 100. A skill not started counts as 0. */
  percent: number;
  status: "ready" | "current" | "ahead";
  /** What to practise next for this round: not started first, then the lowest score. */
  next: SkillId;
}

/** The student's place in a company's rounds, from saved scores only. "current" is the first round not ready. */
export function roundSteps(company: Company, scores: StudyState["scores"]): RoundStep[] {
  const share = (s: SkillId) => {
    const x = scores[s];
    return x && x.total > 0 ? x.right / x.total : 0;
  };
  let found = false;
  return company.rounds.map((round) => {
    const { skills } = round;
    const ready = skills.every((s) => share(s) >= READY);
    const status = ready ? "ready" : found ? "ahead" : "current";
    if (!ready) found = true;
    return {
      name: round.name,
      what: round.what,
      skills,
      practised: skills.filter((s) => scores[s]).length,
      percent: Math.round((skills.reduce((sum, s) => sum + share(s), 0) / skills.length) * 100),
      status,
      next: [...skills].sort((a, b) => share(a) - share(b))[0],
    };
  });
}

/** Solved and total by difficulty for the questions this student can open, and the first unsolved one. */
export function codingProgress(solved: string[], hasPass: boolean) {
  const done = new Set(solved);
  const open = CODING_TOPICS.flatMap((topic) =>
    topic.problems
      .filter((p) => hasPass || FREE_IDS.has(p.id))
      .map((problem) => ({ topic, problem })),
  );
  const levels = [...new Set(open.map((x) => x.problem.difficulty))].map((level) => {
    const all = open.filter((x) => x.problem.difficulty === level);
    return { level, total: all.length, solved: all.filter((x) => done.has(x.problem.id)).length };
  });
  return {
    total: open.length,
    solved: open.filter((x) => done.has(x.problem.id)).length,
    levels,
    next: open.find((x) => !done.has(x.problem.id)) ?? null,
  };
}

export interface Milestone {
  id: string;
  name: string;
  /** What earns it, in one short line. */
  how: string;
  now: number;
  goal: number;
}

/** Small goals on the Progress screen, all worked out from saved practice. */
export function milestones(
  s: Pick<StudyState, "sets" | "scores" | "days" | "solved" | "lab" | "ratings">,
  run: number,
  games: number,
): Milestone[] {
  const sets = Object.values(s.sets);
  const coding = s.solved.length + s.lab.length;
  return [
    {
      id: "check",
      name: "Know where you stand",
      how: "Take the readiness check",
      now: s.ratings ? 1 : 0,
      goal: 1,
    },
    { id: "streak3", name: "Three in a row", how: "Practise 3 days in a row", now: run, goal: 3 },
    { id: "streak7", name: "Full week", how: "Practise 7 days in a row", now: run, goal: 7 },
    {
      id: "skills",
      name: "All-rounder",
      how: "Score in all 6 skills",
      now: Object.keys(s.scores).length,
      goal: 6,
    },
    { id: "sets", name: "Set by set", how: "Finish 10 practice sets", now: sets.length, goal: 10 },
    {
      id: "perfect",
      name: "Clean sheet",
      how: "Get every question in a set right",
      now: sets.some((x) => x.total > 0 && x.right === x.total) ? 1 : 0,
      goal: 1,
    },
    {
      id: "coding",
      name: "Problem solver",
      how: "Solve 25 coding questions",
      now: coding,
      goal: 25,
    },
    { id: "games", name: "Game ready", how: "Play 5 different games", now: games, goal: 5 },
  ].map((m) => ({ ...m, now: Math.min(m.now, m.goal) }));
}
