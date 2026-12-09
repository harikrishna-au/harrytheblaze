// What the drive-log form offers. Mirrors supabase/functions/_shared/agent-recovery.ts, which is the
// one that decides what is accepted. agent-recovery.test.ts fails if the two lists drift apart.

import type { CoachId } from "@/lib/guruji";

/** The three coaches. Guruji teaches, Buddy picks you up after a drive, Captain sets the course. */
export interface CoachInfo {
  name: string;
  role: string;
  line: string;
  /** The address of the coach's own page, under /coaches/. */
  slug: string;
  /** The one-line promise on the coach's page. */
  title: string;
  does: string[];
  doesNot: string[];
}

export const COACHES: Record<CoachId, CoachInfo> = {
  guruji: {
    name: "Guruji",
    role: "Teacher and skills coach",
    slug: "guruji",
    line: "Tells you what to practise today, in 20 minutes or less.",
    title: "What to practise today",
    does: [
      "Reads your plan: your company, your drive date and how ready you feel.",
      "Picks one to three things to practise today, in 20 minutes or less.",
      "Puts his note above your daily list on the study plan page.",
    ],
    doesNot: ["Know what a company will ask.", "Promise a result."],
  },
  buddy: {
    name: "Buddy",
    role: "Support, journal and progress",
    slug: "buddy",
    line: "Reads the drives you logged and shows the pattern to fix first.",
    title: "Bounce back after a drive",
    does: [
      "Lets you log a drive with fixed choices only: company, round, how it went and what got in your way.",
      "Shows the pattern across your own logs and one step to fix first.",
      "Lets you delete every log any time.",
    ],
    doesNot: [
      "Say why a company decided what it did. He only reports what you tick.",
      "Store anything you type. There is no typing.",
    ],
  },
  captain: {
    name: "Captain",
    role: "Guide to applying",
    slug: "captain",
    line: "Compares your ratings with each company and ranks where to aim first.",
    title: "Where to aim first",
    does: [
      "Compares your 1 to 5 ratings with what each company leans on.",
      "Ranks the three closest fits, with a short reason for each.",
      "Starts from the ratings in your plan if you made one.",
    ],
    doesNot: [
      "Predict who selects you. It is a fit estimate from your own ratings.",
      "Know about openings or salaries.",
    ],
  },
};

export const COACH_IDS: CoachId[] = ["guruji", "buddy", "captain"];

export const ROUNDS = {
  online_test: "Online test",
  coding: "Coding round",
  technical: "Technical interview",
  hr: "HR interview",
  group_discussion: "Group discussion",
  other: "Another round",
} as const;

export const OUTCOMES = {
  cleared: "Cleared it",
  not_cleared: "Did not clear",
  waiting: "Waiting to hear",
} as const;

export const BLOCKERS = {
  ran_out_of_time: "Ran out of time",
  accuracy: "Too many wrong answers",
  coding_stuck: "Got stuck on the coding problem",
  concepts_gap: "Gaps in core concepts (OOPs, DBMS, OS)",
  nerves: "Nerves or blanking out",
  communication: "Could not explain clearly",
  unfamiliar_format: "Did not know the format",
  project_explain: "Could not explain my project",
  tech_issue: "Technical or connection trouble",
} as const;

export const MAX_BLOCKERS = 4;
