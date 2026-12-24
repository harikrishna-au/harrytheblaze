import { Link } from "react-router-dom";
import { usePasses } from "../pricing";
import { useStudy } from "../store";
import { matchJob, type Job } from "./match";
import { KeepButtons, ScoreRing, ScoreWhy, SkillChips } from "./parts";
import { FREE_SCORES, useJobProfile, useJobs } from "./useJobs";
import "./jobs.css";

/** On a role's own page: how it fits this student, and the save and applied buttons. */
export function JobMatch({ job }: { job: Job }) {
  const me = useJobProfile();
  const { pass } = useStudy();
  const { drive } = usePasses();
  const { jobs, state } = useJobs();
  const free = jobs.slice(0, FREE_SCORES).some((j) => j.id === job.id);
  const ready = me.skills.length > 0;
  const locked = !pass && !free;
  if (!pass && state === "loading") return null;
  const match = matchJob(job, me);

  return (
    <section className="jb-panel" aria-labelledby="fit-h">
      {!ready ? (
        <div className="jb-panel-top">
          <ScoreRing match={null} />
          <div className="st-tight">
            <h2 id="fit-h">How well do you fit?</h2>
            <p className="st-small">Tell us your skills to see your match for this role.</p>
          </div>
          <Link to="/hiring?edit=1" className="st-btn">
            Add my skills
          </Link>
        </div>
      ) : locked ? (
        <div className="jb-panel-top">
          <ScoreRing match={null} locked />
          <div className="st-tight">
            <h2 id="fit-h">See how well you fit</h2>
            <p className="st-small">
              A pass shows your match and the skills to learn, for every role.
            </p>
          </div>
          <Link to="/pass?return_to=%2Fhiring" className="st-btn">
            Unlock for ₹{drive.price}
          </Link>
        </div>
      ) : (
        <>
          <div className="jb-panel-top">
            <ScoreRing match={match} />
            <div className="st-tight">
              <h2 id="fit-h">{match.label}</h2>
              <p className="st-small">
                {match.caution ??
                  (match.score === null
                    ? "This role does not list its skills, so there is nothing to compare."
                    : `You have ${match.have.length} of the ${match.have.length + match.missing.length} skills listed.`)}
              </p>
            </div>
            <Link to="/hiring?edit=1" className="st-action-link">
              Edit my skills
            </Link>
          </div>
          {match.score !== null && (
            <>
              <SkillChips match={match} />
              <ScoreWhy match={match} />
            </>
          )}
        </>
      )}
      <div className="jb-foot">
        <KeepButtons id={job.id} />
      </div>
    </section>
  );
}
