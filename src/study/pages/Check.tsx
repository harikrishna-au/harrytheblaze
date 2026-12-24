import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import {
  buildPlan,
  COMPANIES,
  SKILLS,
  SKILL_IDS,
  getCompany,
  todayISO,
  type Company,
  type Ratings,
} from "@/lib/companies";
import { SHORT_LABEL } from "../data";
import {
  DIAGNOSTIC_QUESTIONS,
  evaluateDiagnostic,
  type DiagnosticRecord,
} from "@/pages/plan/diagnostic";
import { track } from "@/lib/analytics";
import { readTarget, rememberTarget } from "@/lib/targetCompany";
import { QuestionCard, QuestionProgress } from "../Question";
import { Review } from "../Review";
import { planEnd, taskFor, saveCheck, targetCompany, useStudy } from "../store";
import { Back, CompanyTile, Page, PageHeader, Ring, RowLink, ScoreBar, SkillTile } from "../ui";

type Step = "company" | "questions" | "result";

interface CheckOutcome {
  company: Company;
  ratings: Ratings;
  diagnostic: DiagnosticRecord;
}

export function Check() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const state = useStudy();

  const paramId = params.get("company") ?? undefined;
  const initialCompany = getCompany(paramId) ?? targetCompany(state) ?? readTarget() ?? null;

  const [companyId, setCompanyId] = useState<string>(initialCompany?.id ?? "");
  const [step, setStep] = useState<Step>(initialCompany ? "questions" : "company");
  const [companyError, setCompanyError] = useState("");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);

  const startedAt = useRef(Date.now());
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const fromUrl = getCompany(paramId);
    if (fromUrl) {
      rememberTarget(fromUrl.id);
      setCompanyId(fromUrl.id);
      setStep((prev) => (prev === "company" ? "questions" : prev));
    }
  }, [paramId]);

  const selectedCompany = getCompany(companyId) ?? null;
  const backPath = state.user ? (state.setupDone ? "/today" : "/setup") : "/";
  const backLabel = state.user ? (state.setupDone ? "Home" : "Setup") : "Back";
  const answeredCount = Object.keys(answers).length;

  const retake = () => {
    setIndex(0);
    setAnswers({});
    setOutcome(null);
    startedAt.current = Date.now();
    setStep(selectedCompany ? "questions" : "company");
    window.scrollTo(0, 0);
  };

  if (step === "company" || !selectedCompany) {
    const unknownParam = Boolean(paramId && !getCompany(paramId));

    const onPickCompany = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const chosen = getCompany(companyId);
      if (!chosen) {
        setCompanyError("Choose a company to start.");
        return;
      }
      setCompanyError("");
      rememberTarget(chosen.id);
      startedAt.current = Date.now();
      setStep("questions");
      window.scrollTo(0, 0);
    };

    return (
      <Page title="Readiness check">
        <PageHeader
          back={{ to: backPath, label: backLabel }}
          title="5-minute readiness check"
          sub={`${DIAGNOSTIC_QUESTIONS.length} short questions across all six placement skills. Answers and explanations are shown at the end.`}
        />

        <form className="st-stack" onSubmit={onPickCompany} noValidate>
          {unknownParam && (
            <p className="st-note">
              We did not recognise that company link. Pick one below to start.
            </p>
          )}

          <fieldset className="st-choices two">
            <legend className="st-label">Which company are you preparing for?</legend>
            {COMPANIES.map((c) => (
              <label key={c.id} className="st-choice">
                <input
                  type="radio"
                  name="company"
                  value={c.id}
                  checked={companyId === c.id}
                  onChange={() => {
                    setCompanyId(c.id);
                    setCompanyError("");
                  }}
                />
                <CompanyTile name={c.name} id={c.id} size="sm" />
                <span>{c.name}</span>
              </label>
            ))}
          </fieldset>

          {companyError && (
            <p role="alert" className="st-err">
              {companyError}
            </p>
          )}

          <div className="st-actions">
            <button type="submit" className="st-btn main">
              {answeredCount > 0 ? "Continue check" : "Start check"}
            </button>
          </div>
        </form>
      </Page>
    );
  }

  if (step === "result" && outcome) {
    const { company, ratings, diagnostic } = outcome;
    const total = DIAGNOSTIC_QUESTIONS.length;
    const totalRight = DIAGNOSTIC_QUESTIONS.reduce(
      (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
      0,
    );

    const orderedSkills = [...SKILL_IDS].sort(
      (a, b) =>
        (company.weight[b] ?? 1) - (company.weight[a] ?? 1) ||
        SKILL_IDS.indexOf(a) - SKILL_IDS.indexOf(b),
    );

    const weakest = [...SKILL_IDS].sort(
      (a, b) =>
        (company.weight[b] ?? 1) * (5 - ratings[b]) - (company.weight[a] ?? 1) * (5 - ratings[a]),
    )[0];

    const today = buildPlan(company, ratings, state.planStart, planEnd(state)).find(
      (d) => d.date === todayISO(),
    );
    const firstSkill = today?.skill ?? weakest;
    const firstTask = taskFor(firstSkill, SHORT_LABEL[firstSkill]);

    return (
      <Page title={`Readiness check result · ${company.name}`}>
        <section className="st-result-hero" aria-label="Readiness check result">
          <Ring
            value={diagnostic.baselineReadiness}
            max={100}
            display={`${diagnostic.baselineReadiness}`}
            sub="/ 100"
            tone={diagnostic.baselineReadiness >= 75 ? "good" : "main"}
            size="lg"
            label={`Estimated readiness for ${company.name}`}
            valueText={`${diagnostic.baselineReadiness} out of 100`}
          />
          <div className="st-result-text">
            <p className="st-eyebrow">Readiness check · {company.name}</p>
            <h1>
              {totalRight} of {total} right
            </h1>
            <p className="st-sub">
              Estimated readiness for {company.name}: {diagnostic.baselineReadiness} out of 100.
            </p>
          </div>
        </section>

        <section className="st-card focus st-stack" aria-labelledby="check-next-h">
          {!state.user ? (
            <>
              <div className="st-tight">
                <h2 id="check-next-h">Save this result</h2>
                <p className="st-sub">
                  Keep your scores and get a day-by-day practice plan for {company.name}.
                </p>
              </div>
              <div className="st-actions">
                <Link to="/signup?return_to=%2Ftoday" className="st-btn main">
                  Create a free account to save this
                </Link>
                <Link to="/login?return_to=%2Ftoday" className="st-action-link">
                  Sign in
                </Link>
              </div>
            </>
          ) : !state.setupDone ? (
            <>
              <div className="st-tight">
                <h2 id="check-next-h">Finish setting up your plan</h2>
                <p className="st-sub">
                  Add your drive date for {company.name} so we can schedule your daily tasks.
                </p>
              </div>
              <div className="st-actions">
                <Link to="/setup?return_to=%2Ftoday" className="st-btn main">
                  Continue setup
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="st-tight">
                <h2 id="check-next-h">Start with {SHORT_LABEL[firstSkill].toLowerCase()}</h2>
                <p className="st-sub">
                  Saved to your account. Your daily plan for {company.name} now focuses on your
                  gaps.
                </p>
              </div>
              <div className="st-actions">
                <Link to={firstTask.to} className="st-btn main">
                  {firstTask.action}
                </Link>
                <Link to="/today" className="st-btn">
                  Go to home
                </Link>
                <Link to="/plan" className="st-btn">
                  See your plan
                </Link>
              </div>
            </>
          )}
        </section>

        <section aria-labelledby="breakdown-h">
          <h2 id="breakdown-h">Score by skill</h2>
          <ul className="st-list">
            {orderedSkills.map((skill) => {
              const { right, total: skillTotal } = diagnostic.perSkillCorrect[skill];
              const summary = `${right} of ${skillTotal} right`;
              const bar = (
                <span style={{ display: "block", marginTop: 6 }}>
                  <ScoreBar
                    value={right}
                    max={skillTotal}
                    label={`${SKILLS[skill].label}: ${summary}`}
                  />
                </span>
              );
              return (
                <li key={skill}>
                  {state.user && state.setupDone ? (
                    <RowLink
                      to={`/practice/${skill}`}
                      lead={<SkillTile skill={skill} size="sm" />}
                      title={SKILLS[skill].label}
                      sub={bar}
                      end={summary}
                    />
                  ) : (
                    <div className="st-row">
                      <SkillTile skill={skill} size="sm" />
                      <span className="st-row-main">
                        <span className="st-row-t">{SKILLS[skill].label}</span>
                        {bar}
                      </span>
                      <span className="st-row-end">{summary}</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="st-stack" aria-labelledby="answers-h">
          <h2 id="answers-h">Answers and explanations</h2>
          <Review
            items={DIAGNOSTIC_QUESTIONS.map((question) => ({
              question,
              skill: question.skill,
              chosen: answers[question.id],
            }))}
          />
        </section>

        <div className="st-actions">
          <button type="button" className="st-btn" onClick={retake}>
            Take check again
          </button>
        </div>
      </Page>
    );
  }

  const total = DIAGNOSTIC_QUESTIONS.length;
  const current = DIAGNOSTIC_QUESTIONS[index] ?? DIAGNOSTIC_QUESTIONS[0];
  if (!current) {
    return (
      <Page title="Readiness check">
        <PageHeader
          back={{ to: backPath, label: backLabel }}
          title="5-minute readiness check"
          sub="No readiness check questions are available right now."
        />
      </Page>
    );
  }

  const picked = answers[current.id];
  const isLast = index + 1 >= total;

  const onNext = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (typeof picked !== "number") return;
    if (index === 0) track("diagnostic_started", { company: selectedCompany.id });

    if (!isLast) {
      setIndex((n) => n + 1);
      window.scrollTo(0, 0);
      return;
    }

    const elapsedSeconds = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
    const { ratings, diagnostic } = evaluateDiagnostic(selectedCompany, answers, elapsedSeconds);
    rememberTarget(selectedCompany.id);

    saveCheck(selectedCompany.id, ratings, diagnostic);
    track("diagnostic_completed", {
      company: selectedCompany.id,
      baseline_score: diagnostic.baselineReadiness,
      accuracy: diagnostic.overallAccuracy,
    });

    setOutcome({ company: selectedCompany, ratings, diagnostic });
    setStep("result");
    window.scrollTo(0, 0);
  };

  return (
    <Page title={`Readiness check · Question ${index + 1} of ${total}`}>
      <div className="st-stack">
        <div className="st-split">
          {answeredCount > 0 ? (
            <button
              type="button"
              className="st-back"
              onClick={() => dialogRef.current?.showModal()}
            >
              <ChevronLeft aria-hidden="true" /> {backLabel}
            </button>
          ) : (
            <Back to={backPath}>{backLabel}</Back>
          )}
          <div className="st-actions">
            <span className="st-small">{selectedCompany.name}</span>
            <button type="button" className="st-link st-small" onClick={() => setStep("company")}>
              Change
            </button>
          </div>
        </div>

        <div className="st-tight">
          <h1 className="sr">Readiness check for {selectedCompany.name}</h1>
          <QuestionProgress index={index} answered={answeredCount} total={total} />
        </div>
      </div>

      <form className="st-stack-lg" onSubmit={onNext}>
        <QuestionCard
          key={current.id}
          question={current}
          skill={current.skill}
          count={`Question ${index + 1} of ${total}`}
          picked={picked ?? null}
          onPick={(option) => setAnswers((prev) => ({ ...prev, [current.id]: option }))}
        />

        <div className="st-q-actions">
          {index > 0 && (
            <button
              type="button"
              className="st-btn"
              onClick={() => {
                setIndex((n) => n - 1);
                window.scrollTo(0, 0);
              }}
            >
              Previous
            </button>
          )}
          <button type="submit" className="st-btn main" disabled={typeof picked !== "number"}>
            {isLast ? "See result" : "Next question"}
          </button>
          <p className="st-q-hint">Keys A to D choose, Enter continues</p>
        </div>
      </form>

      <dialog ref={dialogRef} className="st-dialog" aria-labelledby="leave-check-h">
        <div className="st-stack">
          <div className="st-tight">
            <h1 id="leave-check-h">Leave the readiness check?</h1>
            <p className="st-sub">
              You have answered {answeredCount} of {total}. Your answers are not saved until you
              finish.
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
                nav(backPath);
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
