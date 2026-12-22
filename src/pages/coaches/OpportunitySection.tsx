import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import CoachFace from "@/components/coaches/CoachFace";
import { gurujiReact } from "@/lib/guruji";
import { sourceLine } from "./CoachNote";
import CoachRead from "@/components/coaches/CoachRead";
import {
  SKILL_IDS,
  SKILLS,
  practiceFor,
  COMPANIES,
  readiness,
  gaps,
  type SkillId,
  type Ratings,
} from "@/lib/companies";
import { COACHES } from "@/lib/coaches";
import { fetchOpportunity, type OpportunityResult } from "@/lib/agents";
import { track } from "@/lib/analytics";

const KEY = "htb_ratings_v1";
const PLAN_KEY = "htb_plan_v1";
const WORDS = ["", "Not started", "Shaky", "Okay", "Good", "Strong"];
const TIER: Record<string, string> = {
  best: "Closest fit now",
  close: "Close behind",
  stretch: "A stretch worth aiming at",
};

type R = Record<SkillId, number>;

const clamp = (v: unknown) => (typeof v === "number" && v >= 1 && v <= 5 ? Math.round(v) : 3);
const fromStorage = (key: string, pick: (o: Record<string, unknown>) => unknown): R | null => {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "null");
    const src = raw && typeof raw === "object" ? pick(raw as Record<string, unknown>) : null;
    if (!src || typeof src !== "object") return null;
    return Object.fromEntries(
      SKILL_IDS.map((s) => [s, clamp((src as Record<string, unknown>)[s])]),
    ) as R;
  } catch {
    return null;
  }
};
/** Your own edits here win. Otherwise start from the ratings on your plan, else "okay" everywhere. */
const initial = (): { ratings: R; fromPlan: boolean; known: boolean } => {
  const own = fromStorage(KEY, (o) => o);
  if (own) return { ratings: own, fromPlan: false, known: true };
  const plan = fromStorage(PLAN_KEY, (o) => o.ratings);
  if (plan) return { ratings: plan, fromPlan: true, known: true };
  return {
    ratings: Object.fromEntries(SKILL_IDS.map((s) => [s, 3])) as R,
    fromPlan: false,
    known: false,
  };
};

/** Captain: ranks the companies from your own ratings. The ranking is plain code; AI only writes the reasons. */
const OpportunitySection = ({ hideHead = false }: { hideHead?: boolean }) => {
  const { isSignedIn, getToken } = useAuth();
  const [{ ratings, fromPlan, known }, setState] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<OpportunityResult | null>(null);

  const set = (s: SkillId, n: number) => {
    const next = { ...ratings, [s]: n };
    setState({ ratings: next, fromPlan: false, known: true });
    setResult(null);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode: still works for this visit */
    }
  };

  const ask = async () => {
    setBusy(true);
    setFailed(false);
    const r = await fetchOpportunity(ratings, () => getToken());
    setBusy(false);
    if (!r) return setFailed(true);
    setResult(r);
    track("coach_note", { coach: "opportunity", source: r.source });
  };

  useEffect(() => {
    if (busy) gurujiReact("think", "Comparing your ratings with each company.", "captain");
    else if (failed) gurujiReact("oops", "That did not work. Try again in a moment.", "captain");
    else if (result)
      gurujiReact(
        "point",
        "These are the closest fits right now. Aim for the first one.",
        "captain",
      );
  }, [busy, failed, result]);
  const src = result ? sourceLine(result.source, result.reason) : null;

  return (
    <section className="ws-coach" aria-labelledby="captain-title">
      {!hideHead && (
        <div className="ws-coach-head">
          <CoachFace who="captain" />
          <div>
            <p className="ws-kicker">{COACHES.captain.role}</p>
            <h2 id="captain-title" className="ws-h2">
              Captain: where to aim first
            </h2>
            <p className="ws-sub">
              {COACHES.captain.line} It is a fit estimate from your own ratings, not a prediction of
              who selects you.
            </p>
          </div>
        </div>
      )}

      <div className="ws-coach-body">
        <CoachRead who="captain" />
        {known &&
          (() => {
            const picks = COMPANIES.map((c) => ({
              company: c.id,
              name: c.name,
              fit: readiness(c, ratings as Ratings),
              focus: gaps(c, ratings as Ratings)[0]?.skill ?? null,
            }))
              .sort((a, b) => b.fit - a.fit || a.name.localeCompare(b.name))
              .slice(0, 3);
            const tiers = ["Closest fit now", "Close behind", "A stretch worth aiming at"];
            return (
              <div className="ws-picks3">
                {picks.map((p, i) => (
                  <article key={p.company} className="ws-pick3">
                    <p className="ws-faint">{tiers[i]}</p>
                    <h4>{p.name}</h4>
                    <span className="ws-bar" role="img" aria-label={`Fit ${p.fit} out of 100`}>
                      <i style={{ width: `${p.fit}%` }} />
                    </span>
                    <p className="ws-faint">Fit {p.fit}/100</p>
                    <p>
                      {p.focus
                        ? `The gap that matters here is ${SKILLS[p.focus].label.toLowerCase()}.`
                        : "You rated yourself strong on what this company leans on."}
                    </p>
                  </article>
                ))}
              </div>
            );
          })()}
        <details className="ws-checks">
          <summary>Adjust a rating, only if one of these feels wrong</summary>
          <fieldset className="ws-checks" style={{ gap: 12, border: 0, padding: "12px 0 0" }}>
            <legend className="sr">
              How ready do you feel?{fromPlan ? " Starting from your plan." : ""}
            </legend>
            <div className="ws-fields">
              {SKILL_IDS.map((s) => (
                <label key={s} className="ws-field">
                  {SKILLS[s].label}
                  <select
                    name={s}
                    value={ratings[s]}
                    onChange={(e) => set(s, Number(e.target.value))}
                    className="ws-select"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}: {WORDS[n]}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </fieldset>
        </details>

        {isSignedIn && (
          <div className="ws-acts" style={{ marginTop: 0 }}>
            <button type="button" onClick={ask} disabled={busy} className="ws-btn">
              {busy ? "Captain is writing" : "Optional: one short line from Captain"}
            </button>
          </div>
        )}
        <p role="status" className="ws-err" hidden={!failed}>
          Could not load it just now. Try again in a minute.
        </p>

        {result && (
          <>
            <div className="ws-coach-note">
              <h3>{result.headline}</h3>
              <p>{result.why}</p>
              <p className="ws-faint">{result.tip}</p>
              {src && <p className="ws-faint">{src}</p>}
            </div>
            <div className="ws-picks3">
              {result.picks.map((p) => (
                <article key={p.company} className="ws-pick3">
                  <p className="ws-faint">{TIER[p.tier]}</p>
                  <h4>{p.name}</h4>
                  <span className="ws-bar" role="img" aria-label={`Fit ${p.fit} out of 100`}>
                    <i style={{ width: `${p.fit}%` }} />
                  </span>
                  <p className="ws-faint">Fit {p.fit}/100</p>
                  <p>{p.line}</p>
                  <p>
                    <Link to={`/companies/${p.company}`} className="ws-link">
                      {p.name} overview
                    </Link>{" "}
                    <Link to={`/plan?company=${p.company}`} className="ws-link">
                      Build a plan
                    </Link>
                    {p.focus && p.focus in SKILLS && (
                      <>
                        {" "}
                        <Link
                          to={practiceFor(p.focus as SkillId, p.company).to}
                          className="ws-link"
                        >
                          Practise {SKILLS[p.focus as SkillId].label.toLowerCase()}
                        </Link>
                      </>
                    )}
                  </p>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default OpportunitySection;
