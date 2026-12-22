import { COMMUNICATION_ROUND } from "@/lib/targetCompany";
import { labelFor } from "./nav";

/** The last practice screen opened on this device, for "Continue where you left off". */
const KEY = "htb_last_practice_v1";
const PRACTICE = [
  "/game/",
  "/coding-questions",
  "/everyday-india-coding",
  "/infosys-se",
  "/arena",
  "/ai-interview",
];
const PREMIUM = [...Object.values(COMMUNICATION_ROUND), "/ai-interview"];

export function noteLastPractice(pathname: string, isPremium: boolean) {
  if (!PRACTICE.some((p) => pathname.startsWith(p))) return;
  // A free student only saw the payment popup there, so there is nothing to continue.
  if (!isPremium && PREMIUM.includes(pathname)) return;
  const label = labelFor(pathname);
  if (!label) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ to: pathname, label }));
  } catch {
    /* nothing to continue next time */
  }
}

export function readLastPractice(): { to: string; label: string } | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    return v?.to && v?.label ? v : null;
  } catch {
    return null;
  }
}
