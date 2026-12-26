import {
  SKILLS,
  buildPlan,
  daysBetween,
  readiness,
  streak,
  todayISO,
  type SkillId,
} from "@/lib/companies";
import { SHORT_LABEL } from "../data";
import { passName, type usePasses } from "../pricing";
import { defaultRatings, planEnd, targetCompany, taskFor, type StudyState } from "../store";
import { lower, type GuruFacts } from "./brain";

export type { GuruFacts };
export const lowerLabel = (skill: SkillId) => lower(SKILLS[skill].label);

/** The few facts Guruji works from, read from what the student has already saved. */
export function guruFacts(s: StudyState, passes: ReturnType<typeof usePasses>): GuruFacts {
  const company = targetCompany(s);
  const today = todayISO();
  const share = (id: SkillId) => {
    const x = s.scores[id];
    if (x?.total) return x.right / x.total;
    const r = s.ratings?.[id];
    return r === undefined ? 0.3 : (r - 1) / 4;
  };
  const inRounds = company ? [...new Set(company.rounds.flatMap((r) => r.skills))] : [];
  const weakest =
    [...inRounds].sort(
      (a, b) =>
        (company!.weight[b] ?? 1) * (1 - share(b)) - (company!.weight[a] ?? 1) * (1 - share(a)),
    )[0] ?? null;

  let task: GuruFacts["today"] = null;
  if (company && s.setupDone) {
    const day = buildPlan(company, s.ratings ?? defaultRatings(), s.planStart, planEnd(s)).find(
      (d) => d.date === today,
    );
    const skill = day?.kind === "rest" ? null : (day?.skill ?? weakest);
    task = skill
      ? {
          text: `Today is ${SHORT_LABEL[skill].toLowerCase()}. ${day?.title ?? SKILLS[skill].task}`,
          ...taskLink(skill),
          done: s.planDone.includes(today),
        }
      : {
          text: "Today is a rest day on your plan. A light game is fine, or take the day off.",
          to: "/plan",
          label: "See your plan",
          done: s.planDone.includes(today),
        };
  }

  return {
    name: s.user?.name.trim().split(" ")[0] || null,
    signedIn: !!s.user,
    ready: s.setupDone,
    company: company && { id: company.id, name: company.name },
    daysLeft: s.drive ? daysBetween(today, s.drive) : null,
    readiness: company && s.ratings ? readiness(company, s.ratings) : null,
    weakest,
    today: task,
    streak: streak(s.days, today),
    missed: s.missed.length,
    infy: s.infy && { daysLeft: s.infy.daysLeft },
    pass: s.pass && { name: passName(s.pass), daysLeft: s.pass.daysLeft },
    prices: {
      drive: passes.drive.price,
      driveDays: passes.drive.days,
      season: passes.season.price,
      seasonDays: passes.season.days,
    },
  };
}

const taskLink = (skill: SkillId) => {
  const { to, action } = taskFor(skill, SHORT_LABEL[skill]);
  return { to, label: action };
};
