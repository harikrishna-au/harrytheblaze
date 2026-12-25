import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ArrowRight, ArrowUp, Check, CheckCircle2, X, XCircle } from "lucide-react";
import type { SkillId } from "@/lib/companies";
import { SHORT_LABEL, type Question } from "./data";
import { typeOf, type Figure } from "./questionTypes";
import { SkillTile } from "./ui";
import "./question.css";

const LETTERS = "ABCDEFGH";
const DIRECTION: Record<string, number> = { Up: 0, Right: 90, Down: 180, Left: 270 };

/** The unknown in a figure. Shows the chosen option, then the right one after checking. */
function Slot({ value, right }: { value?: string; right: boolean }) {
  return (
    <span className={`st-slot${value ? " filled" : ""}${right ? " right" : ""}`}>
      <span aria-hidden="true">{value ?? "?"}</span>
      <span className="sr">blank</span>
    </span>
  );
}

export function FigureView({
  figure,
  value,
  right,
}: {
  figure: Figure;
  value?: string;
  right: boolean;
}) {
  const slot = <Slot value={value} right={right} />;
  switch (figure.kind) {
    // These two repeat what the prompt already says, so screen readers skip them.
    case "flow":
      return (
        <div className="st-fig st-flow" aria-hidden="true">
          {figure.steps.map((step, i) => (
            <span key={i} className="st-flow-step">
              {i > 0 && <ArrowRight />}
              {step === "?" ? slot : <span className="st-chip">{step}</span>}
            </span>
          ))}
        </div>
      );
    case "facts":
      return (
        <div className="st-fig st-facts" aria-hidden="true">
          {figure.items.map(([label, fact]) => (
            <span key={label} className="st-fact">
              <span className="st-small">{label}</span>
              {fact === "?" ? slot : <span className="st-fact-num">{fact}</span>}
            </span>
          ))}
        </div>
      );
    case "blank": {
      const [before, after] = figure.text.split("___");
      return (
        <p className="st-fig st-blank">
          {before}
          {slot}
          {after}
        </p>
      );
    }
    case "series":
      return (
        <p className="st-fig st-series">
          {figure.items.map((item, i) =>
            item === "?" ? (
              <span key={i}>{slot}</span>
            ) : (
              <span key={i} className="st-chip">
                {item}{" "}
              </span>
            ),
          )}
        </p>
      );
    case "cipher":
      return (
        <div className="st-fig st-cipher" aria-hidden="true">
          {[
            { from: figure.from, to: figure.to, cls: "" },
            {
              from: figure.word,
              to: value ?? "????",
              cls: value ? (right ? " right" : " picked") : " open",
            },
          ].map((row) => (
            <div key={row.from} className="st-cipher-row">
              {[...row.from].map((c, i) => (
                <span key={i} className="st-chip">
                  {c}
                </span>
              ))}
              <ArrowRight />
              {[...row.to].map((c, i) => (
                <span key={i} className={`st-chip out${row.cls}`}>
                  {c}
                </span>
              ))}
            </div>
          ))}
        </div>
      );
    case "clues":
      return (
        <ul className="st-fig st-clues">
          {figure.items.map((clue) => {
            const [label, text] = clue.includes(": ") ? clue.split(": ") : [null, clue];
            return (
              <li key={clue}>
                {label && <strong>{label}: </strong>}
                {text}
              </li>
            );
          })}
        </ul>
      );
    case "quote":
      return <blockquote className="st-fig st-quote">“{figure.text}”</blockquote>;
    case "memory":
      return (
        <p className="st-fig st-series">
          {figure.items.map((item, i) => (
            <span key={i} className="st-chip big">
              {item}{" "}
            </span>
          ))}
        </p>
      );
    case "turns":
      return (
        <div className="st-fig st-turns" aria-hidden="true">
          <span className="st-dial">
            {/* Points up until an option is chosen, then shows where that option ends. */}
            <ArrowUp
              className={value === undefined ? undefined : right ? "right" : "end"}
              style={{ rotate: `${DIRECTION[value ?? "Up"] ?? 0}deg` }}
            />
          </span>
          <ol>
            {figure.items.map((turn) => (
              <li key={turn}>{turn}</li>
            ))}
          </ol>
        </div>
      );
  }
}

export function CodeBox({ code }: { code: string }) {
  return (
    <pre className="st-codebox" tabIndex={0} aria-label="Code">
      <code>
        {code.split("\n").map((line, i) => (
          <span key={i} className="st-line">{`${line}\n`}</span>
        ))}
      </code>
    </pre>
  );
}

/** Options such as "Hash map — O(n) space" show the cost as a label of its own. */
export function OptionText({ text }: { text: string }) {
  const [main, cost] = text.split(" — ");
  if (!cost) return <span className="st-opt-text">{text}</span>;
  return (
    <span className="st-opt-text">
      {main}
      <span className="sr"> — </span>
      <span className="st-cost">{cost}</span>
    </span>
  );
}

/** One question of any type. Render it with key={question.id} so each one starts fresh. */
export function QuestionCard({
  question,
  skill,
  count,
  picked,
  onPick,
  checked = false,
  children,
}: {
  question: Question;
  skill: SkillId;
  /** For example "Question 1 of 10". */
  count: string;
  picked: number | null;
  onPick: (index: number) => void;
  /** The answer has been checked: show right and wrong, and lock the options. */
  checked?: boolean;
  /** Shown under the options, inside the card. */
  children?: ReactNode;
}) {
  const { type, ask, figure } = typeOf(question);
  const promptRef = useRef<HTMLParagraphElement>(null);
  const optionsRef = useRef<HTMLFieldSetElement>(null);
  const [remembered, setRemembered] = useState(figure?.kind !== "memory" || picked !== null);
  const showOptions = remembered || checked;

  // Each new question, and the hidden half of a memory question, is read from its text.
  useEffect(() => {
    const frame = requestAnimationFrame(() => promptRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [remembered]);

  // A to D or 1 to 4. Only while focus is inside the question, so it never clashes with other keys.
  const onKeyDown = (e: KeyboardEvent) => {
    if (checked || !showOptions || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const letter = LETTERS.indexOf(e.key.toUpperCase());
    const index = letter >= 0 ? letter : Number(e.key) - 1;
    const input = optionsRef.current?.querySelectorAll("input")[index];
    if (!input) return;
    e.preventDefault();
    onPick(index);
    input.focus();
  };

  const value = checked
    ? question.options[question.correctIndex]
    : picked === null
      ? undefined
      : question.options[picked];
  const short = question.options.every((o) => o.length <= 16);

  return (
    <div className={`st-q st-tile-${skill}`} onKeyDown={onKeyDown}>
      <div className="st-q-head">
        <SkillTile skill={skill} size="sm" />
        <p className="st-q-type">
          <span>{SHORT_LABEL[skill]}</span>
          <strong>{type}</strong>
        </p>
        <p className="st-q-count">{count}</p>
      </div>

      <div className="st-q-body">
        <p ref={promptRef} tabIndex={-1} className="st-prompt">
          {showOptions
            ? (ask ?? question.prompt)
            : "Read these numbers once. You will answer without looking back."}
        </p>

        {question.code && <CodeBox code={question.code} />}

        {figure && (figure.kind !== "memory" || !remembered || checked) && (
          <FigureView figure={figure} value={value} right={checked} />
        )}

        {showOptions ? (
          <fieldset ref={optionsRef} className={`st-choices st-opts${short ? " short" : ""}`}>
            <legend className="sr">Choose an answer</legend>
            {question.options.map((option, i) => {
              const right = checked && i === question.correctIndex;
              const wrong = checked && i === picked && !right;
              return (
                <label
                  key={i}
                  className={`st-choice st-opt${right ? " right" : wrong ? " wrong" : checked ? " rest" : ""}`}
                >
                  <input
                    type="radio"
                    name={`q-${question.id}`}
                    value={i}
                    checked={picked === i}
                    disabled={checked}
                    onChange={() => onPick(i)}
                  />
                  <span className="st-key" aria-hidden="true">
                    {right ? <Check /> : wrong ? <X /> : LETTERS[i]}
                  </span>
                  <OptionText text={option} />
                  {right && <b>Right</b>}
                  {wrong && <b>Wrong</b>}
                </label>
              );
            })}
          </fieldset>
        ) : (
          <button type="button" className="st-btn" onClick={() => setRemembered(true)}>
            Hide the numbers and answer
          </button>
        )}

        {children}
      </div>
    </div>
  );
}

/** Progress for a set, with the current question marked. */
export function QuestionProgress({
  index,
  answered,
  total,
}: {
  index: number;
  answered: number;
  total: number;
}) {
  return (
    <div className="st-q-progress" style={{ "--steps": total, "--at": index } as CSSProperties}>
      <progress
        className="st-progress seg"
        value={answered}
        max={total}
        aria-label={`${answered} of ${total} answered`}
      />
    </div>
  );
}

export function Feedback({ right, children }: { right: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // On phones the explanation opens below the fold, behind the button.
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, and React would call it as a cleanup.
    ref.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div ref={ref} role="status" className={`st-feedback st-tight ${right ? "good" : "bad"}`}>
      <p className={`st-feedback-head ${right ? "st-good" : "st-bad"}`}>
        {right ? <CheckCircle2 aria-hidden="true" /> : <XCircle aria-hidden="true" />}
        {right ? "Right." : "Wrong."}
      </p>
      <p>{children}</p>
    </div>
  );
}
