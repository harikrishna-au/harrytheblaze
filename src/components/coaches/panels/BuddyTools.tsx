import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import {
  MAX_NOTE,
  MOODS,
  addEntry,
  clearJournal,
  journalAsText,
  loadJournal,
  removeEntry,
  saveJournal,
  type JournalEntry,
} from "@/lib/journal";
import { gurujiReact } from "@/lib/guruji";
import type { Snapshot } from "@/lib/coachSnapshot";

const when = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** Buddy's tools: a one-tap check-in, the journal, and the numbers behind your progress. All on this device. */
const BuddyTools = ({ snap }: { snap: Snapshot }) => {
  const { user } = useUser();
  const uid = user?.id;
  const [list, setList] = useState<JournalEntry[]>(() => loadJournal(uid));
  const [mood, setMood] = useState(0);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const fieldset = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    if (error) fieldset.current?.focus();
  }, [error]);

  // A different student on a shared computer: drop everything held for the last one before anything can be saved.
  useEffect(() => {
    setList(loadJournal(uid));
    setMood(0);
    setNote("");
    setError("");
    setStatus("");
    setConfirmClear(false);
  }, [uid]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mood) return setError("Pick how you feel first.");
    setError("");
    const next = addEntry(loadJournal(uid), { date: snap.today, mood, note });
    if (!saveJournal(uid, next))
      return setError("Could not save on this device. Check that storage is not blocked.");
    setList(next);
    setStatus("Saved on this device.");
    if (mood <= 2) gurujiReact("point", "That is okay. One day is not you. I am here.", "buddy");
    else if (mood >= 4)
      gurujiReact("happy", "Good. Write down what worked so you can repeat it.", "buddy");
    else gurujiReact("idle", "Thanks for checking in.", "buddy");
    setMood(0);
    setNote("");
  };

  const remove = (id: string) => {
    const next = removeEntry(loadJournal(uid), id);
    saveJournal(uid, next);
    setList(next);
    setStatus("Entry deleted.");
  };
  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(journalAsText(list));
      setStatus("Copied to your clipboard.");
    } catch {
      setStatus("Could not copy. Select the entries and copy them yourself.");
    }
  };
  const wipe = () => {
    clearJournal(uid);
    setList([]);
    setConfirmClear(false);
    setStatus("Journal deleted from this device.");
  };

  const recentLow =
    snap.journal.lastMood !== null &&
    snap.journal.lastMood <= 2 &&
    (snap.journal.daysSinceLast ?? 99) <= 2;
  const shown = [...list].reverse().slice(0, 5);

  if (!uid) {
    return (
      <section className="cp-block" aria-labelledby="cp-signin">
        <h3 id="cp-signin" className="cp-h">
          My journal
        </h3>
        <p className="ws-muted">
          <Link to="/login" className="ws-link">
            Sign in
          </Link>{" "}
          to keep a private journal and check in. It is saved under your account in this browser, so
          a shared computer never shows it to someone else.
        </p>
      </section>
    );
  }

  return (
    <>
      <form className="cp-block" onSubmit={submit} noValidate>
        <fieldset
          ref={fieldset}
          tabIndex={-1}
          className="cp-moods"
          aria-describedby={error ? "cp-mood-err" : undefined}
        >
          <legend className="cp-h">Check in</legend>
          <div>
            {MOODS.map((m) => (
              <label key={m.value}>
                <input
                  type="radio"
                  name="cp-mood"
                  value={m.value}
                  checked={mood === m.value}
                  onChange={() => {
                    setMood(m.value);
                    setError("");
                  }}
                />
                <span>{m.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="cp-note">
          <span>
            What did you learn or do today? <em>(optional)</em>
          </span>
          <textarea
            value={note}
            maxLength={MAX_NOTE}
            rows={2}
            onChange={(e) => setNote(e.target.value)}
          />
          <span className="ws-faint">
            {note.length} of {MAX_NOTE}
          </span>
        </label>
        {error && (
          <p id="cp-mood-err" className="cp-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="ws-btn primary">
          Save check-in
        </button>
        <p className="ws-faint">
          Your journal is saved in this browser under your account. It is never sent to a server or
          to the AI. Sign out on shared computers.
        </p>
      </form>

      {recentLow && (
        <p className="cp-care" role="note">
          If it feels bigger than a rough week, please talk to someone you trust. In India you can
          call Tele-MANAS on 14416. It is free.
        </p>
      )}

      <section className="cp-block" aria-labelledby="cp-progress">
        <h3 id="cp-progress" className="cp-h">
          My progress
        </h3>
        <dl className="cp-stats">
          <div>
            <dt>Streak</dt>
            <dd>{snap.streak}</dd>
          </div>
          <div>
            <dt>Active days this week</dt>
            <dd>{snap.activeDaysThisWeek}</dd>
          </div>
          <div>
            <dt>Problems this week</dt>
            <dd>{snap.problemsThisWeek}</dd>
          </div>
          <div>
            <dt>Plan days done</dt>
            <dd>{snap.plan ? snap.plan.daysDone : 0}</dd>
          </div>
        </dl>
      </section>

      <section className="cp-block" aria-labelledby="cp-journal">
        <h3 id="cp-journal" className="cp-h">
          My journal
        </h3>
        {shown.length ? (
          <ul className="cp-journal">
            {shown.map((e) => (
              <li key={e.id}>
                <span className="ws-faint">
                  {when(e.date)} · {MOODS.find((m) => m.value === e.mood)?.label}
                </span>
                {e.note && <p>{e.note}</p>}
                <button
                  type="button"
                  className="ws-link"
                  onClick={() => remove(e.id)}
                  aria-label={`Delete the entry from ${when(e.date)}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="ws-muted">No entries yet. Your first check-in goes here.</p>
        )}
        {list.length > 0 && (
          <div className="cp-row">
            <button type="button" className="ws-link" onClick={copyAll}>
              Copy all
            </button>
            {confirmClear ? (
              <span>
                Delete all {list.length}?{" "}
                <button type="button" className="ws-link" onClick={wipe}>
                  Yes, delete
                </button>{" "}
                <button type="button" className="ws-link" onClick={() => setConfirmClear(false)}>
                  Keep
                </button>
              </span>
            ) : (
              <button type="button" className="ws-link" onClick={() => setConfirmClear(true)}>
                Delete all
              </button>
            )}
          </div>
        )}
        <p className="ws-faint" role="status" aria-live="polite">
          {status}
        </p>
      </section>
    </>
  );
};

export default BuddyTools;
