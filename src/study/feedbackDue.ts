import { todayISO } from "@/lib/companies";
import type { StudyState } from "./store";

type Facts = Pick<
  StudyState,
  "ready" | "syncFailed" | "user" | "setupDone" | "feedbackAt" | "days" | "planStart"
>;

/** Everyone owes the full form once, as soon as they have something to say: a practice, or a day here. */
export const feedbackDue = (s: Facts, today = todayISO()) =>
  s.ready &&
  // Without their saved plan we cannot tell who has already sent it.
  !s.syncFailed &&
  !!s.user &&
  s.setupDone &&
  !s.feedbackAt &&
  (s.days.length > 0 || s.planStart < today);

/** The student's own pages. Jobs, passes, payment, help and legal pages always stay open. */
const OWN =
  /^\/(today|guruji|practice|progress|mistakes|games|game|ai|ai-interview|coding-questions|plan|more|profile|forge)(\/|$)/;
export const waitsForFeedback = (pathname: string) => OWN.test(pathname);
