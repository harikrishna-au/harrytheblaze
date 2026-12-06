import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { fetchPrepareCoach, type CoachResult, type PrepareFacts } from "@/lib/agents";
import { SKILLS, type SkillId } from "@/lib/companies";

const KEY = "htb_coach_v1";

interface Stored { day: string; sig: string; result: CoachResult }

const read = (day: string, sig: string): CoachResult | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Stored | null;
    return s && s.day === day && s.sig === sig ? s.result : null;
  } catch {
    return null;
  }
};
const write = (s: Stored) => {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: fine */ }
};

/**
 * "What should I do today?" The student asks for it, so nothing is spent on page load.
 * The note is kept for the rest of the day on this device, so a refresh does not ask again.
 */
const AiCoachCard = ({ facts, day }: { facts: PrepareFacts; day: string }) => {
  const { isSignedIn, getToken } = useAuth();
  const sig = JSON.stringify(facts);
  const [result, setResult] = useState<CoachResult | null>(() => read(day, sig));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // If the plan changed (a day was ticked, ratings updated), yesterday's or an earlier note no longer fits.
  useEffect(() => { setResult(read(day, sig)); setFailed(false); }, [day, sig]);

  const ask = async () => {
    setBusy(true);
    setFailed(false);
    const r = await fetchPrepareCoach(facts, () => getToken());
    setBusy(false);
    if (!r) return setFailed(true);
    setResult(r);
    write({ day, sig, result: r });
  };

  return (
    <section className="ws-card" aria-labelledby="coach-title" style={{ marginTop: 16 }}>
      <p className="ws-faint">Today's coaching</p>
      <h2 id="coach-title" className="ws-h2">{result ? result.coach.headline : "What should I do today?"}</h2>

      {!isSignedIn ? (
        <p>
          <Link to="/login" className="ws-link">Sign in</Link> to get a short note on what to do today, based on your plan.
        </p>
      ) : result ? (
        <>
          <p>{result.coach.why}</p>
          <ol style={{ margin: "8px 0", paddingLeft: 20, display: "grid", gap: 6 }}>
            {result.coach.tasks.map((t, i) => (
              <li key={i}>
                {t.text} <span className="ws-faint">({t.minutes} min)</span>{" "}
                {t.skill && t.skill in SKILLS && (
                  <Link to={SKILLS[t.skill as SkillId].practice.to} className="ws-link" style={{ fontSize: 13 }}>
                    {SKILLS[t.skill as SkillId].practice.label}
                  </Link>
                )}
              </li>
            ))}
          </ol>
          <p className="ws-faint">{result.coach.tip}</p>
        </>
      ) : (
        <>
          <p>A short note on what to practise today, based on your gaps and how many days are left.</p>
          <div className="ws-acts" style={{ marginTop: 8 }}>
            <button type="button" onClick={ask} disabled={busy} className="ws-btn primary">
              {busy ? "Thinking…" : "Get today's note"}
            </button>
          </div>
          {failed && <p role="alert" className="ws-err">Could not load it just now. Your plan below still works.</p>}
        </>
      )}
    </section>
  );
};

export default AiCoachCard;
