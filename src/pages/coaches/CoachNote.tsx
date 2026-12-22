import { Link } from "react-router-dom";
import { SKILLS, practiceFor, type SkillId } from "@/lib/companies";
import { readTarget } from "@/lib/targetCompany";
import type { Coach, CoachResult } from "@/lib/agents";

/** One coach's note: headline, why, 1 to 3 tasks (each linking to where to practise it), a closing tip. */
/** Says plainly whether a model or plain rules wrote the note, so nobody mistakes one for the other. */
export const sourceLine = (
  source?: CoachResult["source"],
  reason?: CoachResult["reason"],
): string | null => {
  if (source === "ai" || source === "cache")
    return "Written with AI from your own numbers. It can be wrong, so use your judgement.";
  if (source === "rules" && reason === "error")
    return "AI is not available right now, so this is a simple rule-based note.";
  if (source === "rules" && reason)
    return "Today's AI limit is used up, so this is a simple rule-based note. It resets within a day.";
  return null;
};

const CoachNote = ({
  coach,
  source,
  reason,
}: {
  coach: Coach;
  source?: CoachResult["source"];
  reason?: CoachResult["reason"];
}) => (
  <div className="ws-coach-note">
    <h3>{coach.headline}</h3>
    <p>{coach.why}</p>
    <ol>
      {coach.tasks.map((t, i) => (
        <li key={i}>
          {t.text} <span className="ws-faint">({t.minutes} min)</span>{" "}
          {t.skill && t.skill in SKILLS && (
            <Link
              to={practiceFor(t.skill as SkillId, readTarget()?.id).to}
              className="ws-link"
              style={{ fontSize: 13 }}
            >
              {practiceFor(t.skill as SkillId, readTarget()?.id).label}
            </Link>
          )}
        </li>
      ))}
    </ol>
    <p className="ws-faint">{coach.tip}</p>
    {sourceLine(source, reason) && <p className="ws-faint">{sourceLine(source, reason)}</p>}
  </div>
);

export default CoachNote;
