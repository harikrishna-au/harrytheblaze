import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { fetchPrepareCoach, type CoachResult, type PrepareFacts } from "@/lib/agents";
import CoachFace from "@/components/coaches/CoachFace";
import CoachNote from "@/pages/coaches/CoachNote";

const KEY = "htb_coach_v1";

interface Stored {
  day: string;
  sig: string;
  result: CoachResult;
}

const read = (day: string, sig: string): CoachResult | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Stored | null;
    return s && s.day === day && s.sig === sig ? s.result : null;
  } catch {
    return null;
  }
};
const write = (s: Stored) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: fine */
  }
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
  useEffect(() => {
    setResult(read(day, sig));
    setFailed(false);
  }, [day, sig]);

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
    <section className="ws-coach" aria-labelledby="coach-title" style={{ marginTop: 16 }}>
      <div className="ws-coach-head">
        <CoachFace
          who="guruji"
          mood={busy ? "think" : result ? "happy" : failed ? "oops" : "idle"}
          size={88}
        />
        <div>
          <p className="ws-faint">Guruji, your daily plan coach</p>
          <h2 id="coach-title" className="ws-h2">
            {result ? "Today's note" : "What should I do today?"}
          </h2>
        </div>
      </div>

      {!isSignedIn ? (
        <p>
          <Link to="/login" className="ws-link">
            Sign in
          </Link>{" "}
          to get a short note on what to do today, based on your plan.
        </p>
      ) : result ? (
        <CoachNote coach={result.coach} source={result.source} reason={result.reason} />
      ) : (
        <div className="ws-coach-body">
          <p>
            A short note on what to practise today, based on your gaps and how many days are left.
          </p>
          <div className="ws-acts" style={{ marginTop: 0 }}>
            <button type="button" onClick={ask} disabled={busy} className="ws-btn primary">
              {busy ? "Guruji is thinking" : "Get today's note"}
            </button>
            <Link to="/coaches" className="ws-link">
              Meet Buddy and Captain too
            </Link>
          </div>
          <p role="status" className="ws-err" hidden={!failed}>
            Could not load it just now. Your plan below still works.
          </p>
        </div>
      )}
    </section>
  );
};

export default AiCoachCard;
