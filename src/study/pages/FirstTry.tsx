import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { track } from "@/lib/analytics";
import { COMPANIES, GENERAL, getCompany, type Company } from "@/lib/companies";
import { rememberTarget } from "@/lib/targetCompany";
import { Feedback, QuestionCard, QuestionProgress } from "../Question";
import { Review } from "../Review";
import { tryQuestions } from "../sets";
import { saveTry, switchCompany, useStudy } from "../store";
import { Back, CompanyTile, Page, Ring } from "../ui";

/** Three free questions for one company, no account. The first thing to do after a reel or a job page. */
export function FirstTry() {
  const { company: id } = useParams();
  const company = getCompany(id);
  if (!company || !(COMPANIES.includes(company) || company === GENERAL))
    return <Navigate to="/check" replace />;
  return <Try key={company.id} company={company} />;
}

function Try({ company }: { company: Company }) {
  const { user, setupDone, company: mine } = useStudy();
  const [params] = useSearchParams();
  const job = params.get("job");
  const back = job
    ? { to: `/placement/${encodeURIComponent(job)}`, label: "The job" }
    : company === GENERAL
      ? { to: "/", label: "Back" }
      : { to: `/companies/${company.id}`, label: company.name };
  const [items] = useState(() => tryQuestions(company));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const submit = useRef<HTMLButtonElement>(null);
  const total = items.length;

  if (finished) {
    const right = items.filter((x, i) => answers[i] === x.question.correctIndex).length;
    const setup = `/setup?company=${company.id}&return_to=%2Ftoday`;
    return (
      <Page title={`Your ${company.name} try`}>
        <section className="st-result-hero" aria-label="Result">
          <Ring
            value={right}
            max={total}
            display={`${right}/${total}`}
            sub="right"
            tone={right === total ? "good" : "main"}
            size="lg"
            label="Score"
            valueText={`${right} of ${total} right`}
          />
          <div className="st-result-text">
            <p className="st-eyebrow">{company.name} · first try</p>
            <h1>
              {right === total ? "All right!" : right === 0 ? "Good start" : `${right} of ${total}`}
            </h1>
            <p className="st-sub">
              That was one question from {total} of the skills {company.name} tests. Three questions
              are only a taste, not your level.
            </p>
          </div>
        </section>

        <section className="st-card focus st-stack" aria-labelledby="keep-h">
          <div className="st-tight">
            <h2 id="keep-h">
              {user && setupDone && mine === company.id
                ? "Your plan is waiting"
                : `Get your ${company.name} plan`}
            </h2>
            <p className="st-sub">
              {user && setupDone && mine === company.id
                ? "Today’s steps are on Home."
                : "Three small steps a day until your test, with Guruji telling you what to do next. Free."}
            </p>
          </div>
          <div className="st-actions">
            {!user ? (
              <>
                <Link
                  to={`/signup?return_to=${encodeURIComponent(setup)}`}
                  className="st-btn main wide"
                >
                  Save this and get my plan
                </Link>
                <Link
                  to={`/login?mode=sign-in&return_to=${encodeURIComponent(setup)}`}
                  className="st-action-link"
                >
                  I have an account
                </Link>
              </>
            ) : !setupDone ? (
              <Link to={setup} className="st-btn main wide">
                Get my plan
              </Link>
            ) : (
              <Link
                to="/today"
                className="st-btn main wide"
                onClick={() => switchCompany(company.id)}
              >
                {mine === company.id ? "Go to Home" : `Add ${company.name} to my companies`}
              </Link>
            )}
          </div>
        </section>

        <section className="st-stack" aria-labelledby="why-h">
          <h2 id="why-h">Your answers</h2>
          <Review items={items.map((x, i) => ({ ...x, chosen: answers[i] }))} />
        </section>
      </Page>
    );
  }

  const { question, skill } = items[index];
  const last = index + 1 >= total;
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!checked) {
      if (picked === null) return;
      if (index === 0) {
        rememberTarget(company.id);
        track("try_started", { company: company.id, from_job: !!job });
      }
      setChecked(true);
      setAnswers((a) => [...a, picked]);
      submit.current?.focus({ preventScroll: true });
      return;
    }
    if (last) {
      const result = items.map((x, i) => ({
        id: x.question.id,
        right: answers[i] === x.question.correctIndex,
      }));
      saveTry(company.id, result);
      track("try_finished", { company: company.id, right: result.filter((x) => x.right).length });
      setFinished(true);
    } else {
      setIndex((n) => n + 1);
      setPicked(null);
      setChecked(false);
    }
    window.scrollTo(0, 0);
  };

  return (
    <Page title={`Try ${company.name} · Question ${index + 1} of ${total}`}>
      <div className="st-stack">
        <div className="st-split">
          <Back to={back.to}>{back.label}</Back>
          <span className="ft-co">
            <CompanyTile name={company.name} id={company.id} size="sm" /> {company.name}
          </span>
        </div>
        <h1 className="sr">Three questions for {company.name}</h1>
        <QuestionProgress index={index} answered={answers.length} total={total} />
      </div>
      <form className="st-stack-lg" onSubmit={onSubmit}>
        <QuestionCard
          key={question.id}
          question={question}
          skill={skill}
          count={`Question ${index + 1} of ${total}`}
          picked={picked}
          onPick={setPicked}
          checked={checked}
        >
          {checked && (
            <Feedback right={picked === question.correctIndex}>{question.explanation}</Feedback>
          )}
        </QuestionCard>
        <div className="st-q-actions">
          <button
            ref={submit}
            type="submit"
            className="st-btn main"
            disabled={!checked && picked === null}
          >
            {!checked ? "Check answer" : last ? "See my score" : "Next question"}
          </button>
          <p className="st-q-hint">Keys A to D choose, Enter continues</p>
        </div>
      </form>
    </Page>
  );
}
