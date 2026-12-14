import { Link } from "react-router-dom";
import { briefFor } from "@/lib/coachBrains";
import { useCoachSnapshot } from "@/hooks/useCoachSnapshot";
import type { CoachId } from "@/lib/guruji";

/**
 * A read of the student from data already on this device. No network and no model:
 * the coach page can show who they are before anyone types or pays for a token.
 */
const CoachRead = ({ who }: { who: CoachId }) => {
  const snap = useCoachSnapshot();
  const brief = briefFor(who, snap, `/coaches/${who}`);
  const weak = snap.weakest
    .slice(0, 2)
    .map((w) => `${snap.skillInfo[w.skill].label} ${w.rating}/5`)
    .join(", ");
  const facts: Array<[string, string]> = [
    ["Practice", snap.streak > 0 ? `${snap.streak}-day streak` : "No streak yet"],
    [
      "This week",
      `${snap.activeDaysThisWeek} active day${snap.activeDaysThisWeek === 1 ? "" : "s"}, ${snap.problemsThisWeek} problem${snap.problemsThisWeek === 1 ? "" : "s"}`,
    ],
    ["Last session", snap.practisedToday ? "Today" : snap.daysSincePractice === null ? "Not yet" : `${snap.daysSincePractice} day${snap.daysSincePractice === 1 ? "" : "s"} ago`],
    ["Skills", weak || "Using okay on each skill until you rate one"],
    [
      "Drive",
      snap.plan
        ? `${snap.plan.companyName}, ${snap.plan.daysLeft} day${snap.plan.daysLeft === 1 ? "" : "s"} left`
        : "No drive date yet",
    ],
  ];
  if (snap.fits[0]) facts.push(["Closest fit", `${snap.fits[0].name}, ${snap.fits[0].fit}/100`]);

  return (
    <div className="ws-coach-note" aria-label="Read of you">
      <h3>{brief.headline}</h3>
      {brief.lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <dl className="coach-facts">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="ws-acts" style={{ marginTop: 0 }}>
        {brief.actions.slice(0, 2).map((a) => (
          <Link key={a.to} to={a.to} className="ws-btn">
            {a.label}
          </Link>
        ))}
      </div>
      <p className="ws-faint">
        Worked out on this device from your practice and ratings. No AI call.
      </p>
    </div>
  );
};

export default CoachRead;
