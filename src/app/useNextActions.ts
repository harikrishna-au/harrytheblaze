import { useEffect, useMemo, useState } from "react";
import { useActivityResults } from "@/hooks/useActivityResults";
import { useCodingProgress } from "@/hooks/useCodingProgress";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { getCompany, type Company } from "@/lib/companies";
import { entryGoal } from "@/lib/intent";
import { nextActions } from "@/lib/nextAction";
import { TARGET_CHANGED, readTarget } from "@/lib/targetCompany";
import { FREE_IDS } from "@/pages/coding-questions/data";
import type { SavedPlan } from "@/pages/plan/diagnostic";
import { CANDIDATE_LOADED } from "./candidateSync";
import { useOnboarding } from "./onboarding";
import { dailyProblem, usePractice } from "./practice";

const loadPlan = (): SavedPlan | null => {
  try {
    const p = JSON.parse(localStorage.getItem("htb_plan_v1") || "null");
    return p && getCompany(p.company) && p.drive && p.start ? (p as SavedPlan) : null;
  } catch {
    return null;
  }
};

/** The student's goal, company and plan, and what to do next. Pass a company to ask about that one instead. */
export function useNextActions(forCompany?: Company) {
  const { isPremium, loading } = usePremiumStatus();
  const { done } = useCodingProgress();
  const { today } = usePractice();
  const results = useActivityResults();
  const { answers } = useOnboarding();
  const [saved, setSaved] = useState(() => ({ plan: loadPlan(), chosen: readTarget() }));

  useEffect(() => {
    const sync = () => setSaved({ plan: loadPlan(), chosen: readTarget() });
    window.addEventListener(CANDIDATE_LOADED, sync);
    window.addEventListener(TARGET_CHANGED, sync);
    return () => {
      window.removeEventListener(CANDIDATE_LOADED, sync);
      window.removeEventListener(TARGET_CHANGED, sync);
    };
  }, []);

  const target =
    forCompany ??
    saved.chosen ??
    getCompany(saved.plan?.company) ??
    getCompany(answers?.companies?.[0]) ??
    null;
  // A plan for another company says nothing about this one.
  const plan = saved.plan && saved.plan.company === target?.id ? saved.plan : null;
  const goal = answers?.goal ?? entryGoal();

  const daily = useMemo(
    () => dailyProblem(today, (id) => isPremium || FREE_IDS.has(id)),
    [today, isPremium],
  );
  const dailyTitle = daily && !done.has(daily.problem.id) ? daily.problem.title : null;

  const actions = useMemo(
    () => nextActions({ goal, target, plan, today, isPremium, results, dailyTitle }),
    [goal, target, plan, today, isPremium, results, dailyTitle],
  );
  return { actions, target, plan, goal, daily, results, today, isPremium, loading };
}
