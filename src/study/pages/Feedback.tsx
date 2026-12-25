import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronRight } from "lucide-react";
import { track } from "@/lib/analytics";
import { FEATURE_OPTIONS, sendFeedback } from "@/lib/feedback";
import { openSupport } from "@/lib/support";
import { useStudy } from "../store";
import { Page, PageHeader } from "../ui";

const YEARS = [0, 1, 2, 3].map((n) => String(new Date().getFullYear() + n));

/** What to build next, in the student's words. Everything about them is optional. */
export function FeedbackPage() {
  const { user, company } = useStudy();
  const [features, setFeatures] = useState<string[]>([]);
  const [contact, setContact] = useState(false);
  const [state, setState] = useState<"write" | "sending" | "sent">("write");
  const [error, setError] = useState("");

  if (state === "sent")
    return (
      <Page title="Thank you" narrow>
        <PageHeader
          lead={
            <span className="st-tile st-tile-pine st-tile-lg" aria-hidden="true">
              <Check />
            </span>
          }
          title="Thank you"
          sub="We read every note, and the most asked-for things get built first."
        />
        <Link to={user ? "/today" : "/"} className="st-btn main wide">
          {user ? "Back to Home" : "Back to the start"}
        </Link>
      </Page>
    );

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (!features.length && !v.message.trim())
      return setError("Pick something above, or write a line.");
    setError("");
    setState("sending");
    try {
      await sendFeedback({
        user,
        company,
        features,
        message: v.message,
        mayQuote: v.quote === "on" && !!v.message.trim(),
        notifyEmail: contact ? v.email : undefined,
        mobile: contact ? v.mobile : undefined,
        college: v.college,
        year: v.year,
      });
      track("feedback_sent", { features: features.length, words: !!v.message.trim() });
      window.scrollTo(0, 0);
      setState("sent");
    } catch {
      setState("write");
      setError("That did not send. Check your connection and try again.");
    }
  };

  return (
    <Page title="Tell us what to build" narrow>
      <PageHeader
        title="What should we build next?"
        sub="Takes a minute. Students like you decide what comes next."
      />
      <form className="st-stack-lg" onSubmit={send} onInput={() => setError("")} noValidate>
        <fieldset>
          <legend className="st-label">What would help you most?</legend>
          <div className="st-chips">
            {FEATURE_OPTIONS.map((f) => (
              <button
                key={f}
                type="button"
                className="st-chip"
                aria-pressed={features.includes(f)}
                onClick={() => {
                  setError("");
                  setFeatures((all) =>
                    all.includes(f) ? all.filter((x) => x !== f) : [...all, f],
                  );
                }}
              >
                {f}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="st-tight">
          <div className="st-field">
            <label htmlFor="message">In your own words</label>
            <textarea
              id="message"
              name="message"
              rows={4}
              maxLength={1000}
              className="st-input"
              aria-describedby="message-hint"
            />
            <p id="message-hint" className="st-small">
              What worked, what did not, or how your drive went.
            </p>
          </div>
          <label className="st-check">
            <input type="checkbox" name="quote" />
            <span>You may quote this with my first name</span>
          </label>
        </div>

        <details className="st-details">
          <summary>
            <ChevronRight aria-hidden="true" />
            <span>About you (optional)</span>
          </summary>
          <div className="st-stack">
            <div className="st-field">
              <label htmlFor="college">College</label>
              <input id="college" name="college" className="st-input" autoComplete="organization" />
            </div>
            <div className="st-field">
              <label htmlFor="year">Graduating year</label>
              <select id="year" name="year" className="st-input" defaultValue="">
                <option value="">Choose one</option>
                {YEARS.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>
        </details>

        <div className="st-tight">
          <label className="st-check">
            <input
              type="checkbox"
              checked={contact}
              onChange={(e) => setContact(e.target.checked)}
            />
            <span>Contact me when it is ready</span>
          </label>
          {contact && (
            <div className="st-stack">
              <div className="st-field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="st-input"
                  autoComplete="email"
                  defaultValue={user?.email}
                />
              </div>
              <div className="st-field">
                <label htmlFor="mobile">Mobile number (optional)</label>
                <input
                  id="mobile"
                  name="mobile"
                  type="tel"
                  className="st-input"
                  autoComplete="tel"
                />
              </div>
            </div>
          )}
        </div>

        {error && (
          <p className="st-err" role="alert">
            {error}
          </p>
        )}
        <button className="st-btn main wide" disabled={state === "sending"}>
          {state === "sending" ? "Sending" : "Send"}
        </button>
        <p className="st-small">
          Something broken, or a payment problem?{" "}
          <button type="button" className="st-link" onClick={() => openSupport()}>
            Get help instead
          </button>
        </p>
      </form>
    </Page>
  );
}
