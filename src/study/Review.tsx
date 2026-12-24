import { useRef } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import type { SkillId } from "@/lib/companies";
import { SHORT_LABEL, type Question } from "./data";
import { CodeBox, FigureView, OptionText } from "./Question";
import { typeOf } from "./questionTypes";
import "./review.css";

export interface ReviewItem {
  question: Question;
  skill: SkillId;
  chosen: number | undefined;
}

/** Every answer after a set: a strip to jump by number, then one card each. Wrong answers start open. */
export function Review({ items }: { items: ReviewItem[] }) {
  const cards = useRef<(HTMLDetailsElement | null)[]>([]);

  const jump = (i: number) => {
    const card = cards.current[i];
    if (!card) return;
    card.open = true;
    card.querySelector("summary")?.focus({ preventScroll: true });
    card.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  return (
    <div className="st-stack">
      <ol className="st-rev-strip">
        {items.map(({ question, chosen }, i) => {
          const right = chosen === question.correctIndex;
          return (
            <li key={question.id}>
              <button type="button" className={right ? "right" : "wrong"} onClick={() => jump(i)}>
                <span className="sr">Question </span>
                {i + 1}
                {right ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
                <span className="sr">{right ? ", right" : ", wrong"}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <ol className="st-rev-list">
        {items.map(({ question, skill, chosen }, i) => {
          const right = chosen === question.correctIndex;
          const { type, ask, figure } = typeOf(question);
          const answer = question.options[question.correctIndex];
          return (
            <li key={question.id}>
              <details
                ref={(el) => {
                  cards.current[i] = el;
                }}
                className={`st-rev st-tile-${skill}`}
                open={!right}
              >
                <summary>
                  <span className={`st-rev-mark ${right ? "right" : "wrong"}`}>
                    {right ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
                    <span className="sr">{right ? "Right. " : "Wrong. "}</span>
                  </span>
                  <span className="st-rev-title">
                    <span className="st-rev-type">
                      {i + 1}. {SHORT_LABEL[skill]} · {type}
                    </span>
                    <span className="st-rev-ask">{ask ?? question.prompt}</span>
                  </span>
                  <ChevronDown className="st-rev-chev" aria-hidden="true" />
                </summary>

                <div className="st-rev-body">
                  {question.code && <CodeBox code={question.code} />}
                  {figure && <FigureView figure={figure} value={answer} right />}
                  <dl className="st-rev-answers">
                    {!right && (
                      <div className="wrong">
                        <dt>Your answer</dt>
                        <dd>
                          {chosen === undefined ? (
                            "No answer"
                          ) : (
                            <OptionText text={question.options[chosen]} />
                          )}
                        </dd>
                      </div>
                    )}
                    <div className="right">
                      <dt>{right ? "Your answer, right" : "Right answer"}</dt>
                      <dd>
                        <OptionText text={answer} />
                      </dd>
                    </div>
                  </dl>
                  <div className="st-rev-why">
                    <p className="st-rev-why-h">Why</p>
                    <p>{question.explanation}</p>
                  </div>
                </div>
              </details>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
