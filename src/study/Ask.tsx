import { useState, type FormEvent } from "react";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { track } from "@/lib/analytics";
import { REASONS, rest, resting, sendFeedback } from "@/lib/feedback";
import { useStudy } from "./store";

const RATINGS = [
  ["yes", "Yes"],
  ["partly", "Partly"],
  ["no", "Not really"],
] as const;

/** Whether the "was this useful" question may show now: at most once a week. */
export const mayAskUseful = () => !resting("ask_useful");

/** One tap after a practice, with room for a sentence. It sits in the page and never covers it. */
export function AskUseful({ about }: { about: string }) {
  const { user, company } = useStudy();
  const [picked, setPicked] = useState<string | null>(null);
  const [state, setState] = useState<"ask" | "sent" | "gone">("ask");
  if (state === "gone") return null;
  if (state === "sent")
    return (
      <p className="st-note" role="status">
        Thank you. We read every one of these.
      </p>
    );

  // The tap itself is saved, so an answer counts even when they never press Send.
  const pick = (id: string) => {
    setPicked(id);
    const label = RATINGS.find(([x]) => x === id)?.[1];
    sendFeedback({ user, company, useful: label, message: `After ${about}.` }).catch(() => {
      toast.error("That did not send. Try again.");
      setPicked(null);
    });
    track("practice_rating", { about, rating: id });
    rest("ask_useful", 7);
  };
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const words = String(new FormData(e.currentTarget).get("words") ?? "").trim();
    if (!words) return setState("sent");
    try {
      await sendFeedback({
        user,
        company,
        message: `After ${about}: ${words}`,
      });
      setState("sent");
    } catch {
      toast.error("That did not send. Try again.");
    }
  };

  return (
    <form className="st-ask" onSubmit={send}>
      <fieldset>
        <legend className="st-row-t">Was this practice useful?</legend>
        <div className="st-chips">
          {RATINGS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="st-chip"
              aria-pressed={picked === id}
              disabled={!!picked && picked !== id}
              onClick={() => !picked && pick(id)}
            >
              {label}
            </button>
          ))}
          {!picked && (
            <button
              type="button"
              className="st-link"
              onClick={() => {
                rest("ask_useful", 14);
                setState("gone");
              }}
            >
              Skip
            </button>
          )}
        </div>
      </fieldset>
      {picked && (
        <div className="st-field">
          <label htmlFor="ask-words">
            {picked === "yes"
              ? "What helped most? (optional)"
              : "What should be better? (optional)"}
          </label>
          <textarea id="ask-words" name="words" rows={2} maxLength={500} className="st-input" />
          <button className="st-btn">Send</button>
        </div>
      )}
    </form>
  );
}

/** On the pass page: why not today. Feeds the reasons chart in /admin. */
export function AskWhyNot({ context }: { context: string }) {
  const [picked, setPicked] = useState<string | null>(null);
  if (picked)
    return (
      <p className="st-note" role="status">
        Thank you, that helps us fix it.
      </p>
    );
  return (
    <details className="st-details st-whynot">
      <summary>
        <ChevronRight aria-hidden="true" />
        <span>Not buying today? Tell us why</span>
      </summary>
      <div className="st-chips">
        {REASONS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="st-chip"
            onClick={() => {
              setPicked(id);
              track("premium_popup_reason", { reason: id, context });
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </details>
  );
}
