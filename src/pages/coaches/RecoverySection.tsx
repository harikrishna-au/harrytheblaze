import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import CoachFace from "@/components/coaches/CoachFace";
import { gurujiReact } from "@/lib/guruji";
import CoachNote from "./CoachNote";
import CoachRead from "@/components/coaches/CoachRead";
import { COMPANIES } from "@/lib/companies";
import { BLOCKERS, COACHES, MAX_BLOCKERS, OUTCOMES, ROUNDS } from "@/lib/coaches";
import {
  deleteDrives,
  fetchRecoveryCoach,
  listDrives,
  saveDrive,
  type CoachResult,
  type SavedDrive,
} from "@/lib/agents";
import { buntyReact } from "@/lib/bunty";
import { track } from "@/lib/analytics";

const nameOf = (id: string) => COMPANIES.find((c) => c.id === id)?.name ?? id;
const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** Buddy: log a drive with fixed choices only, then read the pattern across the drives. */
const RecoverySection = ({ hideHead = false }: { hideHead?: boolean }) => {
  const { isSignedIn, getToken } = useAuth();
  const tok = useCallback(() => getToken(), [getToken]);
  const errRef = useRef<HTMLParagraphElement>(null);

  const [drives, setDrives] = useState<SavedDrive[] | null>(null);
  const [company, setCompany] = useState("");
  const [round, setRound] = useState("");
  const [outcome, setOutcome] = useState("");
  const [blockers, setBlockers] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<CoachResult | null>(null);
  const [asking, setAsking] = useState(false);
  const [askFailed, setAskFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saved, setSaved] = useState(false);

  const refresh = useCallback(async () => setDrives(await listDrives(tok)), [tok]);
  useEffect(() => {
    if (isSignedIn) void refresh();
  }, [isSignedIn, refresh]);
  useEffect(() => {
    if (error) errRef.current?.focus();
  }, [error]);

  const toggle = (id: string) =>
    setBlockers((b) =>
      b.includes(id) ? b.filter((x) => x !== id) : b.length >= MAX_BLOCKERS ? b : [...b, id],
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return setError("Choose the company.");
    if (!round) return setError("Choose which round it was.");
    if (!outcome) return setError("Say how it went.");
    setError("");
    setSaving(true);
    const problem = await saveDrive({ company, round, outcome, blockers }, tok);
    setSaving(false);
    if (problem) return setError(problem);
    setRound("");
    setOutcome("");
    setBlockers([]);
    setResult(null); // the old pattern no longer covers this drive
    setSaved(true);
    buntyReact("thumbs", "Logged. Now we can look for a pattern.");
    track("coach_drive_logged", { company, outcome });
    void refresh();
  };

  const ask = async () => {
    setAsking(true);
    setAskFailed(false);
    const r = await fetchRecoveryCoach(tok);
    setAsking(false);
    if (!r) return setAskFailed(true);
    setResult(r);
    track("coach_note", { coach: "recovery", source: r.source });
  };

  const wipe = async () => {
    if (await deleteDrives(tok)) {
      setDrives([]);
      setResult(null);
      setConfirmDelete(false);
    } else setError("Could not delete just now. Try again.");
  };

  useEffect(() => {
    if (asking) gurujiReact("think", "Reading your drive logs.", "buddy");
    else if (askFailed || error)
      gurujiReact("oops", "That did not work. Try again in a moment.", "buddy");
    else if (result)
      gurujiReact(
        "point",
        "One drive is not you. Here is the pattern from your own logs.",
        "buddy",
      );
  }, [asking, askFailed, error, result]);

  return (
    <section className="ws-coach" aria-labelledby="buddy-title">
      {!hideHead && (
        <div className="ws-coach-head">
          <CoachFace who="buddy" />
          <div>
            <p className="ws-kicker">{COACHES.buddy.role}</p>
            <h2 id="buddy-title" className="ws-h2">
              Buddy: bounce back after a drive
            </h2>
            <p className="ws-sub">
              {COACHES.buddy.line} It only reports what you tick, never why a company decided.
            </p>
          </div>
        </div>
      )}

      <div className="ws-coach-body">
        <CoachRead who="buddy" />
      {!isSignedIn ? (
        <p>
          <Link to="/login" className="ws-link">
            Sign in
          </Link>{" "}
          to log a drive. The read above uses what is already on this device.
        </p>
      ) : (
        <>
          {drives && drives.length > 0 && (
            <p>
              {drives.length} drive{drives.length === 1 ? "" : "s"} logged.{" "}
              {drives.filter((d) => d.outcome === "not_cleared").length} did not clear. The latest
              was {nameOf(drives[0].company)}.
            </p>
          )}
          <form
            onSubmit={submit}
            className="ws-form"
            style={{ margin: 0, maxWidth: "none" }}
            aria-labelledby="buddy-title"
            noValidate
          >
            <div className="ws-fields">
              <label className="ws-field">
                Company
                <select
                  name="company"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="ws-select"
                  required
                >
                  <option value="">Choose one</option>
                  {COMPANIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ws-field">
                Round
                <select
                  name="round"
                  value={round}
                  onChange={(e) => setRound(e.target.value)}
                  className="ws-select"
                  required
                >
                  <option value="">Choose one</option>
                  {Object.entries(ROUNDS).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <fieldset className="ws-checks">
              <legend>How did it go?</legend>
              {Object.entries(OUTCOMES).map(([id, label]) => (
                <label key={id}>
                  <input
                    type="radio"
                    name="outcome"
                    value={id}
                    checked={outcome === id}
                    onChange={() => setOutcome(id)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>

            <details className="ws-checks">
              <summary>What got in the way? Optional, up to {MAX_BLOCKERS}.</summary>
              <fieldset className="ws-checks" style={{ border: 0, padding: "12px 0 0" }}>
                <legend className="sr">What got in your way</legend>
                {Object.entries(BLOCKERS).map(([id, label]) => (
                  <label key={id}>
                    <input
                      type="checkbox"
                      name="blockers"
                      value={id}
                      checked={blockers.includes(id)}
                      disabled={!blockers.includes(id) && blockers.length >= MAX_BLOCKERS}
                      onChange={() => toggle(id)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </fieldset>
            </details>

            <p ref={errRef} tabIndex={-1} role="alert" className="ws-err" hidden={!error}>
              {error}
            </p>
            <div className="ws-acts" style={{ marginTop: 0 }}>
              <button type="submit" disabled={saving} className="ws-btn primary">
                {saving ? "Saving" : "Save this drive"}
              </button>
              <span className="ws-faint">Only these choices are stored. No typing, no names.</span>
            </div>
          </form>

          {drives && drives.length > 0 && (
            <>
              <h3 className="ws-h2">Your logged drives ({drives.length})</h3>
              <ul className="ws-drives">
                {drives.slice(0, 6).map((d) => (
                  <li key={d.id}>
                    <span>
                      {nameOf(d.company)}, {ROUNDS[d.round as keyof typeof ROUNDS] ?? d.round}
                    </span>
                    <span className="ws-faint">
                      {OUTCOMES[d.outcome as keyof typeof OUTCOMES] ?? d.outcome},{" "}
                      {when(d.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
              {drives.length > 6 && (
                <p className="ws-faint">
                  Showing the latest 6 of {drives.length}. The pattern uses your latest 20.
                </p>
              )}

              <div className="ws-acts" style={{ marginTop: 0 }}>
                <button type="button" onClick={ask} disabled={asking} className="ws-btn">
                  {asking ? "Buddy is writing" : "Optional: one short note from Buddy"}
                </button>
                {confirmDelete ? (
                  <>
                    <button type="button" onClick={wipe} className="ws-btn">
                      Yes, delete all my drive logs
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="ws-btn ghost"
                    >
                      Keep them
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="ws-link ws-faint"
                  >
                    Delete all my drive logs
                  </button>
                )}
              </div>
              <p role="status" className="ws-err" hidden={!askFailed}>
                Could not load your pattern just now. Try again in a minute.
              </p>
              {result && (
                <CoachNote coach={result.coach} source={result.source} reason={result.reason} />
              )}
            </>
          )}
          {drives && drives.length === 0 && (
            <p className="ws-faint">
              No drives logged yet. Log the last one you attended, even a practice test.
            </p>
          )}
        </>
      )}
      </div>
    </section>
  );
};

export default RecoverySection;
