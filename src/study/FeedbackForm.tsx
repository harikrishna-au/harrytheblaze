import { useState, type FormEvent } from "react";
import { track } from "@/lib/analytics";
import { FEATURE_OPTIONS, PAGE_OPTIONS, sendFeedback } from "@/lib/feedback";
import { openSupport } from "@/lib/support";
import { markFeedbackGiven, useStudy } from "./store";

const USEFUL = ["Yes", "Partly", "Not really"];
const YEARS = [
  ...[0, 1, 2, 3].map((n) => String(new Date().getFullYear() + n)),
  "Already graduated",
];
/** Enough for a real sentence, not "ok". */
const MIN_LETTERS = 15;

type Missing = "useful" | "features" | "worked" | "improve" | "college" | "year" | "email";

/** The full form. Every question needs an answer; being quoted or contacted stays the student's choice. */
export function FeedbackForm({ onSent, onFailed }: { onSent: () => void; onFailed?: () => void }) {
  const { user, company } = useStudy();
  const [useful, setUseful] = useState("");
  const [features, setFeatures] = useState<string[]>([]);
  const [confusing, setConfusing] = useState<string[]>([]);
  const [contact, setContact] = useState(false);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Missing, string>>>({});
  const [failed, setFailed] = useState(false);
  const clear = (id: Missing) => setErrors((all) => ({ ...all, [id]: undefined }));

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const short = (s: string) => s.trim().length < MIN_LETTERS;
    const found: Partial<Record<Missing, string>> = {
      ...(!useful && { useful: "Pick one." }),
      ...(!features.length && { features: "Pick at least one." }),
      ...(short(v.worked) && { worked: "Write one full sentence." }),
      ...(short(v.improve) && { improve: "Write one full sentence." }),
      ...(v.college.trim().length < 2 && { college: "Write your college’s name." }),
      ...(!v.year && { year: "Choose a year." }),
      ...(contact && !/^\S+@\S+\.\S+$/.test(v.email.trim()) && { email: "Check this email." }),
    };
    setErrors(found);
    setFailed(false);
    const first = Object.keys(found)[0];
    if (first) {
      form.querySelector<HTMLElement>(`#fb-${first}`)?.focus();
      return;
    }
    setSending(true);
    try {
      await sendFeedback({
        user,
        company,
        useful,
        features,
        worked: v.worked,
        improve: v.improve,
        confusing,
        mayQuote: v.quote === "on",
        notifyEmail: contact ? v.email.trim() : undefined,
        mobile: contact ? v.mobile : undefined,
        college: v.college,
        year: v.year,
      });
    } catch {
      setSending(false);
      setFailed(true);
      onFailed?.();
      return;
    }
    track("feedback_sent", { features: features.length, words: true });
    onSent();
    if (user) markFeedbackGiven();
  };

  const err = (id: Missing) =>
    errors[id] && (
      <p id={`fb-${id}-err`} className="st-err">
        {errors[id]}
      </p>
    );
  const field = (id: Missing) => ({
    id: `fb-${id}`,
    name: id,
    className: "st-input",
    required: true,
    "aria-invalid": !!errors[id],
    "aria-describedby": errors[id] ? `fb-${id}-err` : undefined,
    onChange: () => clear(id),
  });

  return (
    <form className="st-stack-lg" onSubmit={send} noValidate>
      <div>
        <fieldset aria-describedby={errors.useful ? "fb-useful-err" : undefined}>
          <legend className="st-label">Is the site helping you prepare?</legend>
          <div className="st-chips">
            {USEFUL.map((x, i) => (
              <button
                key={x}
                id={i === 0 ? "fb-useful" : undefined}
                type="button"
                className="st-chip"
                aria-pressed={useful === x}
                onClick={() => {
                  clear("useful");
                  setUseful(x);
                }}
              >
                {x}
              </button>
            ))}
          </div>
          {err("useful")}
        </fieldset>
      </div>

      <div>
        <fieldset aria-describedby={errors.features ? "fb-features-err" : undefined}>
          <legend className="st-label">What should we build next? Pick one or more</legend>
          <div className="st-chips">
            {FEATURE_OPTIONS.map((f, i) => (
              <button
                key={f}
                id={i === 0 ? "fb-features" : undefined}
                type="button"
                className="st-chip"
                aria-pressed={features.includes(f)}
                onClick={() => {
                  clear("features");
                  setFeatures((all) =>
                    all.includes(f) ? all.filter((x) => x !== f) : [...all, f],
                  );
                }}
              >
                {f}
              </button>
            ))}
          </div>
          {err("features")}
        </fieldset>
      </div>

      <div className="st-field">
        <label htmlFor="fb-worked">What has helped you most so far?</label>
        <textarea {...field("worked")} rows={3} maxLength={1000} />
        {err("worked")}
      </div>
      <fieldset>
        <legend className="st-label">Which pages confused you? (optional)</legend>
        <div className="st-chips">
          {PAGE_OPTIONS.map((p) => (
            <button
              key={p}
              type="button"
              className="st-chip"
              aria-pressed={confusing.includes(p)}
              onClick={() =>
                setConfusing((all) => (all.includes(p) ? all.filter((x) => x !== p) : [...all, p]))
              }
            >
              {p}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="st-field">
        <label htmlFor="fb-improve">What is missing, confusing or not working?</label>
        <textarea {...field("improve")} rows={3} maxLength={1000} />
        {err("improve")}
      </div>
      <div className="st-field">
        <label htmlFor="fb-college">College</label>
        <input {...field("college")} maxLength={120} autoComplete="organization" />
        {err("college")}
      </div>
      <div className="st-field">
        <label htmlFor="fb-year">Graduating year</label>
        <select {...field("year")} defaultValue="">
          <option value="">Choose one</option>
          {YEARS.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        {err("year")}
      </div>

      <div className="st-tight">
        <label className="st-check">
          <input type="checkbox" name="quote" />
          <span>You may quote this with my first name (optional)</span>
        </label>
        <label className="st-check">
          <input type="checkbox" checked={contact} onChange={(e) => setContact(e.target.checked)} />
          <span>Contact me when it is ready (optional)</span>
        </label>
        {contact && (
          <div className="st-stack">
            <div className="st-field">
              <label htmlFor="fb-email">Email</label>
              <input
                {...field("email")}
                type="email"
                autoComplete="email"
                defaultValue={user?.email}
              />
              {err("email")}
            </div>
            <div className="st-field">
              <label htmlFor="fb-mobile">Mobile number (optional)</label>
              <input
                id="fb-mobile"
                name="mobile"
                type="tel"
                className="st-input"
                autoComplete="tel"
              />
            </div>
          </div>
        )}
      </div>

      {failed && (
        <p className="st-err" role="alert">
          That did not send. Your answers are still here. Check your connection and try again.
        </p>
      )}
      <button className="st-btn main wide" disabled={sending}>
        {sending ? "Sending" : "Send feedback"}
      </button>
      <p className="st-small">
        Something broken, or a payment problem?{" "}
        <button type="button" className="st-link" onClick={() => openSupport()}>
          Get help instead
        </button>
      </p>
    </form>
  );
}
