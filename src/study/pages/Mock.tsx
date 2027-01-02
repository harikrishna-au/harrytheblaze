import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Clock } from "lucide-react";
import { track } from "@/lib/analytics";
import { GENERAL, SKILLS, getCompany, type Company } from "@/lib/companies";
import { SHORT_LABEL } from "../data";
import {
  SECONDS_EACH,
  buildMock,
  clock,
  mockScore,
  mockSkills,
  perSection,
  type MockItem,
} from "../mockTest";
import { QuestionCard, QuestionProgress } from "../Question";
import { Review } from "../Review";
import { Short } from "../Short";
import { saveMock, useStudy } from "../store";
import { Page, PageHeader, Ring, RowLink, ScoreBar, SkillTile, niceDate } from "../ui";
import { NotFound } from "./Account";

/** A timed mock for one company: what is in it, the questions against the clock, then a score by section. */
export function MockTest() {
  const { company: id } = useParams();
  const company = getCompany(id);
  if (!company) return <NotFound />;
  return <Mock key={company.id} company={company} />;
}

const nameOf = (company: Company) =>
  company.id === GENERAL.id ? "Campus mock test" : `${company.name}-style mock test`;

function Mock({ company }: { company: Company }) {
  const { pass, mocks } = useStudy();
  const [items, setItems] = useState<MockItem[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, number> | null>(null);
  const skills = mockSkills(company);
  const each = perSection(!!pass);
  const total = skills.length * each;
  const last = mocks[company.id];
  const title = nameOf(company);

  const start = () => {
    setAnswers(null);
    setItems(buildMock(company, !!pass));
    track("mock_started", { company: company.id, questions: total });
    window.scrollTo(0, 0);
  };

  if (items && answers)
    return <Result company={company} items={items} answers={answers} onAgain={start} />;
  if (items)
    return (
      <Sitting
        title={title}
        items={items}
        onLeave={() => setItems(null)}
        onDone={(given) => {
          const sections = mockScore(items, given);
          saveMock(
            company.id,
            sections,
            items.map(({ question: q }) => ({ id: q.id, right: given[q.id] === q.correctIndex })),
          );
          track("mock_finished", {
            company: company.id,
            right: sections.reduce((n, x) => n + x.right, 0),
            total: items.length,
          });
          setAnswers(given);
          window.scrollTo(0, 0);
        }}
      />
    );

  return (
    <Page title={title} narrow>
      <PageHeader
        back={{ to: "/today", label: "Home" }}
        title={title}
        sub={
          skills.length
            ? `${total} questions in ${(total * SECONDS_EACH) / 60} minutes, with a score for each section.`
            : "The rounds you added for this company have no written test, so there is no mock for them."
        }
      />
      {skills.length ? (
        <>
          <ul className="st-list">
            {skills.map((s) => (
              <li key={s} className="st-row">
                <SkillTile skill={s} size="sm" />
                <span className="st-row-main">
                  <span className="st-row-t">{SKILLS[s].label}</span>
                </span>
                <span className="st-row-end">{each} questions</span>
              </li>
            ))}
          </ul>
          <p className="st-small">
            These are our own questions on the skills commonly reported for{" "}
            {company.id === GENERAL.id ? "campus drives" : company.name}. They are not past papers,
            and the real test can differ in length and timing.
          </p>
          {last && (
            <p className="st-note">
              Last time: {last.right} of {last.total} on {niceDate(last.at)}.
            </p>
          )}
          <button type="button" className="st-btn main wide" onClick={start}>
            Start the mock
          </button>
          {!pass && (
            <p className="st-small">
              With a pass: {perSection(true)} questions in each section, including exam-style ones.{" "}
              <Link
                to={`/pass?return_to=${encodeURIComponent(`/mock/${company.id}`)}`}
                className="st-link"
              >
                View passes
              </Link>
            </p>
          )}
        </>
      ) : (
        <Link to="/practice" className="st-btn main">
          Go to practice
        </Link>
      )}
    </Page>
  );
}

function Sitting({
  title,
  items,
  onDone,
  onLeave,
}: {
  title: string;
  items: MockItem[];
  onDone: (answers: Record<string, number>) => void;
  onLeave: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  // A fixed end, so a phone that slept or a throttled tab still shows the true time.
  const [end] = useState(() => Date.now() + items.length * SECONDS_EACH * 1000);
  const [left, setLeft] = useState(items.length * SECONDS_EACH);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone(answers);
  };
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [end]);
  useEffect(() => {
    if (left === 0) finish();
    // Only time running out ends it here. `finish` reads the answers of this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const { question, skill } = items[index];
  const picked = answers[question.id] ?? null;
  const isLast = index + 1 === items.length;
  const unanswered = items.length - Object.keys(answers).length;
  const go = (to: number) => {
    setIndex(to);
    window.scrollTo(0, 0);
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isLast) go(index + 1);
    else if (unanswered) dialogRef.current?.showModal();
    else finish();
  };

  return (
    <Page title={`${title} · Question ${index + 1} of ${items.length}`}>
      <div className="st-stack">
        <h1 className="sr">{title}</h1>
        <div className="st-split">
          <button type="button" className="st-link" onClick={() => dialogRef.current?.showModal()}>
            End test
          </button>
          <p className={`mk-clock${left <= 60 ? " low" : ""}`}>
            <Clock aria-hidden="true" />
            <span className="sr">Time left </span>
            {clock(left)}
          </p>
        </div>
        {/* Read out twice only, never every second. */}
        <p className="sr" role="status">
          {left <= 60 ? "One minute left" : left <= 300 ? "Five minutes left" : ""}
        </p>
        <QuestionProgress
          index={index}
          answered={Object.keys(answers).length}
          total={items.length}
        />
      </div>

      <form className="st-stack-lg" onSubmit={onSubmit}>
        <QuestionCard
          key={question.id}
          question={question}
          skill={skill}
          count={`Question ${index + 1} of ${items.length}`}
          picked={picked}
          onPick={(i) => setAnswers((all) => ({ ...all, [question.id]: i }))}
        />
        <div className="st-q-actions">
          {index > 0 && (
            <button type="button" className="st-btn" onClick={() => go(index - 1)}>
              Previous
            </button>
          )}
          <button type="submit" className="st-btn main">
            {isLast ? "Finish test" : picked === null ? "Skip for now" : "Next question"}
          </button>
        </div>
      </form>

      <dialog ref={dialogRef} className="st-dialog" aria-labelledby="end-mock-h">
        <div className="st-stack">
          <div className="st-tight">
            <h1 id="end-mock-h">End the test now?</h1>
            <p className="st-sub">
              {unanswered
                ? `${unanswered} ${unanswered === 1 ? "question has" : "questions have"} no answer yet.`
                : "You have answered every question."}
            </p>
          </div>
          <div className="st-actions">
            <button type="button" className="st-btn" onClick={() => dialogRef.current?.close()}>
              Keep going
            </button>
            {unanswered < items.length && (
              <button
                type="button"
                className="st-btn"
                onClick={() => {
                  dialogRef.current?.close();
                  finish();
                }}
              >
                See my score
              </button>
            )}
            <button
              type="button"
              className="st-link"
              onClick={() => {
                dialogRef.current?.close();
                onLeave();
              }}
            >
              Leave without saving
            </button>
          </div>
        </div>
      </dialog>
    </Page>
  );
}

function Result({
  company,
  items,
  answers,
  onAgain,
}: {
  company: Company;
  items: MockItem[];
  answers: Record<string, number>;
  onAgain: () => void;
}) {
  const nav = useNavigate();
  const sections = mockScore(items, answers);
  const right = sections.reduce((n, x) => n + x.right, 0);
  const weakest = [...sections].sort((a, b) => a.right / a.total - b.right / b.total)[0];
  const missed = items
    .map((x) => ({ ...x, chosen: answers[x.question.id] as number | undefined }))
    .filter((x) => x.chosen !== x.question.correctIndex);

  return (
    <Page title={`${nameOf(company)} result`}>
      <section className="st-result-hero" aria-label="Mock test result">
        <Ring
          value={right}
          max={items.length}
          display={`${right}/${items.length}`}
          sub="right"
          tone={right === items.length ? "good" : "main"}
          size="lg"
          label="Mock test score"
          valueText={`${right} of ${items.length} right`}
        />
        <div className="st-result-text">
          <p className="st-eyebrow">{nameOf(company)}</p>
          <h1>
            {right} of {items.length} right
          </h1>
          <p className="st-sub">
            {missed.length
              ? "Your score is saved, and what you missed is in your mistakes notebook."
              : "Every answer was right. Your score is saved."}{" "}
            This is a practice score, not the company’s cut-off.
          </p>
        </div>
      </section>

      <section className="st-card focus st-stack" aria-labelledby="mock-next-h">
        <h2 id="mock-next-h">
          {missed.length
            ? `Work on ${SHORT_LABEL[weakest.skill].toLowerCase()} next`
            : "Ready for the next step"}
        </h2>
        <div className="st-actions">
          <button
            type="button"
            className="st-btn main"
            onClick={() => nav(missed.length ? `/practice/${weakest.skill}` : "/today")}
          >
            {missed.length
              ? `Practise ${SHORT_LABEL[weakest.skill].toLowerCase()}`
              : "Back to Home"}
          </button>
          <button type="button" className="st-btn" onClick={onAgain}>
            Take another mock
          </button>
          {missed.length > 0 && (
            <Link to="/today" className="st-link">
              Back to Home
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="mock-sections-h">
        <h2 id="mock-sections-h">Score by section</h2>
        <ul className="st-list">
          {sections.map((x) => (
            <li key={x.skill}>
              <RowLink
                to={`/practice/${x.skill}`}
                lead={<SkillTile skill={x.skill} size="sm" />}
                title={SKILLS[x.skill].label}
                sub={
                  <ScoreBar
                    value={x.right}
                    max={x.total}
                    label={`${SKILLS[x.skill].label}: ${x.right} of ${x.total}`}
                  />
                }
                end={`${x.right} of ${x.total}`}
              />
            </li>
          ))}
        </ul>
      </section>

      {missed.length > 0 && (
        <section className="st-stack" aria-labelledby="mock-missed-h">
          <h2 id="mock-missed-h">What you missed, explained</h2>
          <Short items={missed} n={3} what="questions">
            {(shown) => <Review items={shown} />}
          </Short>
        </section>
      )}
    </Page>
  );
}
