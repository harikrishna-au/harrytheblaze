import { useMemo } from "react";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { useCodingProgress } from "@/hooks/useCodingProgress";
import { daysBetween, getCompany, readiness, type Company, type Ratings } from "@/lib/companies";
import { CODING_TOPICS, FREE_IDS } from "@/pages/coding-questions/data";
import { usePractice } from "./practice";

/**
 * The student journey as the six stages of a Gurukul education (see docs/ui-guidelines.md, "Student journey").
 * Every stage maps to screens that already exist; the status lines use only data the app really has.
 */
export type StageId = "pravesh" | "sadhana" | "abhyas" | "pariksha" | "shastrartha" | "samavartan";
export type StageState = "done" | "now" | "ahead";

export interface SavedPlan { company: string; drive: string; start: string; ratings: Ratings; done: string[] }

export const loadPlan = (): SavedPlan | null => {
  try {
    const p = JSON.parse(localStorage.getItem("htb_plan_v1") || "null");
    return p && getCompany(p.company) && p.drive && p.start ? (p as SavedPlan) : null;
  } catch {
    return null;
  }
};

export const STAGES: Array<{ id: StageId; name: string; dev: string; latin: string; what: string }> = [
  { id: "pravesh", name: "Enter", dev: "प्रवेश", latin: "Pravesh", what: "Rate six skills honestly, then choose your company and drive date. This is your starting assessment." },
  { id: "sadhana", name: "Daily practice", dev: "साधना", latin: "Sadhana", what: "Solve today's problem and mark it done. One problem a day keeps the fire lit." },
  { id: "abhyas", name: "Practice by topic", dev: "अभ्यास", latin: "Abhyas", what: "Work through the problem list topic by topic until each meter is full." },
  { id: "pariksha", name: "Sit the rounds", dev: "परीक्षा", latin: "Pariksha", what: "Play the cognitive games and communication rounds on the clock, then take a full mock." },
  { id: "shastrartha", name: "Defend your answers", dev: "शास्त्रार्थ", latin: "Shastrartha", what: "Debate was the Gurukul's final exam. Yours is the interview: practise with the AI, then talk to a placed senior." },
  { id: "samavartan", name: "Walk out placed", dev: "समावर्तन", latin: "Samavartan", what: "Follow your day-by-day plan to the drive date and read your company's page." },
];

export interface Journey {
  states: Record<StageId, StageState>;
  current: StageId;
  index: number; // 0-based position of the current stage
  plan: SavedPlan | null;
  company: Company | null;
  readiness: number | null;
  daysLeft: number | null;
  solved: number;
  open: number;
  streak: number;
  practisedToday: boolean;
}

export function useJourney(): Journey {
  const { isPremium } = usePremiumStatus();
  const { done } = useCodingProgress();
  const { today, streak, practisedToday } = usePractice();
  const plan = useMemo(loadPlan, []);

  return useMemo(() => {
    const canSee = (id: string) => isPremium || FREE_IDS.has(id);
    const visible = CODING_TOPICS.flatMap((t) => t.problems).filter((p) => canSee(p.id));
    const solved = visible.filter((p) => done.has(p.id)).length;
    const open = visible.length;
    const company = plan ? getCompany(plan.company) ?? null : null;
    const daysLeft = plan ? daysBetween(today, plan.drive) : null;

    // "You are here": the first stage with something left to do today.
    const current: StageId = !plan ? "pravesh" : !practisedToday ? "sadhana" : solved < open ? "abhyas" : "pariksha";
    const order = STAGES.map((s) => s.id);
    const index = order.indexOf(current);
    const states = Object.fromEntries(
      order.map((id, i) => {
        if (id === current) return [id, "now"];
        if (id === "pravesh" && plan) return [id, "done"];
        if (id === "sadhana" && practisedToday) return [id, "done"];
        if (id === "abhyas" && open > 0 && solved >= open) return [id, "done"];
        return [id, i < index && id !== "pariksha" ? "done" : "ahead"];
      }),
    ) as Record<StageId, StageState>;

    return {
      states, current, index, plan, company,
      readiness: company && plan ? readiness(company, plan.ratings) : null,
      daysLeft, solved, open, streak, practisedToday,
    };
  }, [isPremium, done, today, streak, practisedToday, plan]);
}
