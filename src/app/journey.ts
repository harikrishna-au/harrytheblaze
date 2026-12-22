import { useCallback, useEffect, useMemo, useState } from "react";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { useCodingProgress } from "@/hooks/useCodingProgress";
import { daysBetween, getCompany, readiness, type Company, type Ratings } from "@/lib/companies";
import { CODING_TOPICS, FREE_IDS } from "@/pages/coding-questions/data";
import { usePractice } from "./practice";

/**
 * The journey, one route per group of learner (see RESEARCH/reports/IT career needs of nine personas.md).
 * Every step points at screens that already exist. A step is only marked done or "You are here" from data the
 * app really has: a saved plan, practice today, problems solved. Steps it cannot measure say so.
 */
export type StageState = "done" | "now" | "ahead";
/** What the app can measure for a step. "drive" shows the countdown but never completes. */
export type Measure = "plan" | "daily" | "solved" | "drive";

export interface Step {
  key: string;
  name: string;
  what: string;
  measure?: Measure;
  links: Array<{ to: string; label: string }>;
}

export type GroupId =
  | "second-year"
  | "third-year"
  | "final-year"
  | "non-cs"
  | "switcher"
  | "fresher-job-hunt"
  | "working-fresher"
  | "experienced"
  | "back-to-work";

export interface Group {
  id: GroupId;
  label: string;
  hint: string;
  /** Finishes "Your path to …". */
  goal: string;
  steps: Step[];
}

// Shared steps, worded once.
const daily = (
  what = "Solve today's problem and mark it done. One problem a day keeps the habit.",
): Step => ({
  key: "daily",
  name: "Daily practice",
  what,
  measure: "daily",
  links: [{ to: "/today", label: "Open today's problem" }],
});
const easyFirst = (name = "Start coding with easy problems"): Step => ({
  key: "easy",
  name,
  what: "Begin with the easy problems in each topic, then move up. Each topic meter fills as you tick problems.",
  measure: "solved",
  links: [
    { to: "/coding-questions?d=Easy", label: "Easy problems" },
    { to: "/coding-questions", label: "All topics" },
  ],
});
const byTopic: Step = {
  key: "topics",
  name: "Practice by topic",
  what: "Work through the problem list topic by topic until each meter is full.",
  measure: "solved",
  links: [
    { to: "/coding-questions?s=todo", label: "Next problems" },
    { to: "/coding-questions", label: "All topics" },
  ],
};
const rounds: Step = {
  key: "rounds",
  name: "Sit the rounds",
  what: "Play the cognitive games and communication rounds on the clock, then take a full mock.",
  links: [
    { to: "/dashboard", label: "Games and rounds" },
    { to: "/infosys-se/mock", label: "Infosys SE mock" },
  ],
};
const speak: Step = {
  key: "speak",
  name: "Practise speaking",
  what: "Short communication rounds: read aloud, listen and answer. Fluency under a timer comes from reps.",
  links: [{ to: "/game/communication-patterns", label: "Communication tests" }],
};
const resume = (what: string): Step => ({
  key: "resume",
  name: "Get your resume ready",
  what,
  links: [{ to: "/forge", label: "Resume builder" }],
});
const openings = (what: string): Step => ({
  key: "openings",
  name: "Find openings that fit",
  what,
  links: [{ to: "/radar", label: "Job match" }],
});
const interview = (name: string, what: string): Step => ({
  key: "interview",
  name,
  what,
  links: [
    { to: "/ai-interview", label: "AI interview" },
    { to: "/connect", label: "Talk to a senior" },
  ],
});
const plan = (name: string, what: string): Step => ({
  key: "plan",
  name,
  what,
  measure: "plan",
  links: [{ to: "/plan", label: "Set it up" }],
});

export const GROUPS: Group[] = [
  {
    id: "second-year",
    label: "2nd-year student",
    hint: "Pick a direction and build the basics",
    goal: "a strong start",
    steps: [
      daily(
        "One problem a day, even in exam weeks. Small and steady beats a crash course in final year.",
      ),
      easyFirst("Learn the basics, one topic at a time"),
      {
        key: "explore",
        name: "See what companies look for",
        what: "Read how the big IT drives work, so you know what the next two years are building towards.",
        links: [{ to: "/companies", label: "Companies" }],
      },
      {
        key: "aptitude",
        name: "Try aptitude and puzzles",
        what: "Play the cognitive games early. They reward practice more than talent.",
        links: [{ to: "/dashboard", label: "Games" }],
      },
      speak,
    ],
  },
  {
    id: "third-year",
    label: "3rd-year student",
    hint: "Internships, serious coding, a real resume",
    goal: "an internship and a ready resume",
    steps: [
      daily(),
      byTopic,
      resume("Put your projects and skills on one clean page before internship season."),
      rounds,
      interview(
        "Practise interviews",
        "Answer common internship and HR questions out loud, then ask a senior what their drive was like.",
      ),
      plan(
        "Set your first target",
        "Choose a company and a date to aim for. You get a readiness estimate and a day-by-day plan.",
      ),
    ],
  },
  {
    id: "final-year",
    label: "Final-year student",
    hint: "Campus and off-campus drives",
    goal: "placement",
    steps: [
      plan(
        "Enter",
        "Rate six skills honestly, then choose your company and drive date. This is your starting assessment.",
      ),
      daily(),
      byTopic,
      rounds,
      interview(
        "Defend your answers",
        "Practise interview answers out loud with the AI, then talk to someone who was placed recently.",
      ),
      {
        key: "drive",
        name: "Walk out placed",
        what: "Follow your day-by-day plan to the drive date and read your company's page.",
        measure: "drive",
        links: [
          { to: "/plan", label: "Day-by-day plan" },
          { to: "/companies", label: "Companies" },
        ],
      },
    ],
  },
  {
    id: "non-cs",
    label: "Non-CS student moving to IT",
    hint: "ECE, EEE, Mech, Civil and other branches",
    goal: "an IT offer from any branch",
    steps: [
      {
        key: "eligibility",
        name: "Check which drives take your branch",
        what: "Most mass recruiters hire from all branches. Read each company's rounds and rules before you plan.",
        links: [{ to: "/companies", label: "Companies" }],
      },
      daily("One problem a day alongside your core subjects. Consistency matters more than hours."),
      easyFirst(),
      rounds,
      interview(
        'Answer "Why IT?" with confidence',
        "Interviewers ask non-CS students why they chose IT. Practise a clear, honest answer out loud.",
      ),
      plan(
        "Set your drive date",
        "Choose a company and date to get a day-by-day plan that fits your semester.",
      ),
    ],
  },
  {
    id: "switcher",
    label: "Graduate switching into IT",
    hint: "From a non-IT job or branch",
    goal: "your first IT role",
    steps: [
      plan(
        "Set your target and date",
        "Pick the company and the date you are aiming for. Be honest in the ratings: that is what shapes the plan.",
      ),
      daily(
        "A few minutes every day around your current job. The register shows the habit building.",
      ),
      easyFirst(),
      resume(
        "Rewrite your resume for IT: lead with skills and projects, and show your earlier work as a strength.",
      ),
      interview(
        "Explain your switch",
        "Practise telling your story: why IT, what you have learned, and what your earlier work taught you.",
      ),
      openings(
        "Look for entry roles that take career switchers, and avoid anything that asks you to pay for a job.",
      ),
    ],
  },
  {
    id: "fresher-job-hunt",
    label: "Graduate looking for a first job",
    hint: "Finished college, no IT job yet",
    goal: "your first job",
    steps: [
      plan(
        "Set a target company and date",
        "A target turns a long job hunt into a plan you can follow day by day.",
      ),
      daily("Keep a daily routine after college ends. The register shows you are still moving."),
      byTopic,
      resume("Tailor one strong resume, so you get more callbacks for the roles you apply to."),
      openings(
        "Apply where you fit. Never pay for a job, and check any offer before you accept it.",
      ),
      interview(
        "Practise interviews and your gap",
        "Answer common questions out loud, including what you did since graduating.",
      ),
    ],
  },
  {
    id: "working-fresher",
    label: "Working in IT, 0–2 years",
    hint: "Switch for a better role or pay",
    goal: "your next role",
    steps: [
      daily(
        "One problem a day, on the commute or after work. Keeps your coding sharp while you work.",
      ),
      byTopic,
      interview(
        "Practise interviews for a switch",
        "Learn to explain your current project well, then practise technical and HR answers out loud.",
      ),
      resume(
        "Show real project impact, not just tools, so product companies and GCCs call you back.",
      ),
      openings("Find roles that match your skills and the move you want to make."),
      {
        key: "senior",
        name: "Talk to someone who switched",
        what: "Book a short call with someone who made the same move recently.",
        links: [{ to: "/connect", label: "Talk to a senior" }],
      },
    ],
  },
  {
    id: "experienced",
    label: "Experienced IT professional",
    hint: "Grow, switch or stay relevant",
    goal: "your next role",
    steps: [
      byTopic,
      interview(
        "Sharpen your interviews",
        "Practise technical and behavioural answers out loud before a switch.",
      ),
      resume(
        "Keep your resume current, with outcomes and scale, so you can move when the right role appears.",
      ),
      openings("See which openings match your experience."),
      {
        key: "mentor",
        name: "Give back as a mentor",
        what: "Help juniors on 1:1 calls. It builds your network and your credibility.",
        links: [{ to: "/connect", label: "Connect" }],
      },
    ],
  },
  {
    id: "back-to-work",
    label: "Experienced, between jobs",
    hint: "After a layoff, bench or career break",
    goal: "back to work",
    steps: [
      plan(
        "Set a back-to-work date",
        "A fixed date turns the search into a plan with one clear task each day.",
      ),
      daily("A short daily routine keeps your skills warm and your confidence up."),
      byTopic,
      interview(
        "Explain your break with confidence",
        "Practise a calm, honest answer about your break or layoff, then the technical questions.",
      ),
      resume("Update your resume with recent skills and outcomes. Keep the gap short and honest."),
      openings("Look at full-time and contract roles that fit. Never pay anyone for a job."),
    ],
  },
];

const GROUP_KEY = "htb_group_v1";
const GROUP_EVENT = "htb-group";
const DEFAULT_GROUP: GroupId = "final-year";

const readGroup = (): GroupId | null => {
  try {
    const v = localStorage.getItem(GROUP_KEY);
    return GROUPS.some((g) => g.id === v) ? (v as GroupId) : null;
  } catch {
    return null;
  }
};

/** The learner's chosen group, kept on this device. Null until they pick one. */
export function useGroup() {
  const [group, setGroupState] = useState<GroupId | null>(readGroup);
  useEffect(() => {
    const sync = () => setGroupState(readGroup());
    window.addEventListener(GROUP_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(GROUP_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const setGroup = useCallback((id: GroupId) => {
    try {
      localStorage.setItem(GROUP_KEY, id);
    } catch {
      /* this visit only */
    }
    setGroupState(id);
    window.dispatchEvent(new Event(GROUP_EVENT));
  }, []);
  return { group, setGroup };
}

export interface SavedPlan {
  company: string;
  drive: string;
  provisional?: boolean;
  start: string;
  ratings: Ratings;
  done: string[];
}

export const loadPlan = (): SavedPlan | null => {
  try {
    const p = JSON.parse(localStorage.getItem("htb_plan_v1") || "null");
    return p && getCompany(p.company) && p.drive && p.start ? (p as SavedPlan) : null;
  } catch {
    return null;
  }
};

export interface Journey {
  group: Group;
  chosen: boolean;
  steps: Step[];
  states: StageState[];
  index: number; // 0-based position of the current step
  plan: SavedPlan | null;
  company: Company | null;
  readiness: number | null;
  daysLeft: number | null;
  solved: number;
  open: number;
  streak: number;
  practisedToday: boolean;
}

export function useJourney(): Journey {
  const { isPremium } = usePremiumStatus();
  const { done } = useCodingProgress();
  const { today, streak, practisedToday } = usePractice();
  const { group: chosenId } = useGroup();
  const plan = useMemo(loadPlan, []);

  return useMemo(() => {
    const canSee = (id: string) => isPremium || FREE_IDS.has(id);
    const visible = CODING_TOPICS.flatMap((t) => t.problems).filter((p) => canSee(p.id));
    const solved = visible.filter((p) => done.has(p.id)).length;
    const open = visible.length;
    const company = plan ? (getCompany(plan.company) ?? null) : null;
    const daysLeft = plan && !plan.provisional ? daysBetween(today, plan.drive) : null;
    const group = GROUPS.find((g) => g.id === (chosenId ?? DEFAULT_GROUP))!;
    const steps = group.steps;

    const isDone = (s: Step) =>
      s.measure === "plan"
        ? !!plan
        : s.measure === "daily"
          ? practisedToday
          : s.measure === "solved"
            ? open > 0 && solved >= open
            : false;

    // "You are here": the first measurable step not yet done; once those are done, the first step the app cannot measure.
    let index = steps.findIndex((s) => s.measure && s.measure !== "drive" && !isDone(s));
    if (index < 0) index = steps.findIndex((s) => !s.measure);
    if (index < 0) index = steps.length - 1;
    const states: StageState[] = steps.map((s, i) =>
      i === index ? "now" : isDone(s) ? "done" : "ahead",
    );

    return {
      group,
      chosen: chosenId !== null,
      steps,
      states,
      index,
      plan,
      company,
      readiness: company && plan ? readiness(company, plan.ratings) : null,
      daysLeft,
      solved,
      open,
      streak,
      practisedToday,
    };
  }, [isPremium, done, today, streak, practisedToday, plan, chosenId]);
}
