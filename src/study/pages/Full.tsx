import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, XCircle } from "lucide-react";
import { getCompany } from "@/lib/companies";
import { SkillArt } from "../Art";
import { FULL_ITEMS, SHORT_LABEL, questionsFor } from "../data";
import { useStudy } from "../store";
import { passName, usePasses } from "../pricing";
import { Page, PageHeader, niceDate } from "../ui";
import { NotFound } from "./Account";

export function FullPreview() {
  const { id } = useParams();
  const state = useStudy();
  const passes = usePasses();
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setPicked(null);
    setChecked(false);
  }, [id]);

  const item = FULL_ITEMS.find((x) => x.id === id);
  if (!item) return <NotFound />;

  const sample = questionsFor(item.skill)[0];
  const company = item.company ? getCompany(item.company) : undefined;
  // An Infy Pass opens the coding questions, and none of the other rounds here.
  const held =
    state.pass ??
    (item.id === "coding" && state.infy ? { id: "infy" as const, ...state.infy } : null);

  const backTo =
    state.user && state.setupDone
      ? `/practice/${item.skill}`
      : item.id === "coding"
        ? "/coding-questions"
        : company
          ? `/companies/${company.id}`
          : "/companies";
  const backLabel =
    state.user && state.setupDone
      ? SHORT_LABEL[item.skill]
      : item.id === "coding"
        ? "Coding questions"
        : company
          ? company.name
          : "Companies";

  return (
    <Page title={item.name} wide>
      <PageHeader
        back={{ to: backTo, label: backLabel }}
        art={<SkillArt skill={item.skill} />}
        tone={item.skill}
        title={item.name}
        sub={item.what}
      />

      <div className="st-cols">
        <div className="st-col-main">
          <section
            className={`st-card ${held ? "pine-accent" : "focus"} st-stack`}
            aria-labelledby="full-access-heading"
          >
            {held ? (
              <>
                <div className="st-tight">
                  <h2 id="full-access-heading">Included in your {passName(held)}</h2>
                  <p className="st-sub">
                    {held.until
                      ? `Open until ${niceDate(held.until)}. Practise it as often as you like.`
                      : "Practise it as often as you like."}
                  </p>
                </div>
                <div className="st-actions">
                  <Link to={item.to} className="st-btn main">
                    Start practice
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="st-tight">
                  <h2 id="full-access-heading">Included with a pass</h2>
                  <p className="st-sub">
                    {passes.drive.name} ₹{passes.drive.price} ({passes.drive.days} days) or{" "}
                    {passes.season.name} ₹{passes.season.price} ({passes.season.days} days). One
                    payment, no renewal.
                  </p>
                </div>
                <div className="st-actions">
                  <Link
                    to={`/pass?plan=drive&return_to=${encodeURIComponent(item.to)}`}
                    className="st-btn main"
                  >
                    Get a pass
                  </Link>
                  {item.id === "coding" ? (
                    <Link to="/coding-questions" className="st-btn">
                      Try free questions
                    </Link>
                  ) : state.user && state.setupDone ? (
                    <Link to={`/practice/${item.skill}/start`} className="st-btn">
                      Try the free set
                    </Link>
                  ) : (
                    <Link
                      to={company ? `/check?company=${company.id}` : "/check"}
                      className="st-btn"
                    >
                      Take the free check
                    </Link>
                  )}
                </div>
              </>
            )}
          </section>

          {sample && (
            <section className="st-card st-stack" aria-labelledby="full-sample-heading">
              <div className="st-tight">
                <h2 id="full-sample-heading">Sample question</h2>
                <p className="st-small">
                  From the free {SHORT_LABEL[item.skill].toLowerCase()} set. The full practice uses
                  the sections listed here.
                </p>
              </div>

              <p className="st-prompt">{sample.prompt}</p>
              {sample.code && (
                <pre className="st-code">
                  <code>{sample.code}</code>
                </pre>
              )}

              <fieldset className="st-choices">
                <legend className="sr">Choose an answer for the sample question</legend>
                {sample.options.map((option, index) => {
                  const isCorrect = checked && index === sample.correctIndex;
                  const isWrongPick = checked && index === picked && index !== sample.correctIndex;
                  const cls = isCorrect
                    ? "st-choice right"
                    : isWrongPick
                      ? "st-choice wrong"
                      : "st-choice";
                  return (
                    <label
                      key={`${sample.id}-${index}`}
                      className={cls}
                      style={checked ? { cursor: "default" } : undefined}
                    >
                      <input
                        type="radio"
                        name={`sample-${item.id}`}
                        checked={picked === index}
                        disabled={checked}
                        onChange={() => setPicked(index)}
                      />
                      <span>{option}</span>
                      {isCorrect && (
                        <b>
                          <CheckCircle2 aria-hidden="true" />
                          Correct
                        </b>
                      )}
                      {isWrongPick && (
                        <b>
                          <XCircle aria-hidden="true" />
                          Wrong
                        </b>
                      )}
                    </label>
                  );
                })}
              </fieldset>

              {!checked ? (
                <div className="st-actions">
                  <button
                    type="button"
                    className="st-btn"
                    disabled={picked === null}
                    onClick={() => setChecked(true)}
                  >
                    Check answer
                  </button>
                </div>
              ) : (
                <div className="st-stack" role="status">
                  <div
                    className={`st-feedback st-tight ${picked === sample.correctIndex ? "good" : "bad"}`}
                  >
                    <p
                      className={`st-feedback-head ${picked === sample.correctIndex ? "st-good" : "st-bad"}`}
                    >
                      {picked === sample.correctIndex ? (
                        <CheckCircle2 aria-hidden="true" />
                      ) : (
                        <XCircle aria-hidden="true" />
                      )}
                      {picked === sample.correctIndex ? "Right answer." : "Wrong answer."}
                    </p>
                    <p>{sample.explanation}</p>
                  </div>
                  <div className="st-actions">
                    <button
                      type="button"
                      className="st-btn"
                      onClick={() => {
                        setPicked(null);
                        setChecked(false);
                      }}
                    >
                      Try again
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        <aside className="st-col-side">
          <section className="st-card quiet" aria-labelledby="full-inside-heading">
            <h2 id="full-inside-heading">What is inside</h2>
            <ol className="st-rounds">
              {item.sections.map((section, index) => (
                <li key={section} className="st-round" style={{ paddingBlockEnd: 12 }}>
                  <div className="st-round-rail" aria-hidden="true">
                    <span className="st-round-num">{index + 1}</span>
                  </div>
                  <p style={{ paddingBlockStart: 4 }}>{section}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="st-card quiet st-tight" aria-labelledby="full-result-heading">
            <h2 id="full-result-heading">What you get back</h2>
            <p className="st-sub">{item.result}</p>
            {!held && (
              <p className="st-small" style={{ marginTop: 12 }}>
                One pass opens every paid practice round on the site.{" "}
                <Link to="/pass" className="st-link">
                  Compare passes
                </Link>
              </p>
            )}
          </section>
        </aside>
      </div>
    </Page>
  );
}
