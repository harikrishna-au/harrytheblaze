import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, X } from "lucide-react";
import { track } from "@/lib/analytics";
import { todayISO, type SkillId } from "@/lib/companies";
import { SHORT_LABEL } from "./data";
import { CodeBox, FigureView, OptionText } from "./Question";
import { typeOf } from "./questionTypes";
import { dailyQuestion } from "./sets";
import { saveAnswers } from "./store";
import { SkillTile } from "./ui";

const KEY = "st_daily_v1";
const readPick = (day: string): number | null => {
  try {
    const k = JSON.parse(localStorage.getItem(KEY) ?? "null") as {
      day: string;
      pick: number;
    } | null;
    return k?.day === day ? k.pick : null;
  } catch {
    return null;
  }
};

/** One question a day from the skills given, answered right in the page. */
export function DailyQuestion({ skills }: { skills: readonly SkillId[] }) {
  const today = todayISO();
  const [pick, setPick] = useState(() => readPick(today));
  const { question, skill } = dailyQuestion(today, skills);
  const { ask, figure } = typeOf(question);
  const right = pick === question.correctIndex;

  // Opened from Home's card: go straight to it. The page itself always starts at the top.
  const { hash } = useLocation();
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (hash === "#daily-h") box.current?.scrollIntoView({ block: "center" });
  }, [hash]);

  const answer = (i: number) => {
    if (pick !== null) return;
    setPick(i);
    try {
      localStorage.setItem(KEY, JSON.stringify({ day: today, pick: i }));
    } catch {
      /* the answer still shows for this visit */
    }
    saveAnswers([{ id: question.id, right: i === question.correctIndex }]);
    track("daily_question", { skill, right: i === question.correctIndex });
  };

  return (
    <section ref={box} className={`st-daily st-tile-${skill}`} aria-labelledby="daily-h">
      <div className="st-daily-top">
        <SkillTile skill={skill} size="sm" />
        <h2 id="daily-h">Question of the day</h2>
        <span className="st-small">{SHORT_LABEL[skill]}</span>
      </div>
      <p className="st-daily-ask">{ask ?? question.prompt}</p>
      {question.code && <CodeBox code={question.code} />}
      {figure && (
        <FigureView
          figure={figure}
          value={pick !== null ? question.options[question.correctIndex] : undefined}
          right={pick !== null}
        />
      )}
      <div className="st-daily-options" role="group" aria-label="Choose an answer">
        {question.options.map((option, i) => {
          const state =
            pick === null
              ? ""
              : i === question.correctIndex
                ? "right"
                : i === pick
                  ? "wrong"
                  : "off";
          return (
            <button
              key={option}
              type="button"
              className={state}
              aria-disabled={pick !== null}
              onClick={() => answer(i)}
            >
              <span>
                <OptionText text={option} />
              </span>
              {state === "right" && <Check aria-label="Right answer" />}
              {state === "wrong" && <X aria-label="Your answer" />}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {pick !== null && (
          <div className="st-daily-why">
            <p>
              <strong>{right ? "Right." : "Not this time."}</strong> {question.explanation}
            </p>
            <p className="st-small">
              {right
                ? "Today counts as practised. A new one comes tomorrow."
                : "It is in your mistakes notebook."}{" "}
              <Link to={right ? `/practice/${skill}` : "/mistakes"} className="st-link">
                {right ? `More ${SHORT_LABEL[skill].toLowerCase()}` : "Open the notebook"}
              </Link>
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
