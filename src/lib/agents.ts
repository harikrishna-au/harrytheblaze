// Client for the coaching agents. The server decides what is allowed and what it costs; this file
// only sends small, fixed-shape facts and shows whatever comes back.

const FN = (name: string) => `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${name}`;
const ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export type TokenFn = () => Promise<string | null>;

export interface CoachTask { skill: string | null; minutes: number; text: string }
export interface Coach { headline: string; why: string; tasks: CoachTask[]; tip: string }
export interface CoachResult {
  coach: Coach;
  /** "ai" = fresh model answer, "cache" = shared answer for the same situation, "rules" = no model used. */
  source: "ai" | "cache" | "rules";
  reason?: "user_cap" | "global_cap" | "error";
}

export interface PrepareFacts {
  company: string;
  daysLeft: number;
  readiness: number;
  gaps: string[];
  streak: number;
  doneToday: boolean;
  missedDays: number;
}

const headers = (token: string | null) => ({
  "Content-Type": "application/json",
  apikey: ANON ?? "",
  Authorization: `Bearer ${token ?? ANON ?? ""}`,
});

/** Returns null when the student is signed out, offline or the call fails. The page then just shows the plan. */
export async function fetchPrepareCoach(facts: PrepareFacts, getToken: TokenFn): Promise<CoachResult | null> {
  try {
    const token = await getToken();
    if (!token) return null;
    const res = await fetch(FN("agent-prepare"), { method: "POST", headers: headers(token), body: JSON.stringify(facts) });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.coach ? (data as CoachResult) : null;
  } catch {
    return null;
  }
}

export interface StudentEvent {
  kind: "plan_day_done" | "game_done" | "practice_done" | "mock_done" | "drive_attended" | "drive_result";
  company?: string;
  topic?: string;
  score?: number;
  max_score?: number;
  meta?: Record<string, unknown>;
}

/** Fire and forget. Losing an event is fine; slowing down or breaking the page is not. */
export function trackStudentEvent(event: StudentEvent, getToken: TokenFn): void {
  void (async () => {
    try {
      const token = await getToken();
      if (!token) return;
      await fetch(FN("student-events"), { method: "POST", headers: headers(token), body: JSON.stringify({ events: [event] }) });
    } catch { /* ignore */ }
  })();
}
