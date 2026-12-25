import { CANDIDATE_LOADED } from "@/app/candidateSync";
import { useEffect, useMemo, useState } from "react";
import { useUser } from "@clerk/clerk-react";
import { useLocation } from "react-router-dom";
import {
  COMPANIES,
  SKILLS,
  SKILL_IDS,
  gaps,
  practiceFor,
  readiness,
  todayISO,
} from "@/lib/companies";
import { buildSnapshot, type Fit, type Snapshot } from "@/lib/coachSnapshot";
import { JOURNAL_EVENT, loadJournal } from "@/lib/journal";
import { APPLY_EVENT, APPLY_ITEMS, loadApply } from "@/lib/applyChecklist";
import { useOnboarding } from "@/app/onboarding";
import { readTarget } from "@/lib/targetCompany";

const readJson = (key: string): Record<string, unknown> | null => {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

const skillInfoFor = (company?: string) =>
  Object.fromEntries(
    SKILL_IDS.map((s) => [s, { label: SKILLS[s].label, to: practiceFor(s, company).to }]),
  ) as Snapshot["skillInfo"];

/**
 * Everything a coach knows about the student right now, rebuilt when the page changes or the student
 * does something that matters (practises, writes in the journal, ticks the checklist, edits the plan).
 */
export function useCoachSnapshot(): Snapshot {
  const { pathname } = useLocation();
  const { user, isSignedIn } = useUser();
  const { answers } = useOnboarding();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    const events = ["htb-activity", CANDIDATE_LOADED, JOURNAL_EVENT, APPLY_EVENT, "storage"];
    events.forEach((e) => window.addEventListener(e, bump));
    return () => events.forEach((e) => window.removeEventListener(e, bump));
  }, []);

  return useMemo(() => {
    const plan = readJson("htb_plan_v1");
    const own = readJson("htb_ratings_v1");
    const ratings = (own ??
      (plan?.ratings as Record<string, number> | undefined) ??
      null) as Record<string, number> | null;
    const company = COMPANIES.find((c) => c.id === plan?.company);
    const drive =
      !plan?.provisional &&
      typeof plan?.drive === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(plan.drive)
        ? plan.drive
        : null;

    let fits: Fit[] = [];
    if (ratings) {
      const full = Object.fromEntries(SKILL_IDS.map((s) => [s, ratings[s] ?? 3])) as Record<
        (typeof SKILL_IDS)[number],
        number
      >;
      fits = COMPANIES.map((c) => ({
        company: c.id,
        name: c.name,
        fit: readiness(c, full),
        focus: gaps(c, full)[0]?.skill ?? null,
      })).sort((a, b) => b.fit - a.fit || a.name.localeCompare(b.name));
    }

    return buildSnapshot({
      today: todayISO(),
      activity: (readJson("htb_activity_v1") ?? {}) as Record<string, number>,
      planDone: Array.isArray(plan?.done) ? (plan.done as string[]) : [],
      plan: company && drive ? { company: company.id, companyName: company.name, drive } : null,
      ratings,
      answers: answers
        ? {
            stage: answers.stage,
            worry: answers.worry,
            companies: answers.companies,
            daily: answers.daily,
          }
        : undefined,
      journal: loadJournal(user?.id),
      fits,
      apply: { done: loadApply().length, total: APPLY_ITEMS.length },
      signedIn: !!isSignedIn,
      skillInfo: skillInfoFor(readTarget()?.id),
    });
    // pathname: a fresh look at the data every time the student moves to another page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, pathname, isSignedIn, user?.id, answers]);
}
