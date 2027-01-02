import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { SKILL_IDS, todayISO, type SkillId } from "@/lib/companies";
import { SHORT_LABEL, type Question } from "../data";
import { Feedback, QuestionCard, QuestionProgress } from "../Question";
import { AskUseful, mayAskUseful } from "../Ask";
import { OfferLine } from "../Offers";
import { Review } from "../Review";
import { findQuestion, nextSet, setsFor, type Placed } from "../sets";
import { saveAnswers, saveSet, useStudy } from "../store";
import { Back, Page, Ring } from "../ui";
import { NotFound } from "./Account";

const isSkillId = (value: string | undefined): value is SkillId =>
  Boolean(value && (SKILL_IDS as readonly string[]).includes(value));

/** One practice set of a skill. `?set=` picks it, otherwise the warm-up. */
export function Runner() {
  const { skill } = useParams();
  const [params] = useSearchParams();
  const { pass, sets } = useStudy();
  if (!isSkillId(skill)) return <NotFound />;
  const all = setsFor(skill);
  const id = params.get("set");
  const set = id ? all.find((x) => x.id === id) : all[0];
  if (!set) return <NotFound />;
  if (!set.free && !pass) return <Navigate to={`/practice/${skill}`} replace />;
  const next = nextSet(skill, { ...sets, [set.id]: { right: 1, total: 1 } }, !!pass);
  return (
    <Session
      key={set.id}
      name={set.title}
      back={{ to: `/practice/${skill}`, label: SHORT_LABEL[skill] }}
      items={set.questions.map((question) => ({ question, skill }))}
      onSave={(answers) => saveSet(skill, set.id, answers)}
      skill={skill}
      next={
        next.id !== set.id && !sets[next.id]
          ? { to: `/practice/${skill}/start?set=${next.id}`, label: next.title }
          : null
      }
    />
  );
}

/** Up to ten questions from the mistakes notebook. A right answer takes the question out of it. */
export function MistakesRunner() {
  const { missed } = useStudy();
  const [params] = useSearchParams();
  const only = params.get("skill");
  // Fixed when the session starts: the notebook changes as soon as it is saved.
  const [items] = useState(() =>
    missed
      .map(findQuestion)
      .filter((p): p is Placed => !!p && (!isSkillId(only ?? undefined) || p.skill === only))
      .slice(0, 10)
      .map(({ question, skill }) => ({ question, skill })),
  );
  if (!items.length) return <Navigate to="/mistakes" replace />;
  return (
    <Session
      name="Mistakes"
      back={{ to: "/mistakes", label: "Mistakes" }}
      items={items}
      onSave={(answers) => saveAnswers(answers, "mistakes")}
      notebook
    />
  );
}

interface SessionProps {
  name: string;
  back: { to: string; label: string };
  items: Array<{ question: Question; skill: SkillId }>;
  onSave: (answers: Array<{ id: string; right: boolean }>) => void;
  /** The skill the set belongs to. Mixed sessions have none. */
  skill?: SkillId;
  /** The next open set, offered at the end. */
  next?: { to: string; label: string } | null;
  notebook?: boolean;
}

function Session({ name, back, items, onSave, skill: setSkill, next, notebook }: SessionProps) {
  const nav = useNavigate();
  const state = useStudy();
  const questions = items.map((x) => x.question);
  const label = back.label;

  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [asking] = useState(mayAskUseful);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  const restart = () => {
    setIndex(0);
    setPicked(null);
    setChecked(false);
    setAnswers([]);
    setFinished(false);
    window.scrollTo(0, 0);
  };

  if (finished) {
    const rightCount = questions.filter((q, i) => answers[i] === q.correctIndex).length;
    const missed = questions.length - rightCount;

    return (
      <Page title={`${name} result`}>
        <div className="st-stack">
          <Back to={back.to}>{label}</Back>
          <section className="st-result-hero" aria-label="Practice result">
            <Ring
              value={rightCount}
              max={questions.length}
              display={`${rightCount}/${questions.length}`}
              sub="right"
              tone={rightCount === questions.length ? "good" : "main"}
              size="lg"
              label={`${name} score`}
              valueText={`${rightCount} of ${questions.length} right`}
            />
            <div className="st-result-text">
              <p className="st-eyebrow">{notebook ? "Mistakes practised" : `${label}: ${name}`}</p>
              <h1>
                {rightCount} of {questions.length} right
              </h1>
              <p className="st-sub">
                {notebook
                  ? missed === 0
                    ? "All of these are out of your notebook now."
                    : `${rightCount} out of your notebook, ${missed} still in it for another day.`
                  : missed === 0
                    ? "You got every question right. Your score is saved."
                    : `Your score is saved, and ${missed === 1 ? "the question you missed is" : `the ${missed} you missed are`} in your mistakes notebook.`}
              </p>
            </div>
          </section>
        </div>

        <section className="st-card focus st-stack" aria-labelledby="next-step-h">
          <div className="st-tight">
            <h2 id="next-step-h">Next step</h2>
            <p className="st-sub">
              {state.planDone.includes(todayISO())
                ? "Today’s task is done. Home shows what comes next."
                : "Go back to Home for today’s task."}
            </p>
          </div>
          <div className="st-actions">
            {next ? (
              <>
                <Link to={next.to} className="st-btn main">
                  Next set: {next.label}
                </Link>
                <Link to="/today" className="st-btn">
                  Back to Home
                </Link>
              </>
            ) : (
              <Link to="/today" className="st-btn main">
                Back to Home
              </Link>
            )}
            {setSkill === "reasoning" && rightCount * 2 < questions.length && (
              <Link to="/practice/reasoning" className="st-btn">
                Learn the five types
              </Link>
            )}
            <button type="button" className="st-link" onClick={restart}>
              Practise again
            </button>
          </div>
        </section>

        {/* One of the two, never both. */}
        {asking ? (
          <AskUseful about={`${label} practice`} />
        ) : (
          setSkill && <OfferLine skill={setSkill} />
        )}

        <section className="st-stack" aria-labelledby="review-h">
          <h2 id="review-h">Review your answers</h2>
          <Review items={items.map((x, i) => ({ ...x, chosen: answers[i] }))} />
        </section>
      </Page>
    );
  }

  const { question: current, skill } = items[index];

  const isRight = checked && picked === current.correctIndex;
  const hasAnsweredAny = answers.length > 0;
  const isLast = index + 1 >= questions.length;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!checked) {
      if (picked === null) return;
      setChecked(true);
      setAnswers((prev) => [...prev, picked]);
      submitRef.current?.focus({ preventScroll: true });
      return;
    }

    if (isLast) {
      onSave(questions.map((q, i) => ({ id: q.id, right: answers[i] === q.correctIndex })));
      setFinished(true);
      window.scrollTo(0, 0);
      return;
    }

    setIndex((n) => n + 1);
    setPicked(null);
    setChecked(false);
    window.scrollTo(0, 0);
  };

  return (
    <Page title={`${name} · Question ${index + 1} of ${questions.length}`}>
      <div className="st-stack">
        <div className="st-split">
          {hasAnsweredAny ? (
            <button
              type="button"
              className="st-back"
              onClick={() => dialogRef.current?.showModal()}
            >
              <ChevronLeft aria-hidden="true" /> {label}
            </button>
          ) : (
            <Back to={back.to}>{label}</Back>
          )}
        </div>

        <h1 className="sr">
          {label}: {name}
        </h1>
        <QuestionProgress index={index} answered={answers.length} total={questions.length} />
      </div>

      <form className="st-stack-lg" onSubmit={onSubmit}>
        <QuestionCard
          key={current.id}
          question={current}
          skill={skill}
          count={`Question ${index + 1} of ${questions.length}`}
          picked={picked}
          onPick={setPicked}
          checked={checked}
        >
          {checked && <Feedback right={isRight}>{current.explanation}</Feedback>}
        </QuestionCard>

        <div className="st-q-actions">
          {/* One button for both steps, so the keyboard keeps its place. */}
          <button
            ref={submitRef}
            type="submit"
            className="st-btn main"
            disabled={!checked && picked === null}
          >
            {!checked ? "Check answer" : isLast ? "See results" : "Next question"}
          </button>
          <p className="st-q-hint">Keys A to D choose, Enter continues</p>
        </div>
      </form>

      <dialog ref={dialogRef} className="st-dialog" aria-labelledby="leave-runner-h">
        <div className="st-stack">
          <div className="st-tight">
            <h1 id="leave-runner-h">Leave this practice set?</h1>
            <p className="st-sub">
              You have answered {answers.length} of {questions.length}. Your score is only saved
              when you finish the set.
            </p>
          </div>
          <div className="st-actions">
            <button type="button" className="st-btn" onClick={() => dialogRef.current?.close()}>
              Keep going
            </button>
            <button
              type="button"
              className="st-link"
              onClick={() => {
                dialogRef.current?.close();
                nav(back.to);
              }}
            >
              Leave
            </button>
          </div>
        </div>
      </dialog>
    </Page>
  );
}
