import { useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { getCompany } from "@/lib/companies";
import { exploredShare, readExplored } from "./explored";
import { FeedbackForm } from "./FeedbackForm";
import { feedbackDue, waitsForFeedback } from "./feedbackDue";
import { useStudy } from "./store";
import { Page, PageHeader } from "./ui";

/** Only for this visit: our server would not take the form, so nobody is locked out of what they paid for. */
let serverDown = false;

/**
 * Whether the page waits for the feedback form. Decided on arrival at a page, so finishing a practice
 * never hides its result: the form comes with the next page.
 */
export function useFeedbackGate() {
  const study = useStudy();
  const { pathname } = useLocation();
  const used = readExplored(study.user?.id ?? "");
  const due = feedbackDue(study, {
    seconds: used.seconds,
    share: exploredShare(used.parts, getCompany(study.company ?? undefined), !!study.pass),
  });
  const [seen, setSeen] = useState<{ pathname: string; due: boolean } | null>(null);
  const [, redraw] = useState(0);
  const known = study.ready && seen?.pathname === pathname;
  if (study.ready && !known) setSeen({ pathname, due });
  const dueHere = known ? seen.due : due;
  return {
    closed: dueHere && due && !serverDown && waitsForFeedback(pathname),
    letThrough: () => {
      serverDown = true;
      redraw((n) => n + 1);
    },
  };
}

export function FeedbackGate({ onServerDown }: { onServerDown: () => void }) {
  const [failed, setFailed] = useState(0);
  return (
    <Page title="Your feedback" narrow>
      <PageHeader
        title="Tell us how it is going"
        sub="We need this from every student, once. It takes about two minutes, then your page opens."
      />
      <FeedbackForm
        onSent={() => {
          window.scrollTo(0, 0);
          toast.success("Thank you. We read every one of these.");
        }}
        onFailed={() => setFailed((n) => n + 1)}
      />
      {failed >= 2 && (
        <p className="st-small">
          This is a problem on our side or with your connection.{" "}
          <button type="button" className="st-link" onClick={onServerDown}>
            Continue and send it next time
          </button>
        </p>
      )}
    </Page>
  );
}
