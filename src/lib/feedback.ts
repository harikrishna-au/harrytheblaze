import { supabase } from "@/integrations/supabase/client";

/** Why someone did not buy. The admin page counts these ids (`premium_popup_reason`), so keep them. */
export const REASONS = [
  ["try_first", "I want to try it first"],
  ["price", "It costs too much"],
  ["unclear", "I'm not sure what I get"],
  ["one_feature", "I only need one thing"],
  ["not_now", "My test is not soon"],
  ["trust", "I'm not sure about paying here"],
  ["broken", "Something isn't working"],
] as const;

/** What students can ask for. We read these back when deciding what to build. */
export const FEATURE_OPTIONS = [
  "More company-specific practice",
  "Aptitude: quant and verbal",
  "Coding / technical round practice",
  "Full-length mock tests with scores",
  "Better AI mock interview",
  "HR interview question bank",
  "Resume review",
  "More 1:1 mentors",
  "Study notes and material",
] as const;

/** Pages a student can say were confusing. */
export const PAGE_OPTIONS = [
  "Home",
  "Practice sets",
  "Coding questions",
  "Mock test",
  "Cognitive games",
  "AI interview",
  "Jobs",
  "Passes and payment",
] as const;

export interface Feedback {
  user: { id: string; name: string } | null;
  company?: string | null;
  message?: string;
  /** "Yes", "Partly" or "Not really". */
  useful?: string;
  worked?: string;
  improve?: string;
  /** Pages they found confusing. */
  confusing?: string[];
  features?: string[];
  /** Set only when they asked to hear back. */
  notifyEmail?: string;
  /** They agreed to be quoted by first name. */
  mayQuote?: boolean;
  college?: string;
  year?: string;
  mobile?: string;
}

/** Saves to the `feedback` table in the shape /admin reads (see feedback-parse.ts). Throws when it fails. */
export async function sendFeedback(f: Feedback): Promise<void> {
  const text = [
    f.useful ? `Useful? ${f.useful}.` : "",
    f.worked?.trim() ? `Worked: ${f.worked.trim()}` : "",
    f.improve?.trim() ? `Should be better: ${f.improve.trim()}` : "",
    f.confusing?.length ? `Confusing pages: ${f.confusing.join(", ")}.` : "",
    f.message?.trim(),
    f.mayQuote ? "(May be quoted by first name.)" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const record = [
    f.features?.length ? `Features wanted: ${f.features.join("; ")}` : "",
    // One line: the admin page reads the record line by line.
    text ? `Feedback: ${text.replace(/\s*\n+\s*/g, " ")}` : "",
    f.notifyEmail ? `Notify me when it ships: ${f.notifyEmail}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the table's newer columns are not in the generated types
  const { error } = await (supabase as any).from("feedback").insert({
    user_id: f.user?.id ?? null,
    name: f.user?.name || "Anonymous",
    college: f.college?.trim() || "N/A", // the column does not allow null
    mobile_number: f.mobile?.trim() || null,
    graduating_year: f.year?.trim() || null,
    placement_type: f.features?.length ? "Feature Request" : "Platform Feedback",
    target_company: f.company ?? null,
    technical_round_exp: record,
  });
  if (error) throw error;
}

/* ── Pacing ──
   Every ask and offer waits its turn, so nobody is asked twice about the same thing in a short time. */
const KEY = (id: string) => `st_rest_${id}`;
const DAY = 86_400_000;
export function resting(id: string): boolean {
  try {
    return Number(localStorage.getItem(KEY(id)) ?? 0) > Date.now();
  } catch {
    return true; // we could not remember a "no", so do not ask
  }
}
export function rest(id: string, days: number) {
  try {
    localStorage.setItem(KEY(id), String(Date.now() + days * DAY));
  } catch {
    /* resting() already says yes */
  }
}
