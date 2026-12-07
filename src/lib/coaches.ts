// What the drive-log form offers. Mirrors supabase/functions/_shared/agent-recovery.ts, which is the
// one that decides what is accepted. agent-recovery.test.ts fails if the two lists drift apart.

import type { CoachId } from "@/lib/guruji";

/** The three coaches. Guruji teaches, Buddy picks you up after a drive, Captain sets the course. */
export const COACHES: Record<CoachId, { name: string; role: string; line: string }> = {
  guruji: { name: "Guruji", role: "Daily plan coach", line: "Tells you what to practise today, in 20 minutes or less." },
  buddy: { name: "Buddy", role: "Bounce-back coach", line: "Reads the drives you logged and shows the pattern to fix first." },
  captain: { name: "Captain", role: "Where to aim", line: "Compares your ratings with each company and ranks where to aim first." },
};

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
