import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { track } from "@/lib/analytics";
import type { NextAction } from "@/lib/nextAction";

/** The one thing to do now, and up to two that follow it. */
export default function NextStep({
  actions,
  from,
  heading = "Your next step",
  then = 2,
}: {
  actions: NextAction[];
  /** Which screen showed it, for analytics. */
  from: string;
  heading?: string;
  then?: number;
}) {
  const [first, ...rest] = actions;
  if (!first) return null;
  const clicked = (a: NextAction, position: number) =>
    track("recommended_action_clicked", { action: a.id, from, position });
  return (
    <section className="ws-panel ws-next" aria-labelledby={`next-${from}`}>
      <div className="ws-pad">
        <h2 id={`next-${from}`} className="ws-faint">
          {heading}
        </h2>
        <p className="why">{first.why}</p>
        <Link to={first.to} className="ws-btn primary" onClick={() => clicked(first, 1)}>
          {first.label} <ArrowRight aria-hidden />
        </Link>
      </div>
      {then > 0 && rest.length > 0 && (
        <ul className="ws-target" aria-label="After that">
          {rest.slice(0, then).map((a, i) => (
            <li key={a.id}>
              <Link to={a.to} onClick={() => clicked(a, i + 2)}>
                <span>{a.label}</span>
                <span className="ws-faint">{a.why}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
