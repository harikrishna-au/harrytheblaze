// Client for the coaching agents. The server decides what is allowed and what it costs; this file
// only sends small, fixed-shape facts and shows whatever comes back.

const FN = (name: string) => `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${name}`;
const ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export type TokenFn = () => Promise<string | null>;

export interface CoachTask {
  skill: string | null;
  minutes: number;
  text: string;
}
export interface Coach {
  headline: string;
  why: string;
  tasks: CoachTask[];
  tip: string;
}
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
export async function fetchPrepareCoach(
  facts: PrepareFacts,
  getToken: TokenFn,
): Promise<CoachResult | null> {
  try {
    const token = await getToken();
    if (!token) return null;
    const res = await fetch(FN("agent-prepare"), {
      method: "POST",
      headers: headers(token),
      body: JSON.stringify(facts),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.coach ? (data as CoachResult) : null;
  } catch {
    return null;
  }
}

/** One question for Guruji that the site's own answers did not cover. */
export interface GuruQuestion {
  question: string;
  company: string | null;
  daysLeft: number | null;
  weakest: string | null;
  hasPass: boolean;
}
/** `go` holds page ids Guruji may link to. Null when the AI is off, over budget or has no answer. */
export async function fetchGuru(
  q: GuruQuestion,
  getToken: TokenFn,
): Promise<{ answer: string; go: string[] } | null> {
  try {
    const token = await getToken();
    if (!token) return null;
    const res = await fetch(FN("agent-guru"), {
      method: "POST",
      headers: headers(token),
      body: JSON.stringify(q),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.answer === "string" && data.answer
      ? { answer: data.answer, go: Array.isArray(data.go) ? data.go : [] }
      : null;
  } catch {
    return null;
  }
}

export interface StudentEvent {
  kind:
    | "plan_day_done"
    | "game_done"
    | "practice_done"
    | "mock_done"
    | "drive_attended"
    | "drive_result";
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
      await fetch(FN("student-events"), {
        method: "POST",
        headers: headers(token),
        body: JSON.stringify({ events: [event] }),
      });
    } catch {
      /* ignore */
    }
  })();
}

// ─── Recovery coach: drive logs ──────────────────────────────────────────────

export interface DriveLogInput {
  company: string;
  round: string;
  outcome: string;
  blockers: string[];
}
export interface SavedDrive extends DriveLogInput {
  id: string;
  created_at: string;
}

const post = async <T>(
  fn: string,
  body: unknown,
  getToken: TokenFn,
): Promise<{ ok: boolean; data: T & { error?: string } } | null> => {
  try {
    const token = await getToken();
    if (!token) return null;
    const res = await fetch(FN(fn), {
      method: "POST",
      headers: headers(token),
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  } catch {
    return null;
  }
};

/** Saves one drive log. Returns an error message to show, or null on success. */
export async function saveDrive(d: DriveLogInput, getToken: TokenFn): Promise<string | null> {
  const r = await post<{ saved?: number }>(
    "student-events",
    {
      events: [
        {
          kind: "drive_result",
          company: d.company,
          meta: { round: d.round, outcome: d.outcome, blockers: d.blockers },
        },
      ],
    },
    getToken,
  );
  if (!r) return "Could not reach the server. Check your connection and try again.";
  return r.ok ? null : (r.data.error ?? "Could not save this drive.");
}

export async function listDrives(getToken: TokenFn): Promise<SavedDrive[] | null> {
  const r = await post<{ drives?: SavedDrive[] }>(
    "student-events",
    { action: "list_drives" },
    getToken,
  );
  return r?.ok ? (r.data.drives ?? []) : null;
}

export async function deleteDrives(getToken: TokenFn): Promise<boolean> {
  const r = await post<{ deleted?: boolean }>(
    "student-events",
    { action: "delete_drives" },
    getToken,
  );
  return !!r?.ok;
}

export async function fetchRecoveryCoach(getToken: TokenFn): Promise<CoachResult | null> {
  const r = await post<CoachResult>("agent-recovery", {}, getToken);
  return r?.ok && r.data.coach ? r.data : null;
}

// ─── Opportunity coach ───────────────────────────────────────────────────────

export interface OpportunityPick {
  company: string;
  name: string;
  fit: number;
  focus: string | null;
  tier: "best" | "close" | "stretch";
  line: string;
}
export interface OpportunityResult {
  headline: string;
  why: string;
  tip: string;
  picks: OpportunityPick[];
  source: "ai" | "cache" | "rules";
  reason?: "user_cap" | "global_cap" | "error";
}

export async function fetchOpportunity(
  ratings: Record<string, number>,
  getToken: TokenFn,
): Promise<OpportunityResult | null> {
  const r = await post<OpportunityResult>("agent-opportunity", { ratings }, getToken);
  return r?.ok && r.data.picks ? r.data : null;
}
