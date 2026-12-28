import { useState } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { FeedbackForm } from "../FeedbackForm";
import { useStudy } from "../store";
import { Page, PageHeader } from "../ui";

/** The same full form the student's own pages wait for (FeedbackGate.tsx), opened from a link. */
export function FeedbackPage() {
  const { user } = useStudy();
  const [sent, setSent] = useState(false);

  if (sent)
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

  return (
    <Page title="Tell us what to build" narrow>
      <PageHeader
        title="What should we build next?"
        sub="Takes about two minutes. Students like you decide what comes next."
      />
      <FeedbackForm
        onSent={() => {
          window.scrollTo(0, 0);
          setSent(true);
        }}
      />
    </Page>
  );
}
