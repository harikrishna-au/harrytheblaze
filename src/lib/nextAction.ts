import {
  SKILLS,
  buildPlan,
  daysBetween,
  practiceFor,
  type Company,
  type SkillId,
} from "@/lib/companies";
import type { ActivityResults } from "@/lib/activityResults";
import type { Goal } from "@/lib/intent";
import { COMMUNICATION_ROUND, diagnosticPath } from "@/lib/targetCompany";
import { weakestActionSummary, type SavedPlan } from "@/pages/plan/diagnostic";

/** One suggested step. `id` is sent with analytics, so each rule can be compared. */
export interface NextAction {
  id: string;
  label: string;
  why: string;
  to: string;
}

export interface NextInput {
  goal?: Goal;
  target: Company | null;
  /** The saved plan, only when it is for `target`. */
  plan: SavedPlan | null;
  today: string;
  isPremium: boolean;
  results: ActivityResults;
  /** Today's coding problem, or null once it is done. */
  dailyTitle: string | null;
}

/**
 * Where to practise a skill for this company, with a label that says what opens. Free students get
 * the free practice, never a link that turns out to be a paid test.
 */
export function practiceLink(
  skill: SkillId,
  company: Company | null,
  isPremium: boolean,
): { label: string; to: string } {
  const round = company ? COMMUNICATION_ROUND[company.id] : undefined;
  // The full rounds are Premium, so a free student gets the free sample, not a paywall.
  if (skill === "english" && !isPremium)
    return { label: "Free communication sample", to: "/try/communication" };
  if (skill === "english" && round) return { label: "Communication rounds", to: round };
  if (skill === "reasoning" && isPremium && company?.id === "infosys")
    return { label: "Infosys SE timed mock (100 minutes)", to: "/infosys-se/mock" };
  return practiceFor(skill, company?.id);
}

export const practicePath = (skill: SkillId, company: Company | null, isPremium: boolean): string =>
  practiceLink(skill, company, isPremium).to;

/** When a skill was last practised, for the skills whose practice saves a result. */
function lastPractised(skill: SkillId, results: ActivityResults): string {
  const isTalk = (path: string) =>
    path.startsWith("/game/communication") || path === "/try/communication";
  return Object.entries(results)
    .filter(([path]) =>
      skill === "english"
        ? isTalk(path)
        : skill === "cognitive"
          ? path.startsWith("/game/") && !isTalk(path)
          : false,
    )
    .reduce((latest, [, r]) => (r.lastPlayedAt > latest ? r.lastPlayedAt : latest), "");
}

/**
 * What to do next, most useful first. Plain rules on the student's own data: no AI, and nothing is
 * suggested that they have already done.
 */
export function nextActions(input: NextInput): NextAction[] {
  const { goal, target, plan, today, isPremium, results, dailyTitle } = input;
  const out: NextAction[] = [];
  const add = (a: NextAction) => {
    if (!out.some((x) => x.id === a.id || x.to === a.to)) out.push(a);
  };

  const left = plan ? daysBetween(today, plan.drive) : 0;
  const planOpen = !!plan && left > 0 && !plan.done.includes(today);
  if (target && plan && planOpen && !plan.provisional && left <= 7) {
    add({
      id: "revise",
      label: "Start today's revision",
      why: `Your ${target.name} drive is in ${left} ${left === 1 ? "day" : "days"}.`,
      to: "/plan",
    });
  }

  const coding: NextAction | null = dailyTitle
    ? {
        id: "daily_problem",
        label: "Solve today's problem",
        why: dailyTitle,
        to: `/coding-questions?q=${encodeURIComponent(dailyTitle)}`,
      }
    : null;

  if (goal === "jobs")
    add({ id: "jobs", label: "See who is hiring", why: "Open jobs for freshers.", to: "/hiring" });
  if (goal === "coding" && coding) add(coding);
  if (goal === "resume")
    add(
      isPremium
        ? {
            id: "resume",
            label: "Build your resume",
            why: "Match it to the job you want.",
            to: "/forge",
          }
        : {
            id: "profile",
            label: "Fill in your profile",
            why: "Your resume starts from these details.",
            to: "/profile",
          },
    );
  if (goal === "interviews")
    add(
      isPremium
        ? {
            id: "interview",
            label: "Start a mock interview",
            why: "Answer out loud and get feedback.",
            to: "/ai-interview",
          }
        : {
            id: "speaking",
            label: "Try one interview question",
            why: "Free. Answer out loud and see what to add.",
            to: "/try/interview",
          },
    );

  if (!target) {
    add({
      id: "choose_company",
      label: "Choose a company",
      why: "See its rounds and what to practise.",
      to: "/companies",
    });
  } else if (!plan?.diagnostic) {
    add({
      id: "diagnostic",
      label: "Start your free readiness check",
      why: `5 minutes. See your weak topics for ${target.name}.`,
      to: diagnosticPath(target.id),
    });
  } else {
    const task = planOpen
      ? buildPlan(target, plan.ratings, plan.start, plan.drive).find((d) => d.date === today)
      : undefined;
    if (task && task.kind !== "rest")
      add({ id: "plan_task", label: "Do today's plan", why: task.title, to: "/plan" });

    const takenAt = plan.diagnostic.takenAt;
    const weak = weakestActionSummary(target, plan.ratings).filter(
      (w) =>
        lastPractised(w.skill, results) <= takenAt &&
        !(w.skill === "coding" && !coding) &&
        // The AI interview is Premium, so it is never a free student's "next step".
        (isPremium || w.skill !== "interview"),
    );
    for (const w of weak.slice(0, 2))
      add({
        id: `weak_${w.skill}`,
        label: `Practise ${w.label.charAt(0).toLowerCase()}${w.label.slice(1)}`,
        why: `${plan.diagnostic.perSkillPercent[w.skill]}% in your check.`,
        to: practicePath(w.skill, target, isPremium),
      });

    if (daysBetween(takenAt.slice(0, 10), today) >= 7)
      add({
        id: "recheck",
        label: "Retake the readiness check",
        why: "See what a week of practice changed.",
        to: diagnosticPath(target.id),
      });
  }

  if (coding) add(coding);
  if (target && isPremium)
    add({
      id: "interview",
      label: "Start a mock interview",
      why: "Answer out loud and get feedback.",
      to: "/ai-interview",
    });
  add({ id: "jobs", label: "See who is hiring", why: "Open jobs for freshers.", to: "/hiring" });
  return out;
}
