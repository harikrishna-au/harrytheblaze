// Which coach owns which page. Pure, so it can be tested without a browser. See docs/coaches-design.md.
import type { CoachId } from "./guruji";

const under = (p: string, to: string) =>
  p === to || p.startsWith(`${to}/`) || p.startsWith(`${to}?`);

/** Pages where nobody floats in the corner: mid-game, mid-arena, mid-interview. */
export const isQuietPath = (p: string): boolean =>
  p.startsWith("/game/") || p.startsWith("/arena/session/") || /^\/ai-interview\/[^/]+/.test(p);

/** A coach's own page: the coach is the page header there, so no corner coach. */
export const isCoachPage = (p: string): boolean =>
  p.startsWith("/coaches/") || p === "/plan"; // the plan embeds Guruji's card, so no second Guruji in the corner

// Longest prefix wins, the same rule as the sidebar highlight.
const RULES: Array<[prefix: string, who: CoachId]> = [
  // Guruji teaches: practice, tests, the daily plan.
  ["/coding-questions", "guruji"],
  ["/everyday-india-coding", "guruji"],
  ["/today", "guruji"],
  ["/games", "guruji"],
  ["/dashboard", "guruji"],
  ["/accenture", "guruji"],
  ["/infosys-se", "guruji"],
  ["/infosys-sp-dse", "guruji"],
  ["/hackwithinfy", "guruji"],
  ["/plan", "guruji"],
  ["/ai-interview", "guruji"],
  ["/coaches", "guruji"],
  // Captain leads you into applying.
  ["/companies", "captain"],
  ["/forge", "captain"],
  ["/radar", "captain"],
  ["/placement", "captain"],
  ["/connect", "captain"],
  ["/placed-guru", "captain"],
  ["/start", "captain"],
  // Buddy supports and tracks.
  ["/profile", "buddy"],
  ["/path", "buddy"],
];

/** The coach who should be in the corner on this page, or null when Bunty (or nobody) should be. */
export function territoryOf(pathname: string): CoachId | null {
  const p = pathname.split("?")[0].replace(/\/+$/, "") || "/";
  if (isQuietPath(p) || isCoachPage(p)) return null;
  let best: { who: CoachId; len: number } | null = null;
  for (const [prefix, who] of RULES) {
    if (under(p, prefix) && (!best || prefix.length > best.len)) best = { who, len: prefix.length };
  }
  return best?.who ?? null;
}

/** Bunty steps aside whenever a coach owns the page (or is the page). */
export const buntyStepsAside = (p: string): boolean =>
  territoryOf(p) !== null || isCoachPage(p) || p === "/coaches";

/**
 * On phones the corner character covers real content on busy screens (lists, forms, guides, assessments), so it
 * stays away there. On a wide screen it has room and keeps its normal territory.
 */
const PHONE_QUIET = [
  "/dashboard",
  "/games",
  "/game",
  "/coding-questions",
  "/everyday-india-coding",
  "/forge",
  "/radar",
  "/placement",
  "/infosys-se",
  "/infosys-sp-dse",
  "/hackwithinfy",
  "/path",
  "/ai-interview",
  "/arena",
  "/blog/write",
  "/welcome",
  "/companies",
];
export const isPhoneQuietPath = (pathname: string): boolean => {
  const p = pathname.split("?")[0].replace(/\/+$/, "") || "/";
  return isQuietPath(p) || PHONE_QUIET.some((prefix) => under(p, prefix));
};
