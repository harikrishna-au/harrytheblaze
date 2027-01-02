import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import type { Company } from "@/lib/companies";
import { SHORT_LABEL } from "./data";
import { roundSteps, type RoundStep } from "./progress";
import type { StudyState } from "./store";
import { SKILL_ICON } from "./ui";
import "./map.css";

const STATE_LABEL: Record<RoundStep["status"], string> = {
  ready: "Ready",
  current: "You are here",
  ahead: "Later",
};

export interface RoundMapProps {
  company: Company;
  /** Saved scores for a signed-in student; omit or pass null for signed-out visitors. */
  scores?: StudyState["scores"] | null;
  /** Compact mode (Home): hides round description text and shows the current-stop practice link. */
  compact?: boolean;
  /** Styling for the warm countdown panel on Home. */
  onPanel?: boolean;
  /** Override whether the current stop renders the plain "Practise <skill>" link. Defaults to `compact`. */
  showAction?: boolean;
  /** Each skill opens its practice. */
  links?: boolean;
  /** Optional heading id that labels this map region. */
  labelledBy?: string;
}

export function RoundMap({
  company,
  scores,
  compact = false,
  onPanel = false,
  showAction = compact,
  links = false,
  labelledBy,
}: RoundMapProps) {
  const showProgress = scores !== null && scores !== undefined;
  const steps = roundSteps(company, scores ?? {});
  const currentIndex = showProgress ? steps.findIndex((s) => s.status === "current") : -1;

  const mapCls = ["st-map", links && "links", compact && "compact", onPanel && "on-panel"]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="st-map-wrap">
      <div className={mapCls}>
        <ol
          className="st-map-list"
          style={{ "--stops": steps.length } as CSSProperties}
          aria-labelledby={labelledBy}
          aria-label={labelledBy ? undefined : `${company.name} rounds`}
        >
          {steps.map((step, index) => {
            const isLast = index === steps.length - 1;
            const status = showProgress ? step.status : null;
            const stepCls = [
              "st-map-step",
              status === "ready" && "is-ready",
              status === "current" && "is-current",
              status === "ahead" && "is-ahead",
            ]
              .filter(Boolean)
              .join(" ");

            // Line is solid up to the current round and dashed after it.
            // When all rounds are ready (currentIndex === -1), every segment is solid.
            const lineKind = !showProgress
              ? "neutral"
              : currentIndex === -1 || index < currentIndex
                ? "solid"
                : "dashed";

            const pctText = step.practised === 0 ? "Not started" : `${step.percent}%`;

            return (
              <li
                key={step.name}
                className={stepCls}
                aria-current={status === "current" ? "step" : undefined}
              >
                <div className="st-map-rail" aria-hidden="true">
                  <span className="st-map-node">{status === "ready" ? <Check /> : index + 1}</span>
                  {!isLast && (
                    <span
                      className={`st-map-line ${lineKind}`}
                      style={{ "--seg-i": index } as CSSProperties}
                    />
                  )}
                </div>

                <div className="st-map-body">
                  <div className="st-map-card">
                    <div className="st-map-head">
                      {status && (
                        <span className="st-map-state">
                          {status === "current" && (
                            <span className="st-map-state-dot" aria-hidden="true" />
                          )}
                          {STATE_LABEL[status]}
                        </span>
                      )}
                      <h3 className="st-map-name">{step.name}</h3>
                    </div>

                    {!compact && <p className="st-map-what">{step.what}</p>}

                    <ul className="st-map-skills" aria-label={`Skills in ${step.name}`}>
                      {step.skills.map((skill) => {
                        const Icon = SKILL_ICON[skill];
                        return (
                          <li key={skill} className="st-map-skill">
                            <span
                              className={`st-map-skill-ico st-tile-${skill}`}
                              aria-hidden="true"
                            >
                              <Icon />
                            </span>
                            {links ? (
                              <Link
                                to={
                                  // The coding sheet is open to visitors; the sets need an account.
                                  !showProgress && skill === "coding"
                                    ? `/coding-questions?company=${company.id}`
                                    : `/practice/${skill}`
                                }
                                className="st-link"
                              >
                                {SHORT_LABEL[skill]}
                              </Link>
                            ) : (
                              <span>{SHORT_LABEL[skill]}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    {showProgress && (
                      <div className="st-map-foot">
                        <div className="st-map-pct-row">
                          <span className="st-map-pct" aria-hidden="true">
                            {pctText}
                          </span>
                        </div>
                        <span className="st-map-bar">
                          <progress
                            className="st-map-prog"
                            value={step.percent}
                            max={100}
                            aria-label={`${step.name} progress`}
                            aria-valuetext={pctText}
                          />
                        </span>
                        {showAction && status === "current" && (
                          <Link to={`/practice/${step.next}`} className="st-map-action">
                            <span>Practise {SHORT_LABEL[step.next].toLowerCase()}</span>
                            <ArrowRight aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        {showProgress && (
          <p className="st-map-note">
            Ready means a last score of 3 out of 5 or better in every skill of that round. It is our
            practice estimate, not the company’s cut-off.
          </p>
        )}
      </div>
    </div>
  );
}
