import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import CoachFace from "@/components/coaches/CoachFace";
import { fetchPrepareCoach, type CoachResult, type PrepareFacts } from "@/lib/agents";
import {
  daysBetween,
  gaps,
  readiness,
  streak,
  todayISO,
  buildPlan,
  type Company,
  type SkillId,
} from "@/lib/companies";
import { sourceLine } from "@/pages/coaches/CoachNote";
import { SHORT_LABEL } from "./data";
import { planEnd, useStudy } from "./store";

const KEY = "htb_coach_v1";
interface Kept {
  day: string;
  sig: string;
  result: CoachResult;
}
const readKept = (day: string, sig: string) => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Kept | null;
    return s && s.day === day && s.sig === sig ? s.result : null;
  } catch {
    return null;
  }
};

/**
 * Guruji's note for today, written by AI from the student's own plan. They ask for it, so nothing is
 * spent when the page loads, and it is kept for the day so a refresh does not ask again.
 */
export function CoachNote({ company }: { company: Company }) {
  const s = useStudy();
  const { getToken } = useAuth();
  const today = todayISO();
  const ratings = s.ratings;
  const end = planEnd(s);
  const left = daysBetween(today, end);

  const facts: PrepareFacts | null =
    ratings && left >= 1
      ? {
          company: company.id,
          daysLeft: left,
          readiness: readiness(company, ratings),
          gaps: gaps(company, ratings)
            .slice(0, 3)
            .map((g) => g.skill),
          streak: streak(s.days, today),
          doneToday: s.planDone.includes(today),
          missedDays: Math.min(
            21,
            buildPlan(company, ratings, s.planStart, end).filter(
              (d) => d.date < today && d.kind !== "rest" && !s.planDone.includes(d.date),
            ).length,
          ),
        }
      : null;
  const sig = JSON.stringify(facts);
  const [result, setResult] = useState<CoachResult | null>(() => readKept(today, sig));
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  // The plan changed, so an earlier note no longer fits.
  useEffect(() => {
    setResult(readKept(today, sig));
    setState("idle");
  }, [today, sig]);

  if (!facts) return null;

  const ask = async () => {
    setState("busy");
    const r = await fetchPrepareCoach(facts, () => getToken());
    if (!r) return setState("failed");
    setState("idle");
    setResult(r);
    try {
      localStorage.setItem(KEY, JSON.stringify({ day: today, sig, result: r } satisfies Kept));
    } catch {
      /* it stays on screen for this visit */
    }
  };

  return (
    <section className="st-card quiet st-coach" aria-labelledby="coach-h">
      <div className="st-coach-head">
        <CoachFace
          who="guruji"
          mood={state === "busy" ? "think" : result ? "happy" : "idle"}
          size={64}
        />
        <div>
          <h2 id="coach-h">{result ? result.coach.headline : "Ask your AI coach"}</h2>
          <p className="st-small">Guruji, your daily study coach</p>
        </div>
      </div>
      <div aria-live="polite">
        {result ? (
          <div className="st-stack">
            <p>{result.coach.why}</p>
            <ol className="st-steps">
              {result.coach.tasks.map((t) => (
                <li key={t.text}>
                  {t.text} <span className="st-small">({t.minutes} min)</span>{" "}
                  {t.skill && t.skill in SHORT_LABEL && (
                    <Link to={`/practice/${t.skill}`} className="st-link">
                      Practise {SHORT_LABEL[t.skill as SkillId].toLowerCase()}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
            <p className="st-small">{result.coach.tip}</p>
            <p className="st-micro">{sourceLine(result.source, result.reason)}</p>
          </div>
        ) : (
          <p className="st-small">
            {state === "failed"
              ? "Could not get a note just now. Your plan still works. Try again in a minute."
              : "Get a short note on what to practise today, based on your plan and weak areas."}
          </p>
        )}
      </div>
      <div className="st-actions">
        {!result && (
          <button type="button" className="st-btn" onClick={ask} disabled={state === "busy"}>
            {state === "busy" ? "Writing your note" : "Get today’s note"}
          </button>
        )}
        <Link to="/ai" className="st-action-link">
          All AI practice
        </Link>
      </div>
    </section>
  );
}
