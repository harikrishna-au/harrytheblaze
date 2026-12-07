// What a coach knows about the student right now. Built from data the student already has on this device
// or account. Pure: no storage, no network, so it can be tested. See docs/coaches-design.md, section 4.
import type { JournalEntry } from "./journal";

export type SkillKey = "aptitude" | "reasoning" | "english" | "coding" | "cognitive" | "interview";
export const SKILL_ORDER: SkillKey[] = ["aptitude", "reasoning", "english", "coding", "cognitive", "interview"];

export interface Fit { company: string; name: string; fit: number; focus: SkillKey | null }

export interface SnapshotInput {
    today: string;
    /** Practice per day (problems ticked), keyed by YYYY-MM-DD. */
    activity: Record<string, number>;
    /** Plan days marked done. */
    planDone: string[];
    plan: { company: string; companyName: string; drive: string } | null;
    ratings: Partial<Record<SkillKey, number>> | null;
    answers?: { stage?: string; worry?: string; companies?: string[]; daily?: string };
    journal: JournalEntry[];
    /** Closest fits, best first, already worked out by code from the ratings. */
    fits: Fit[];
    apply: { done: number; total: number };
    signedIn: boolean;
    skillInfo: Record<SkillKey, { label: string; to: string }>;
}

export interface Snapshot {
    today: string;
    signedIn: boolean;
    streak: number;
    longest: number;
    practisedToday: boolean;
    /** Days since the last practice, or null if never. */
    daysSincePractice: number | null;
    activeDaysThisWeek: number;
    problemsThisWeek: number;
    problemsTotal: number;
    plan: null | { company: string; companyName: string; drive: string; daysLeft: number; daysDone: number };
    ratings: Record<SkillKey, number> | null;
    /** Lowest rated first, at most two. Empty if the student has not rated. */
    weakest: Array<{ skill: SkillKey; rating: number }>;
    answers: { stage?: string; worry?: string; companies: string[]; dailyMinutes: number | null };
    journal: { entries: number; checkedInToday: boolean; lastMood: number | null; avgMood7: number | null; daysSinceLast: number | null };
    fits: Fit[];
    apply: { done: number; total: number };
    skillInfo: SnapshotInput["skillInfo"];
}

const MS = 86_400_000;
const parse = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d); };
export const dayDiff = (a: string, b: string) => Math.round((parse(b) - parse(a)) / MS);
export const shiftDay = (iso: string, n: number) => new Date(parse(iso) + n * MS).toISOString().slice(0, 10);

export function buildSnapshot(i: SnapshotInput): Snapshot {
    const dates = [...new Set([...Object.keys(i.activity).filter((d) => i.activity[d] > 0), ...i.planDone])].sort();
    const set = new Set(dates);

    let cursor = set.has(i.today) ? i.today : shiftDay(i.today, -1);
    let streak = 0;
    while (set.has(cursor)) { streak++; cursor = shiftDay(cursor, -1); }

    let longest = 0;
    let run = 0;
    let prev = "";
    for (const d of dates) { run = prev && shiftDay(prev, 1) === d ? run + 1 : 1; longest = Math.max(longest, run); prev = d; }

    const week = Array.from({ length: 7 }, (_, k) => shiftDay(i.today, -k));
    const lastDate = dates.filter((d) => d <= i.today).pop() ?? null;

    const ratings = i.ratings
        ? (Object.fromEntries(SKILL_ORDER.map((s) => [s, Math.min(5, Math.max(1, Math.round(i.ratings?.[s] ?? 3)))])) as Record<SkillKey, number>)
        : null;
    const weakest = ratings
        ? SKILL_ORDER.map((skill) => ({ skill, rating: ratings[skill] })).sort((a, b) => a.rating - b.rating).slice(0, 2)
        : [];

    const j = [...i.journal].sort((a, b) => (a.at < b.at ? -1 : 1));
    const last = j[j.length - 1];
    const recent = j.filter((e) => dayDiff(e.date, i.today) >= 0 && dayDiff(e.date, i.today) < 7);
    const daily = Number(i.answers?.daily);

    return {
        today: i.today,
        signedIn: i.signedIn,
        streak,
        longest,
        practisedToday: set.has(i.today),
        daysSincePractice: lastDate ? dayDiff(lastDate, i.today) : null,
        activeDaysThisWeek: week.filter((d) => set.has(d)).length,
        problemsThisWeek: week.reduce((n, d) => n + (i.activity[d] ?? 0), 0),
        problemsTotal: Object.values(i.activity).reduce((n, v) => n + (v > 0 ? v : 0), 0),
        plan: i.plan ? { ...i.plan, daysLeft: dayDiff(i.today, i.plan.drive), daysDone: i.planDone.length } : null,
        ratings,
        weakest,
        answers: { stage: i.answers?.stage, worry: i.answers?.worry, companies: i.answers?.companies ?? [], dailyMinutes: Number.isFinite(daily) && daily > 0 ? daily : null },
        journal: {
            entries: j.length,
            checkedInToday: j.some((e) => e.date === i.today),
            lastMood: last ? last.mood : null,
            avgMood7: recent.length ? Math.round((recent.reduce((n, e) => n + e.mood, 0) / recent.length) * 10) / 10 : null,
            daysSinceLast: last ? Math.max(0, dayDiff(last.date, i.today)) : null,
        },
        fits: i.fits.slice(0, 3),
        apply: i.apply,
        skillInfo: i.skillInfo,
    };
}
