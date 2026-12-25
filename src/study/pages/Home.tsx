import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Check, ChevronRight, Target } from "lucide-react";
import {
  SKILL_IDS,
  SKILLS,
  addDays,
  buildPlan,
  daysBetween,
  readiness,
  streak,
  todayISO,
  type Company,
  type PlanDay,
  type SkillId,
} from "@/lib/companies";
import { SkillArt } from "../Art";
import { CoachNote } from "../CoachNote";
import { DailyQuestion } from "../Daily";
import { SHORT_LABEL } from "../data";
import { GuruInvite } from "../guru/Guru";
import { CodingToday, ContinueCard, HomeAlert, OpenRoles, Seniors } from "../HomeCards";
import WeeklyShareCard from "@/pages/plan/WeeklyShareCard";
import { summarizeReadiness } from "@/pages/plan/diagnostic";
import { FreePlan } from "../Reminder";
import { Offers } from "../Offers";
import { RoundMap } from "../RoundMap";
import {
  taskFor,
  defaultRatings,
  planEnd,
  targetCompany,
  useStudy,
  type StudyState,
} from "../store";
import { Page, Ring, ScoreBar, SkillTile, niceDate } from "../ui";

/** Skills listed in this company's rounds, ordered by weakness and importance. */
function companySkills(company: Company, s: StudyState): SkillId[] {
  const inRounds = new Set<SkillId>(company.rounds.flatMap((r) => r.skills));
  const list = SKILL_IDS.filter((id) => inRounds.has(id));
  const base = list.length ? list : [...SKILL_IDS];

  const strength = (skill: SkillId) => {
    const score = s.scores[skill];
    if (score && score.total > 0) return score.right / score.total;
    const rating = s.ratings?.[skill];
    if (rating !== undefined) return (Math.min(5, Math.max(1, rating)) - 1) / 4;
    return 0;
  };

  const need = (skill: SkillId) => (company.weight[skill] ?? 1) * (1 - strength(skill));

  return [...base].sort(
    (a, b) =>
      need(b) - need(a) ||
      (company.weight[b] ?? 1) - (company.weight[a] ?? 1) ||
      a.localeCompare(b),
  );
}

const shortWeekday = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short" });

const shortDay = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function planDayLabel(day: PlanDay): string {
  if (day.skill) return SHORT_LABEL[day.skill];
  return day.kind === "revision" ? "Revision" : "Rest day";
}

/** Counts up once under prefers-reduced-motion: no-preference; real number stays in HTML for screen readers. */
function DaysLeftNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const completedFor = useRef<number | null>(null);

  useEffect(() => {
    if (value <= 0 || completedFor.current === value) {
      setShown(value);
      return;
    }
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function" ||
      !window.matchMedia("(prefers-reduced-motion: no-preference)").matches
    ) {
      completedFor.current = value;
      setShown(value);
      return;
    }
    const duration = 450;
    const start = performance.now();
    let raf = 0;
    let cancelled = false;
    const tick = (now: number) => {
      if (cancelled) return;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(eased * value));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        completedFor.current = value;
      }
    };
    setShown(0);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [value]);

  if (shown === value) {
    return <span className="st-num st-num-hero">{value}</span>;
  }
  return (
    <span className="st-num st-num-hero" style={{ minInlineSize: `${String(value).length}ch` }}>
      <span className="sr">{value}</span>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
}

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export function Today() {
  const [sharing, setSharing] = useState(false);
  const s = useStudy();
  const company = targetCompany(s);
  const today = todayISO();

  if (!company) {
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
  }

  const firstName = s.user?.name.trim().split(" ")[0] ?? "";
  const skills = companySkills(company, s);
  const weakest = skills[0];
  const hasCheck = s.ratings !== null;
  const readinessScore = s.ratings ? readiness(company, s.ratings) : null;
  const plan = buildPlan(company, s.ratings ?? defaultRatings(), s.planStart, planEnd(s));
  const todayTask = plan.find((d) => d.date === today);
  const doneToday = s.planDone.includes(today);
  const daysLeft = s.drive ? daysBetween(today, s.drive) : null;

  let actionHeading: string;
  let actionBody: string;
  let actionLabel: string;
  let actionTo: string;
  let actionSkill: SkillId | null = null;

  if (!hasCheck) {
    actionHeading = "Take a 5-minute check";
    actionBody = `10 short questions across ${company.name}’s rounds so your daily plan starts in the right place.`;
    actionLabel = "Start 5-minute check";
    actionTo = `/check?company=${company.id}`;
  } else if (doneToday) {
    actionHeading = "Today’s task is done";
    actionBody = `Want to do more? Your weakest area for ${company.name} is ${SHORT_LABEL[weakest].toLowerCase()}.`;
    ({ to: actionTo, action: actionLabel } = taskFor(weakest, SHORT_LABEL[weakest]));
    actionSkill = weakest;
  } else if (todayTask?.kind === "skill" && todayTask.skill) {
    actionHeading = `Today: ${SHORT_LABEL[todayTask.skill].toLowerCase()}`;
    actionBody = todayTask.title;
    ({ to: actionTo, action: actionLabel } = taskFor(
      todayTask.skill,
      SHORT_LABEL[todayTask.skill],
    ));
    actionSkill = todayTask.skill;
  } else if (todayTask?.kind === "revision") {
    actionHeading = "Today: revision";
    actionBody = todayTask.title;
    ({ to: actionTo, action: actionLabel } = taskFor(weakest, SHORT_LABEL[weakest]));
    actionSkill = weakest;
  } else if (todayTask?.kind === "rest") {
    actionHeading = "Today: rest";
    actionBody = todayTask.title;
    actionLabel = "See your plan";
    actionTo = "/plan";
  } else if (daysLeft !== null && daysLeft === 0) {
    actionHeading = `Your ${company.name} drive is today`;
    actionBody = `Keep it light. Do a quick warm-up on ${SHORT_LABEL[weakest].toLowerCase()} if you want.`;
    ({ to: actionTo, action: actionLabel } = taskFor(weakest, SHORT_LABEL[weakest]));
    actionSkill = weakest;
  } else if (daysLeft !== null && daysLeft < 0) {
    actionHeading = "Your drive date has passed";
    actionBody = "Set a new drive date to refresh your plan, or keep practising.";
    actionLabel = "Update drive date";
    actionTo = "/setup";
  } else {
    actionHeading = `Focus on ${SHORT_LABEL[weakest].toLowerCase()}`;
    actionBody = SKILLS[weakest].task;
    ({ to: actionTo, action: actionLabel } = taskFor(weakest, SHORT_LABEL[weakest]));
    actionSkill = weakest;
  }

  const week = [-6, -5, -4, -3, -2, -1, 0].map((offset) => {
    const date = addDays(today, offset);
    return {
      date,
      label: shortWeekday(date),
      on: s.days.includes(date),
      isToday: date === today,
    };
  });
  const activeDays = week.filter((d) => d.on).length;
  const solvedCount = s.solved.length + s.lab.length;
  const run = streak(s.days, today);
  const nextThree = plan.filter((d) => d.date > today).slice(0, 3);

  return (
    <Page title="Home" wide>
      {sharing && (
        <WeeklyShareCard
          company={company}
          daysLeft={daysLeft ?? daysBetween(today, planEnd(s))}
          today={today}
          streakCount={run}
          doneDates={s.planDone}
          activityDates={s.days}
          summary={summarizeReadiness(
            company,
            {
              ratings: s.ratings ?? defaultRatings(),
              // The same number Home shows, without the plan bonus the older page added.
              done: [],
              diagnostic: s.diagnostic ?? undefined,
            },
            today,
          )}
          topGapSkill={weakest}
          onClose={() => setSharing(false)}
        />
      )}
      {/* The day at a glance: how long is left, how ready they are, and the one thing to do now. */}
      <section className="st-hero" aria-label={`${company.name} countdown`} data-guru="desk">
        <div className="st-hero-main">
          <p className="st-hero-hi">{firstName ? `${greeting()}, ${firstName}` : greeting()}</p>
          <h1>
            {daysLeft === null ? (
              <>Getting ready for {company.name}</>
            ) : daysLeft > 0 ? (
              <>
                <DaysLeftNumber value={daysLeft} /> {daysLeft === 1 ? "day" : "days"} to{" "}
                {company.name}
              </>
            ) : daysLeft === 0 ? (
              <>{company.name} is today</>
            ) : (
              <>Your {company.name} date has passed</>
            )}
          </h1>
          <p className="st-desk-sub">
            {s.drive ? `Drive on ${niceDate(s.drive)}` : "No drive date yet"} ·{" "}
            <Link to="/setup" className="st-link">
              {s.drive ? "Edit" : "Add your date"}
            </Link>
          </p>
        </div>
        <div className="st-hero-ring">
          <Ring
            value={readinessScore}
            display={readinessScore === null ? "—" : `${readinessScore}`}
            sub={readinessScore === null ? "No check" : "/ 100"}
            label={
              readinessScore === null
                ? "Readiness not checked yet"
                : `Estimated readiness for ${company.name}`
            }
            valueText={readinessScore === null ? undefined : `${readinessScore} out of 100`}
            tone={readinessScore !== null && readinessScore >= 75 ? "good" : "main"}
            onPanel
          />
          <p className="st-hero-cap">
            <strong>Readiness</strong>
            <span>
              {readinessScore === null
                ? "5-minute check"
                : s.diagnostic
                  ? "From your check"
                  : "From your ratings"}
            </span>
          </p>
        </div>
        <section className="st-hero-task" aria-labelledby="today-action" data-guru="task">
          {actionSkill ? (
            <SkillTile skill={actionSkill} size="md" />
          ) : (
            <span className="st-tile st-tile-neutral st-tile-md" aria-hidden="true">
              {!hasCheck ? <Target /> : <CalendarDays />}
            </span>
          )}
          <div className="st-tight">
            <h2 id="today-action">{actionHeading}</h2>
            <p className="st-desk-sub">{actionBody}</p>
          </div>
          <Link to={actionTo} className="st-btn main">
            {actionLabel}
          </Link>
        </section>
      </section>

      <HomeAlert />

      <GuruInvite />

      <section className="st-card st-rounds-card" aria-labelledby="home-rounds" data-guru="rounds">
        <div className="st-split">
          <h2 id="home-rounds">Your road to {company.name}</h2>
          <Link to={`/companies/${company.id}`} className="st-action-link">
            About these rounds
          </Link>
        </div>
        <RoundMap
          company={company}
          scores={s.scores}
          compact
          showAction={false}
          labelledBy="home-rounds"
        />
      </section>

      <FreePlan />

      {daysLeft !== null && daysLeft < 0 && (
        <section className="st-card quiet st-split" aria-labelledby="after-drive-h">
          <div className="st-tight">
            <h2 id="after-drive-h">How did the {company.name} drive go?</h2>
            <p className="st-small">
              Log it in a few taps and see what to fix first. Or tell us what helped.
            </p>
          </div>
          <div className="st-actions">
            <Link to="/coaches/buddy" className="st-btn">
              Log my drive
            </Link>
            <Link to="/feedback" className="st-action-link">
              Tell us what helped
            </Link>
          </div>
        </section>
      )}

      <div className="st-cols">
        <div className="st-col-main">
          <DailyQuestion />
          <CodingToday company={company} />

          {/* Skills grid (>= 640px cards, rows on phones) */}
          <section aria-labelledby="today-skills">
            <div className="st-split">
              <h2 id="today-skills">Skills for {company.name}</h2>
              <Link to="/practice" className="st-action-link">
                All skills
              </Link>
            </div>
            <ul className="st-skill-grid">
              {skills.map((skill) => {
                const score = s.scores[skill];
                return (
                  <li key={skill}>
                    <Link to={`/practice/${skill}`} className="st-skill-card">
                      <SkillArt skill={skill} thumb />
                      <span className="st-skill-body">
                        <span className="st-skill-top">
                          <span className="st-skill-name">{SHORT_LABEL[skill]}</span>
                          <span className="st-skill-score">
                            {score
                              ? `${score.right} / ${score.total}`
                              : skill === "coding" && solvedCount > 0
                                ? `${solvedCount} solved`
                                : "Not started"}
                          </span>
                        </span>
                        <ScoreBar
                          value={score ? score.right : null}
                          max={score ? score.total : 5}
                          label={
                            score
                              ? `${SHORT_LABEL[skill]}: ${score.right} of ${score.total}`
                              : `${SHORT_LABEL[skill]}: not started`
                          }
                        />
                      </span>
                      <ChevronRight className="st-skill-chev" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <Offers
            place="home"
            companyId={company.id}
            title={
              doneToday
                ? "Today is done. Want the full rounds?"
                : daysLeft !== null && daysLeft > 0 && daysLeft <= 14
                  ? `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left. Practise the full rounds`
                  : `Full practice for ${company.name}`
            }
          />
          <OpenRoles company={company} />
          <CoachNote company={company} />
        </div>

        <aside className="st-col-side" aria-label="Progress and plan">
          <ContinueCard />
          <Link to="/mistakes" className="st-nudge">
            <span className="st-nudge-n" aria-hidden="true">
              {s.missed.length}
            </span>
            <span className="st-row-main">
              <span className="st-row-t">Mistakes notebook</span>
              <span className="st-small">
                {s.missed.length
                  ? `${s.missed.length} ${s.missed.length === 1 ? "question" : "questions"} to put right`
                  : "Wrong answers are kept here to redo"}
              </span>
            </span>
            <ChevronRight aria-hidden="true" />
          </Link>

          {/* Week with honest day count */}
          <section className="st-card quiet" aria-labelledby="today-week">
            <div className="st-split">
              <h2 id="today-week" style={{ fontSize: "1rem" }}>
                Last 7 days
              </h2>
              <span className="st-small">
                {run > 1 ? `${run} days in a row` : `${activeDays} of 7 active`}
              </span>
            </div>
            <ul className="st-week">
              {week.map((d) => (
                <li key={d.date}>
                  <span className="sr">
                    {niceDate(d.date)}
                    {d.isToday ? " (today)" : ""}: {d.on ? "practised" : "no practice"}
                  </span>
                  <div aria-hidden="true">{d.label}</div>
                  <span
                    aria-hidden="true"
                    className={
                      [d.on && "on", d.isToday && "today"].filter(Boolean).join(" ") || undefined
                    }
                  >
                    {d.on && <Check />}
                  </span>
                </li>
              ))}
            </ul>
            <div className="st-split">
              <Link to="/progress" className="st-action-link">
                All progress
              </Link>
              {activeDays > 0 && (
                <button type="button" className="st-link st-small" onClick={() => setSharing(true)}>
                  Share my week
                </button>
              )}
            </div>
          </section>

          {/* Next three plan days */}
          <section className="st-card quiet" aria-labelledby="today-plan-preview">
            <div className="st-split">
              <h2 id="today-plan-preview" style={{ fontSize: "1rem" }}>
                Next on your plan
              </h2>
              <Link to="/plan" className="st-action-link">
                Full plan
              </Link>
            </div>
            {nextThree.length > 0 ? (
              <ol className="st-mini-plan">
                {nextThree.map((day) => (
                  <li key={day.date}>
                    {day.skill ? (
                      <SkillTile skill={day.skill} size="sm" />
                    ) : (
                      <span className="st-tile st-tile-neutral st-tile-sm" aria-hidden="true">
                        <CalendarDays />
                      </span>
                    )}
                    <span className="st-row-main">
                      <span className="st-row-t">
                        {shortDay(day.date)} · {planDayLabel(day)}
                      </span>
                      <span className="st-small">{day.title}</span>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="st-small" style={{ marginTop: 10 }}>
                No upcoming days scheduled.{" "}
                <Link to="/plan" className="st-link">
                  Open plan
                </Link>
              </p>
            )}
          </section>
          <Seniors />
        </aside>
      </div>
    </Page>
  );
}
