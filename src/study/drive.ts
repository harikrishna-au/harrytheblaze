import {
  buildPlan,
  daysBetween,
  getCompany,
  isOwnCompany,
  roundSkills,
  todayISO,
  type Company,
  type SkillId,
} from "@/lib/companies";
import { matchCompany } from "@/lib/targetCompany";
import { SHORT_LABEL } from "./data";
import { closesOn, closingTime, type Job } from "./jobs/match";
import { defaultRatings, planEnd, taskFor, type Stage, type StudyState } from "./store";

/**
 * How Guruji decides what a student does today. Plain rules over what is already saved: no AI, so it is
 * instant, free and the same every time, and every step can say why it is there.
 */
export interface Step {
  id: "apply" | "check" | "skill" | "mistakes" | "round" | "revise" | "rest";
  title: string;
  /** Why this, for this student. One line. */
  why: string;
  to: string;
  /** What the button says. */
  action: string;
  skill?: SkillId;
  done: boolean;
}

export interface DayPlan {
  /** Today's small steps, in order, finished ones included. Never more than three. */
  steps: Step[];
  /** The one to do now. Null when today is finished. */
  next: Step | null;
  /** What Guruji says about it. */
  say: string;
}

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const lower = (s: string) => (s === "English" ? s : s.charAt(0).toLowerCase() + s.slice(1));
const label = (skill: SkillId) => lower(SHORT_LABEL[skill]);

/**
 * A role that can still be applied to. A listing with no date, or none we can read, counts as open. On the
 * last day the hour counts too, when the listing gives one. Listings are in Indian time.
 */
export const isOpen = (job: Job, today = todayISO(), now = new Date()) => {
  const last = closesOn(job);
  if (!last || last !== today) return !last || last > today;
  const at = closingTime(job);
  return !at || now < new Date(`${last}T${at}:00+05:30`);
};
const isJob = (job: Job) => !/intern/i.test(`${job.type ?? ""} ${job.title}`);
/** This company's roles, newest first: open before closed, and jobs before internships. */
export function companyJobs(jobs: Job[], companyId: string, today = todayISO()): Job[] {
  const name = isOwnCompany(companyId) ? getCompany(companyId)?.name.toLowerCase() : null;
  return jobs
    .filter((j) =>
      name
        ? (j.company ?? "").toLowerCase().includes(name)
        : matchCompany(j.company)?.id === companyId,
    )
    .sort(
      (a, b) =>
        Number(isOpen(b, today)) - Number(isOpen(a, today)) || Number(isJob(b)) - Number(isJob(a)),
    );
}

/** Where a student is: what they told us, or the first stage that makes sense for this company. */
export function stageOf(s: Pick<StudyState, "stage" | "jobs">, job: Job | null): Stage {
  if (s.stage) return s.stage;
  return job && isOpen(job) && !s.jobs.applied.includes(job.id) ? "apply" : "prepare";
}

/** 0 to 1. A last score counts first, then the self or checked rating, then nothing known. */
function strength(s: Pick<StudyState, "scores" | "ratings">, skill: SkillId) {
  const score = s.scores[skill];
  if (score?.total) return score.right / score.total;
  const rating = s.ratings?.[skill];
  return rating === undefined ? 0 : (Math.min(5, Math.max(1, rating)) - 1) / 4;
}
/** The skills a company tests, the one with most to gain first. */
export function companySkills(
  company: Company,
  s: Pick<StudyState, "scores" | "ratings">,
): SkillId[] {
  const need = (k: SkillId) => (company.weight[k] ?? 1) * (1 - strength(s, k));
  return roundSkills(company).sort(
    (a, b) => need(b) - need(a) || (company.weight[b] ?? 1) - (company.weight[a] ?? 1),
  );
}

/** A real piece of this company's rounds, for the skills that have one. */
function roundPiece(company: Company, skill: SkillId): Pick<Step, "title" | "to" | "action"> {
  switch (skill) {
    case "cognitive":
      return {
        title: "Play one timed game",
        to: `/games?company=${company.id}`,
        action: "Pick a game",
      };
    case "english":
      return {
        title: "Say it out loud once",
        to: "/try/communication",
        action: "Start speaking",
      };
    case "interview":
      return {
        title: "Answer one interview question",
        to: "/try/interview",
        action: "Start answering",
      };
    case "coding":
      return {
        title: "Solve one coding question",
        to: `/coding-questions?company=${company.id}`,
        action: "Pick a question",
      };
    default:
      return {
        title: `One more ${label(skill)} set`,
        to: `/practice/${skill}`,
        action: `Practise ${label(skill)}`,
      };
  }
}

export type DriveState = Pick<
  StudyState,
  | "company"
  | "drive"
  | "stage"
  | "jobs"
  | "log"
  | "ratings"
  | "scores"
  | "missed"
  | "planStart"
  | "planDone"
>;

export function dayPlan(
  company: Company,
  s: DriveState,
  job: Job | null,
  today = todayISO(),
): DayPlan {
  const log = s.log.date === today ? s.log.done : [];
  const stage = stageOf(s, job);
  // Once the test is behind them its date says nothing, and the interview is what is left to prepare.
  const testDone = stage === "test" || stage === "interview" || stage === "result";
  const left = s.drive && !testDone ? daysBetween(today, s.drive) : null;
  if (stage === "result")
    return { steps: [], next: null, say: "How did it go? Tell me, and we plan what comes next." };
  const ranked = companySkills(company, s);
  const steps: Step[] = [];

  const applied = !!job && s.jobs.applied.includes(job.id);
  const closes = job ? closesOn(job) : null;
  const closing = closes ? daysBetween(today, closes) : null;
  if (job && isOpen(job, today) && (applied ? log.includes("apply") : stage === "apply")) {
    steps.push({
      id: "apply",
      title: `Apply to ${company.name}`,
      why:
        closing === null
          ? "Practice only counts once your application is in."
          : closing <= 0
            ? "The listing says applications close today."
            : `The listing says it closes in ${days(closing)}.`,
      to: `/placement/${job.code || job.id}`,
      action: "Open the job",
      done: applied,
    });
  }

  if (left !== null && left >= 0 && left <= 2) {
    // The last days are for what they already know.
    if (s.missed.length || log.includes("mistakes"))
      steps.push({
        id: "mistakes",
        title: "Go over your mistakes",
        why: "These are the marks closest to you now.",
        to: "/mistakes/start",
        action: "Open them",
        done: log.includes("mistakes"),
      });
    else if (ranked[0])
      steps.push({
        id: "revise",
        title: `Light revision: ${label(ranked[0])}`,
        why: "One short set to stay sharp. No new topics now.",
        ...linkFor(ranked[0]),
        skill: ranked[0],
        done: log.includes(`skill:${ranked[0]}`),
      });
    steps.push({
      id: "rest",
      title: left === 0 ? "Go in calm" : "Get your things ready",
      why: "Check your ID, login and internet, then sleep early.",
      to: "/plan",
      action: "See the last days",
      done: false,
    });
  } else {
    if (!s.ratings || log.includes("check"))
      steps.push({
        id: "check",
        title: "Take the 5-minute check",
        why: `10 questions show where to start for ${company.name}.`,
        to: `/check?company=${company.id}`,
        action: "Start the check",
        done: log.includes("check"),
      });

    const planned = buildPlan(company, s.ratings ?? defaultRatings(), s.planStart, planEnd(s)).find(
      (d) => d.date === today,
    );
    const main =
      testDone && ranked.includes("interview")
        ? "interview"
        : planned?.kind === "skill" && planned.skill
          ? planned.skill
          : ranked[0];
    if (main)
      steps.push({
        id: "skill",
        title: `Practise ${label(main)}`,
        why: whySkill(company, s, main),
        ...linkFor(main),
        skill: main,
        done: s.planDone.includes(today) || log.includes(`skill:${main}`),
      });

    if (s.missed.length || log.includes("mistakes"))
      steps.push({
        id: "mistakes",
        title: s.missed.length === 1 ? "Put 1 mistake right" : "Put your mistakes right",
        why: s.missed.length
          ? `${s.missed.length} ${s.missed.length === 1 ? "question is" : "questions are"} waiting in your notebook.`
          : "Your notebook is empty now.",
        to: "/mistakes/start",
        action: "Fix them",
        done: log.includes("mistakes"),
      });

    // Not the skill they just practised, and heaviest for this company first.
    const other = ranked
      .filter((k) => k !== main)
      .sort((a, b) => (company.weight[b] ?? 1) - (company.weight[a] ?? 1))[0];
    if (other)
      steps.push({
        id: "round",
        ...roundPiece(company, other),
        why: `${company.name} tests ${label(other)} too. A short try is enough today.`,
        skill: other,
        done: log.includes(`skill:${other}`),
      });
  }

  const today3 = steps.slice(0, 3);
  const next = today3.find((x) => !x.done) ?? null;
  return { steps: today3, next, say: line(company, left, today3, next, testDone) };
}

function linkFor(skill: SkillId): Pick<Step, "to" | "action"> {
  const { to, action } = taskFor(skill, SHORT_LABEL[skill]);
  return { to, action: skill === "coding" ? action : "Start 5 questions" };
}

function whySkill(company: Company, s: DriveState, skill: SkillId) {
  const score = s.scores[skill];
  const heavy = (company.weight[skill] ?? 1) >= 4;
  const tests = heavy
    ? `${company.name} tests it heavily.`
    : `It is part of the ${company.name} rounds.`;
  if (score?.total) return `Your last score was ${score.right} of ${score.total}. ${tests}`;
  return s.ratings ? tests : `You have not tried this yet. ${tests}`;
}

function line(
  company: Company,
  left: number | null,
  steps: Step[],
  next: Step | null,
  testDone: boolean,
) {
  if (!next) return "Today is done. Rest well, and come back tomorrow.";
  const did = steps.filter((x) => x.done).length;
  if (did) return `${did} of ${steps.length} done. ${next.title} is next.`;
  if (testDone) return "The test is behind you. Now we get your answers ready.";
  if (next.id === "apply") return "First things first: get your application in.";
  if (left !== null && left > 0 && left <= 2)
    return `${company.name} is ${left === 1 ? "tomorrow" : "in 2 days"}. Nothing new now, only what you know.`;
  if (left === 0) return `${company.name} is today. You have done the work. Go in calm.`;
  return "Three small steps today. Start with this one.";
}
