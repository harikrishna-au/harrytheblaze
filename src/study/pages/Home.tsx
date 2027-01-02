import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronRight, Clock, Lock } from "lucide-react";
import {
  GENERAL,
  addDays,
  daysBetween,
  readiness,
  roundSkills,
  streak,
  testRounds,
  todayISO,
  type Company,
  type SkillId,
} from "@/lib/companies";
import { Offers, PassStrip } from "../Offers";
import { SHORT_LABEL } from "../data";
import { FREE_IDS } from "@/pages/coding-questions/data";
import { companyPool } from "@/pages/coding-questions/companySets";
import { companyJobs, dayPlan, isOpen, stageOf } from "../drive";
import { dailyQuestion } from "../sets";
import { Face } from "../guru/Face";
import { AskGuru } from "../guru/Guru";
import { useGuru } from "../guru/store";
import { HomeAlert, Seniors } from "../HomeCards";
import { Icon3d, skillArt, stepArt } from "../Icon3d";
import { deadlineOf, matchJob, type Job } from "../jobs/match";
import { jobPath, payText } from "../jobs/parts";
import { useJobProfile, useJobs } from "../jobs/useJobs";
import { roundSteps } from "../progress";
import { Short } from "../Short";
import { StageBar } from "../StageBar";
import { opensCoding, targetCompany, useStudy, type Stage, type StudyState } from "../store";
import { useCompanyTools } from "../tools";
import { Page, Ring, niceDate } from "../ui";
import "../company.css";

/** The student's place for one company: what to do now, its open job, its rounds and all of its tools. */
export function Today() {
  const s = useStudy();
  const company = targetCompany(s);
  if (!company)
    return (
      <Page title="Home" narrow>
        <div className="st-card st-stack">
          <h1>Choose your company</h1>
          <p className="st-sub">
            Pick the company you are preparing for so we can build your plan.
          </p>
          <div>
            <Link to="/setup" className="st-btn main">
              Set up your plan
            </Link>
          </div>
        </div>
      </Page>
    );
  return <CompanyHome company={company} s={s} />;
}

function CompanyHome({ company, s }: { company: Company; s: StudyState }) {
  const { jobs } = useJobs();
  const roles = companyJobs(jobs, company.id).filter((j) => isOpen(j));
  const job = roles[0] ?? null;
  const stage = stageOf(s, job);
  const day = dayPlan(company, s, job);
  const ready = s.ratings ? readiness(company, s.ratings) : null;
  // Nothing tried yet: one clear step and the open job. The rest arrives with the first practice, or a tap.
  const [showAll, setShowAll] = useState(false);
  const { tour } = useGuru();
  const starting =
    !showAll &&
    !tour &&
    !!day.next &&
    !s.ratings &&
    !s.days.length &&
    !s.solved.length &&
    !Object.keys(s.scores).length;

  return (
    <Page title="Home" wide>
      <section className="hm-top" aria-label={`${company.name} today`} data-guru="desk">
        <div className="hm-head">
          <div>
            <h1>
              <Countdown company={company} drive={s.drive} stage={stage} />
            </h1>
            <p className="st-desk-sub">
              {s.drive ? `Test on ${niceDate(s.drive)}` : "No test date yet"} ·{" "}
              <Link to="/setup" className="st-link">
                {s.drive ? "Change" : "Add your date"}
              </Link>
            </p>
          </div>
          <div className="hm-ring">
            <Ring
              value={ready}
              display={ready === null ? "—" : `${ready}`}
              sub={ready === null ? "No check" : "/ 100"}
              label={
                ready === null
                  ? "Readiness not checked yet"
                  : `Estimated readiness for ${company.name}`
              }
              valueText={ready === null ? undefined : `${ready} out of 100`}
              tone={ready !== null && ready >= 75 ? "good" : "main"}
              onPanel
            />
            <span aria-hidden="true">Readiness</span>
          </div>
        </div>

        <StageBar company={company} stage={stage} job={job} />

        {!starting && <PassStrip company={company} main={!day.next} />}

        <section className="hm-now" aria-labelledby="now-h" data-guru="task">
          <div className="hm-lead">
            {day.next ? (
              <Icon3d name={stepArt(day.next)} size={76} />
            ) : (
              <Face size={76} mood="happy" play />
            )}
            <div className="st-tight">
              <p className="hm-say">{starting ? "New here? Start with this one step." : day.say}</p>
              <h2 id="now-h">
                {day.next?.title ?? (stage === "result" ? "Tell me how it went" : "Done for today")}
              </h2>
            </div>
          </div>
          <p className="st-desk-sub">
            {day.next?.why ??
              (stage === "result"
                ? "Pick your result above. Then add your next company from the top."
                : "Want more? Every tool is below.")}
          </p>
          {day.next && (
            <Link to={day.next.to} className="st-btn main">
              {day.next.action} <ArrowRight aria-hidden="true" />
            </Link>
          )}
          {!starting && day.steps.length > 1 && (
            <ol className="hm-steps" aria-label="Today’s steps">
              {day.steps.map((x, i) => (
                <li key={x.id}>
                  {x.done || x === day.next ? (
                    <span className={x.done ? "ok" : "now"}>
                      <Tick done={x.done} n={i + 1} /> {x.title}
                      {x.done && <span className="sr">, done</span>}
                    </span>
                  ) : (
                    <Link to={x.to}>
                      <Tick done={false} n={i + 1} /> {x.title}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>

        {starting && <PassStrip company={company} main={false} />}
      </section>

      <HomeAlert />

      {!starting && (
        <>
          <AskGuru chips={3} />
          <Glance company={company} s={s} />
        </>
      )}

      <div className="hm-cols">
        {job && (
          <aside className="hm-side" aria-label={`Jobs at ${company.name}`}>
            <JobNow company={company} job={job} />
            {roles.length > 1 && <MoreJobs company={company} roles={roles.slice(1)} />}
          </aside>
        )}
        {starting ? (
          <div className="hm-main">
            <button type="button" className="st-btn wide" onClick={() => setShowAll(true)}>
              Show every tool and round
            </button>
          </div>
        ) : (
          <>
            <div className="hm-main">
              <Rounds company={company} s={s} />
              <Tools company={company} />
              <Seniors />
            </div>
            <div className="hm-offer">
              <Offers
                place="home"
                companyId={company.id}
                title={
                  company.id === GENERAL.id ? "Full practice" : `Full practice for ${company.name}`
                }
              />
            </div>
          </>
        )}
      </div>
    </Page>
  );
}

/** Four small facts, each one tap from doing something about it. */
function Glance({ company, s }: { company: Company; s: StudyState }) {
  const today = todayISO();
  const run = streak(s.days, today);
  const week = [-6, -5, -4, -3, -2, -1, 0].map((n) => addDays(today, n));
  const active = week.filter((d) => s.days.includes(d)).length;
  const picks = companyPool(company.id).filter(({ p }) => opensCoding(s) || FREE_IDS.has(p.id));
  const coding = picks.find(({ p }) => !s.solved.includes(p.id))?.p;
  const daily = dailyQuestion(today, roundSkills(company)).skill;
  return (
    <ul className="wd" aria-label="At a glance" data-guru="glance">
      <li>
        <Link to="/progress" className="wd-box">
          <span className="wd-top">
            <span className="wd-n">{run > 1 ? run : active}</span>
          </span>
          <span className="wd-t">{run > 1 ? "days in a row" : `of 7 days practised`}</span>
          <span className="wd-week" aria-hidden="true">
            {week.map((d) => (
              <i
                key={d}
                className={
                  [s.days.includes(d) && "on", d === today && "today"].filter(Boolean).join(" ") ||
                  undefined
                }
              >
                {new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "narrow" })}
              </i>
            ))}
          </span>
        </Link>
      </li>
      <li>
        <Link to="/practice#daily-h" className="wd-box">
          <span className="wd-top">
            <Icon3d name={skillArt(daily)} size={52} />
          </span>
          <span className="wd-t">Question of the day</span>
          <span className="wd-s">{SHORT_LABEL[daily]}, 1 minute</span>
        </Link>
      </li>
      <li>
        <Link to="/mistakes" className="wd-box">
          <span className="wd-top">
            <Icon3d name="mistakes" size={52} />
            {s.missed.length > 0 && <span className="wd-n">{s.missed.length}</span>}
          </span>
          <span className="wd-t">Mistakes</span>
          <span className="wd-s">
            {s.missed.length ? "waiting to be put right" : "None waiting"}
          </span>
        </Link>
      </li>
      <li>
        <Link
          to={picks.length ? `/coding-questions?company=${company.id}` : "/coding-questions"}
          className="wd-box"
        >
          <span className="wd-top">
            <Icon3d name="coding" size={52} />
          </span>
          <span className="wd-t">{coding ? "Next to solve" : "Coding questions"}</span>
          <span className="wd-s">
            {coding
              ? `${coding.title}, ${coding.difficulty.toLowerCase()}`
              : "By topic, easy to hard"}
          </span>
        </Link>
      </li>
    </ul>
  );
}

const Tick = ({ done, n }: { done: boolean; n: number }) => (
  <span className="hm-tick" aria-hidden="true">
    {done ? <Check /> : n}
  </span>
);

function Countdown({
  company,
  drive,
  stage,
}: {
  company: Company;
  drive: string | null;
  stage: Stage;
}) {
  const name = company.name;
  if (stage === "test") return <>Waiting to hear from {name}</>;
  if (stage === "interview") return <>Next: your {name} interview</>;
  if (stage === "result") return <>Your {name} result</>;
  const left = drive ? daysBetween(todayISO(), drive) : null;
  if (left === null) return <>Getting ready for {name}</>;
  if (left === 0) return <>{name} is today</>;
  if (left < 0) return <>Your {name} date has passed</>;
  return (
    <>
      <span className="st-num st-num-hero">{left}</span> {left === 1 ? "day" : "days"} to {name}
    </>
  );
}

/** The newest open role here, with what it asks for. Only facts from the listing. */
function JobNow({ company, job }: { company: Company; job: Job }) {
  const me = useJobProfile();
  const { jobs } = useStudy();
  const knows = me.skills.length > 0;
  const match = matchJob(job, me);
  const asked = [...match.have, ...match.missing];
  const deadline = deadlineOf(job);
  const facts = [job.type, payText(job), job.location].filter(Boolean).join(" · ");
  return (
    <section className="hm-job" aria-labelledby="job-h" data-guru="job">
      <div className="hm-job-top">
        <h2 id="job-h">Open at {company.name}</h2>
        {jobs.applied.includes(job.id) && (
          <span className="st-tag good">
            <Check aria-hidden="true" /> Applied
          </span>
        )}
      </div>
      <div className="st-tight">
        <h3>{job.title}</h3>
        {facts && <p className="st-small">{facts}</p>}
      </div>
      {deadline && (
        <p className="hm-when">
          <Clock aria-hidden="true" /> {deadline}
        </p>
      )}
      {asked.length > 0 && (
        <div>
          <p className="st-small">{knows ? "Skills they ask, and yours" : "Skills they ask"}</p>
          <ul className="hm-asks">
            {asked.slice(0, 8).map((x) => (
              <li key={x}>
                <span>
                  {knows && match.have.includes(x) && <Check aria-hidden="true" />}
                  {x}
                  {knows && (
                    <span className="sr">
                      {match.have.includes(x) ? ", you have this" : ", not on your list"}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {!knows && (
            <Link to="/hiring?edit=1" className="st-action-link">
              Add your skills to compare
            </Link>
          )}
        </div>
      )}
      <Link to={jobPath(job)} className="st-btn wide">
        See the job
      </Link>
    </section>
  );
}

/** Every other role open at this company, so a student sees them all without leaving Home. */
function MoreJobs({ company, roles }: { company: Company; roles: Job[] }) {
  const { jobs } = useStudy();
  return (
    <section className="hm-more" aria-labelledby="more-jobs-h">
      <h2 id="more-jobs-h">
        {roles.length} more open at {company.name}
      </h2>
      <Short items={roles} n={5} what="jobs">
        {(shown) => (
          <ul>
            {shown.map((job) => {
              const facts = [job.type, payText(job), job.location].filter(Boolean).join(" · ");
              const deadline = deadlineOf(job);
              return (
                <li key={job.id}>
                  <Link to={jobPath(job)}>
                    <span className="st-row-main">
                      <span className="st-row-t">{job.title}</span>
                      {facts && <span className="st-small">{facts}</span>}
                      {deadline && <span className="st-small">{deadline}</span>}
                    </span>
                    {jobs.applied.includes(job.id) ? (
                      <span className="st-tag good">
                        <Check aria-hidden="true" /> Applied
                      </span>
                    ) : (
                      <ChevronRight aria-hidden="true" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Short>
    </section>
  );
}

/** One row a round: what it tests and how far they are. Tapping it opens the practice it needs most. */
function Rounds({ company, s }: { company: Company; s: StudyState }) {
  const steps = roundSteps({ ...company, rounds: testRounds(company) }, s.scores);
  return (
    <section aria-labelledby="rounds-h" data-guru="rounds">
      <div className="st-split">
        <h2 id="rounds-h">
          {company.id === GENERAL.id ? "What drives test" : `${company.name} rounds`}
        </h2>
        {company.tips.length > 0 && (
          <Link to={`/companies/${company.id}`} className="st-action-link">
            About these rounds
          </Link>
        )}
      </div>
      <ol className="hm-rounds">
        {steps.map((r, i) => (
          <li key={r.name}>
            <Link
              to={`/practice/${r.next}`}
              className={`hm-round${r.status === "ready" ? " ready" : r.status === "current" ? " here" : ""}`}
            >
              <span className="hm-round-pic" aria-hidden="true">
                <Icon3d name={skillArt(r.skills[0])} size={56} />
                <span className="hm-round-n">{r.status === "ready" ? <Check /> : i + 1}</span>
              </span>
              <span className="st-row-main">
                <span className="st-row-t">{r.name}</span>
                <span className="st-small">
                  {r.skills.map((k: SkillId) => SHORT_LABEL[k]).join(", ")}
                </span>
              </span>
              <span className="hm-round-s">
                {r.status === "ready"
                  ? "Good so far"
                  : r.practised
                    ? `${r.percent}%`
                    : "Not started"}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Tools({ company }: { company: Company }) {
  const tools = useCompanyTools(company);
  return (
    <section aria-labelledby="tools-h" data-guru="tools">
      <div className="st-split">
        <h2 id="tools-h">
          {company.id === GENERAL.id ? "All your tools" : `Everything for ${company.name}`}
        </h2>
        {company.id !== GENERAL.id && (
          <Link to="/more" className="st-action-link">
            Every tool
          </Link>
        )}
      </div>
      <ul className="ap-grid">
        {tools.map((t) => (
          <li key={t.to}>
            <Link to={t.to} className="ap">
              <span className="ap-pic">
                <Icon3d name={t.art} />
                {t.lock && (
                  <span className="ap-lock" aria-hidden="true">
                    <Lock />
                  </span>
                )}
              </span>
              <span className="ap-n">{t.name}</span>
              <span className="ap-f">{t.lock ?? t.now ?? "Not tried yet"}</span>
              {!t.lock && !!t.share && (
                <span
                  className="ap-bar"
                  style={{ "--p": `${Math.max(6, Math.round(t.share * 100))}%` } as CSSProperties}
                  aria-hidden="true"
                />
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
