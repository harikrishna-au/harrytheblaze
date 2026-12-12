// Practice activity: what the register and the streak are built from. Kept on this device so it works
// signed out too. Nothing here leaves the browser.
import { useCallback, useEffect, useState } from "react";
import {
  CODING_TOPICS,
  type Difficulty,
  type Problem,
  type TopicSection,
} from "@/pages/coding-questions/data";
import { addDays, streak as streakOf, todayISO } from "@/lib/companies";
import { CANDIDATE_LOADED, saveCandidatePart } from "./candidateSync";

const KEY = "htb_activity_v1";
const PLAN_KEY = "htb_plan_v1";
const EVENT = "htb-activity";

export type Activity = Record<string, number>;

const read = (): Activity => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return v && typeof v === "object" ? (v as Activity) : {};
  } catch {
    return {};
  }
};

const planDoneDates = (): string[] => {
  try {
    const p = JSON.parse(localStorage.getItem(PLAN_KEY) || "null");
    return Array.isArray(p?.done) ? p.done : [];
  } catch {
    return [];
  }
};

/** Days with practice: problems ticked off or plan days completed. */
export function activeDates(a: Activity): string[] {
  const set = new Set(Object.keys(a).filter((d) => a[d] > 0));
  planDoneDates().forEach((d) => set.add(d));
  return [...set];
}

export function longestStreak(dates: string[]): number {
  const sorted = [...new Set(dates)].sort();
  let best = 0;
  let run = 0;
  let prev = "";
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export function usePractice() {
  const [activity, setActivity] = useState<Activity>(read);

  useEffect(() => {
    const sync = () => setActivity(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    window.addEventListener(CANDIDATE_LOADED, sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener(CANDIDATE_LOADED, sync);
    };
  }, []);

  const change = useCallback((delta: 1 | -1) => {
    const a = read();
    const d = todayISO();
    const next = Math.max(0, (a[d] ?? 0) + delta);
    if (next === 0) delete a[d];
    else a[d] = next;
    saveCandidatePart("activity", a);
    setActivity(a);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const today = todayISO();
  const dates = activeDates(activity);
  return {
    activity,
    dates,
    today,
    streak: streakOf(dates, today),
    longest: longestStreak(dates),
    practisedToday: dates.includes(today),
    record: () => change(1),
    undo: () => change(-1),
  };
}

// ── Today's problem: same for everyone on a given date ───────────────────────

const WEEKDAY: Difficulty[] = ["Easy", "Medium", "Medium", "Easy", "Medium", "Hard", "Easy"]; // Sun to Sat

const dayNumber = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
};
const weekday = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

export interface Daily {
  problem: Problem;
  topic: TopicSection;
  target: Difficulty;
}

export function dailyProblem(iso: string, canSee: (id: string) => boolean): Daily | null {
  const all = CODING_TOPICS.flatMap((t) =>
    t.problems.filter((p) => canSee(p.id)).map((p) => ({ problem: p, topic: t })),
  );
  if (!all.length) return null;
  const target = WEEKDAY[weekday(iso)];
  const pool = all.filter((x) => x.problem.difficulty === target);
  const use = pool.length ? pool : all;
  const idx = (Math.imul(dayNumber(iso), 2654435761) >>> 0) % use.length;
  return { ...use[idx], target };
}

// ── Register grid: 12 weeks, Monday first, ending with the current week ──────

export interface RegCell {
  date: string;
  count: number;
  future: boolean;
  today: boolean;
}

export function registerCells(dates: string[], today: string, weeks = 12): RegCell[] {
  const set = new Set(dates);
  const [y, m, d] = today.split("-").map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // Monday = 0
  const last = addDays(today, 6 - dow);
  const first = addDays(last, -(weeks * 7 - 1));
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = addDays(first, i);
    return { date, count: set.has(date) ? 1 : 0, future: date > today, today: date === today };
  });
}

/** Where a problem link points, in plain words. */
export function sourceName(link?: string): string {
  if (!link) return "";
  if (link.includes("leetcode.com")) return "LeetCode";
  if (link.includes("geeksforgeeks.org")) return "GeeksforGeeks";
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
