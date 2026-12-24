import { CheckCircle2, ChevronRight, Lightbulb, Target } from "lucide-react";
import { Ring, ScoreBar } from "./ui";

export interface AiReportProps {
  title: string;
  /** Null when the AI gave no usable score. */
  score: number | null;
  max: number;
  summary?: string;
  /** Scores for each part, out of `max`. */
  parts?: Array<{ label: string; score: number }>;
  strengths?: string[];
  improvements?: string[];
  details?: Array<{ title: string; text: string; example?: string }>;
  again: string;
  onAgain: () => void;
}

/** One report for every AI-scored practice: the score, what went well, what to fix first, then the detail. */
export function AiReport(r: AiReportProps) {
  return (
    <div className="st-page st-report">
      <section className="st-result-hero" aria-label="Your result">
        <Ring
          value={r.score}
          max={r.max}
          display={r.score === null ? "—" : String(r.score)}
          sub={r.score === null ? "No score" : `/ ${r.max}`}
          tone={r.score !== null && r.score >= r.max * 0.75 ? "good" : "main"}
          size="lg"
          label={`${r.title} score`}
          valueText={r.score === null ? "No score" : `${r.score} out of ${r.max}`}
        />
        <div className="st-result-text">
          <p className="st-eyebrow">AI report</p>
          <h1>{r.title}</h1>
          {r.summary && <p className="st-sub">{r.summary}</p>}
        </div>
      </section>

      {!!r.parts?.length && (
        <ul className="st-report-parts">
          {r.parts.map((p) => (
            <li key={p.label}>
              <span className="st-small">{p.label}</span>
              <strong>{p.score}</strong>
              <ScoreBar value={p.score} max={r.max} label={`${p.label}: ${p.score} of ${r.max}`} />
            </li>
          ))}
        </ul>
      )}

      {!!r.improvements?.length && (
        <section className="st-card focus st-stack" aria-labelledby="report-fix">
          <h2 id="report-fix" className="st-report-h">
            <Target aria-hidden="true" /> Fix this first
          </h2>
          <ol className="st-steps">
            {r.improvements.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </section>
      )}

      {!!r.strengths?.length && (
        <section className="st-card quiet st-stack" aria-labelledby="report-good">
          <h2 id="report-good" className="st-report-h good">
            <CheckCircle2 aria-hidden="true" /> What went well
          </h2>
          <ul className="st-steps">
            {r.strengths.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
      )}

      {!!r.details?.length && (
        <section aria-labelledby="report-detail">
          <h2 id="report-detail">Answer by answer</h2>
          <ul className="st-list">
            {r.details.map((d, i) => (
              <li key={`${i}-${d.title}`}>
                <details className="st-details" open={i === 0}>
                  <summary>
                    <ChevronRight aria-hidden="true" />
                    <span>{d.title}</span>
                  </summary>
                  <div className="st-stack st-report-detail">
                    <p>{d.text}</p>
                    {d.example && (
                      <div className="st-report-tip">
                        <Lightbulb aria-hidden="true" />
                        <p>
                          <strong>Try saying: </strong>
                          {d.example}
                        </p>
                      </div>
                    )}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="st-actions">
        <button type="button" className="st-btn" onClick={r.onAgain}>
          {r.again}
        </button>
      </div>
      <p className="st-micro">
        Written by AI from your answers. It can be wrong, so use your judgement.
      </p>
    </div>
  );
}
