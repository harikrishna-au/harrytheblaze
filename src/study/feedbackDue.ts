import type { StudyState } from "./store";

type Facts = Pick<StudyState, "ready" | "syncFailed" | "user" | "setupDone" | "feedbackAt">;

/** Students told us we asked before they had seen enough of the site, so both of these come first. */
export const MINUTES_FIRST = 15;
export const SHARE_FIRST = 0.4;

/** Everyone owes the full form once, after enough time here and enough of the site (explored.ts). */
export const feedbackDue = (s: Facts, used: { seconds: number; share: number }) =>
  s.ready &&
  // Without their saved plan we cannot tell who has already sent it.
  !s.syncFailed &&
  !!s.user &&
  s.setupDone &&
  !s.feedbackAt &&
  used.seconds >= MINUTES_FIRST * 60 &&
  used.share >= SHARE_FIRST;

/** The student's own pages. Jobs, passes, payment, help and legal pages always stay open. */
const OWN =
  /^\/(today|guruji|practice|progress|mistakes|games|game|ai|ai-interview|coding-questions|plan|more|profile|forge)(\/|$)/;
export const waitsForFeedback = (pathname: string) => OWN.test(pathname);
