import { matchCompany, readTarget, rememberTarget } from "@/lib/targetCompany";

/**
 * Why this visitor came, worked out from the first page they opened. It saves asking them a question the
 * link already answered. It is only ever a hint: an answer the student gives themselves always wins.
 */
export type Goal = "placements" | "jobs" | "coding" | "interviews" | "resume" | "explore";

const GOAL_KEY = "htb_entry_goal_v1";
const ENTRY_KEY = "htb_entry_path";

const GOAL_BY_PATH: Array<[string, Goal]> = [
  ["/forge", "resume"],
  ["/coding-questions", "coding"],
  ["/everyday-india-coding", "coding"],
  ["/arena", "coding"],
  ["/ai-interview", "interviews"],
  ["/connect", "interviews"],
  ["/hiring", "jobs"],
  ["/radar", "jobs"],
  ["/placement", "placements"],
  ["/companies", "placements"],
  ["/start", "placements"],
  ["/plan", "placements"],
  ["/game", "placements"],
  ["/infosys", "placements"],
];

export const goalForPath = (path: string): Goal | undefined =>
  GOAL_BY_PATH.find(([prefix]) => path.startsWith(prefix))?.[1];

/** Runs once per tab session, before the first render. */
export function captureEntry() {
  try {
    if (sessionStorage.getItem(ENTRY_KEY)) return;
    const { pathname, search } = window.location;
    const params = new URLSearchParams(search);
    // A shared link that needs sign-in arrives as /login?return_to=<the real page>.
    const path = (pathname === "/login" && params.get("return_to")?.split("?")[0]) || pathname;
    sessionStorage.setItem(ENTRY_KEY, path);

    const goal = goalForPath(path);
    if (goal && !localStorage.getItem(GOAL_KEY)) localStorage.setItem(GOAL_KEY, goal);

    const named = params.get("company") ?? params.get("target") ?? params.get("utm_campaign");
    const company = matchCompany(named);
    if (company) rememberTarget(company.id);
  } catch {
    /* storage is blocked: the student is simply asked */
  }
}

export function entryGoal(): Goal | undefined {
  try {
    return (localStorage.getItem(GOAL_KEY) as Goal | null) ?? undefined;
  } catch {
    return undefined;
  }
}

/**
 * A company page or job was opened. That is a target only when it is what brought them here, or when they
 * have none yet; browsing a second company must not quietly change the first.
 */
export function suggestTarget(id: string) {
  let entry: string | null = null;
  try {
    entry = sessionStorage.getItem(ENTRY_KEY);
  } catch {
    /* treated as browsing */
  }
  if (!readTarget() || entry === window.location.pathname) rememberTarget(id);
}
