import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import type { Company } from "@/lib/companies";
import { STAGES, setStage, toggleJob, useStudy, type Stage } from "./store";
import type { Job } from "./jobs/match";
import "./company.css";

export const STAGE_LABEL: Record<Stage, string> = {
  apply: "Apply",
  prepare: "Prepare",
  test: "Test done",
  interview: "Interview",
  result: "Result",
};
const SHORT: Record<Stage, string> = { ...STAGE_LABEL, test: "Test" };

/** What moves them on from each stage, in their words. Nothing here is worked out for them. */
const NEXT: Record<Exclude<Stage, "result">, { note: string; action: string; to: Stage }> = {
  apply: { note: "Have you sent your application?", action: "Yes, I applied", to: "prepare" },
  prepare: { note: "Finished the company’s test?", action: "Yes, test done", to: "test" },
  test: { note: "Called for the interview?", action: "Yes, I got it", to: "interview" },
  interview: { note: "Heard back?", action: "Yes, I have a result", to: "result" },
};

/** Where the student is with this company's job. Tapping a stage goes back or forward to it. */
export function StageBar({
  company,
  stage,
  job,
}: {
  company: Company;
  stage: Stage;
  job: Job | null;
}) {
  const { jobs } = useStudy();
  const at = STAGES.indexOf(stage);
  const next = stage === "result" ? null : NEXT[stage];
  return (
    <section className="sg" aria-label={`Where you are with ${company.name}`} data-guru="stage">
      <ol className="sg-bar">
        {STAGES.map((x, i) => (
          <li key={x} className={i < at ? "past" : i === at ? "now" : undefined}>
            <button
              type="button"
              aria-current={i === at ? "step" : undefined}
              onClick={() => i !== at && setStage(x)}
            >
              <span className="sg-dot" aria-hidden="true">
                {i < at ? <Check /> : i + 1}
              </span>
              <span>{SHORT[x]}</span>
              {i < at && <span className="sr">, done</span>}
            </button>
          </li>
        ))}
      </ol>
      {next ? (
        <p className="sg-next">
          <span>{next.note}</span>
          <button
            type="button"
            className="st-link"
            onClick={() => {
              if (stage === "apply" && job && !jobs.applied.includes(job.id))
                toggleJob("applied", job.id);
              setStage(next.to);
            }}
          >
            {next.action}
          </button>
        </p>
      ) : (
        <p className="sg-next">
          <span>How did it go?</span>
          <Link to="/feedback" className="st-link">
            I got selected
          </Link>
          <Link to="/coaches/buddy" className="st-link">
            Not this time
          </Link>
        </p>
      )}
    </section>
  );
}
