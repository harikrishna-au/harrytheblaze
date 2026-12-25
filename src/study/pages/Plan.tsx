import { Link, Navigate, useLocation } from "react-router-dom";
import { CalendarDays, ChevronRight, Lock } from "lucide-react";
import {
  addDays,
  buildPlan,
  daysBetween,
  getCompany,
  todayISO,
  type PlanDay,
} from "@/lib/companies";
import { rememberTarget } from "@/lib/targetCompany";
import { CompanyArt } from "../Art";
import { SHORT_LABEL, fullItemsFor } from "../data";
import { Short } from "../Short";
import {
  defaultRatings,
  planEnd,
  targetCompany,
  taskFor,
  togglePlanDay,
  update,
  useStudy,
} from "../store";
import { Page, PageHeader, Ring, SkillTile, niceDate } from "../ui";

function dayLabel(day: PlanDay) {
  if (day.skill) return SHORT_LABEL[day.skill];
  return day.kind === "revision" ? "Revision" : "Rest day";
}

/** "Tomorrow", or "Sat, 26 Dec". */
const dayName = (iso: string) =>
  iso === addDays(todayISO(), 1)
    ? "Tomorrow"
    : new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });

function TimelineDay({
  day,
  done,
  isToday = false,
}: {
  day: PlanDay;
  done: boolean;
  isToday?: boolean;
}) {
  const cls = ["st-tday", done && "done", isToday && "today"].filter(Boolean).join(" ");
  return (
    <li className={cls}>
      <div className="st-tday-rail">
        <input
          id={`day-${day.date}`}
          type="checkbox"
          checked={done}
          onChange={() => togglePlanDay(day.date)}
        />
      </div>
      <div className="st-tday-body">
        <label htmlFor={`day-${day.date}`} className="st-tday-label">
          {day.skill && <SkillTile skill={day.skill} size="sm" />}
          <span className="st-row-main">
            <span className="st-tday-date">{dayName(day.date)}</span>
            <span className="st-row-t">{dayLabel(day)}</span>
            <span className="st-small">{day.title}</span>
          </span>
        </label>
        {day.skill && (
          <Link
            to={taskFor(day.skill, SHORT_LABEL[day.skill]).to}
            className="st-tday-go"
            aria-label={`Practise ${SHORT_LABEL[day.skill].toLowerCase()}`}
          >
            <span>Practise</span>
            <ChevronRight aria-hidden="true" />
          </Link>
        )}
      </div>
    </li>
  );
}

export function Plan() {
  const state = useStudy();
  const { pathname, search } = useLocation();

  if (!state.user) return <Navigate to={`/check${search}`} replace />;
  if (!state.setupDone) {
    return <Navigate to={`/setup?return_to=${encodeURIComponent(pathname + search)}`} replace />;
  }

  const company = targetCompany(state);
  if (!company) {
    return (
      <Page title="Plan" narrow>
        <PageHeader title="Your plan" sub="Pick a company first so we can order your practice." />
        <section className="st-card st-stack">
          <h2>No company chosen yet</h2>
          <p className="st-sub">
            Choose the company you are preparing for and, if you know it, your test date.
          </p>
          <div className="st-actions">
            <Link to="/setup?return_to=/plan" className="st-btn main">
              Choose company
            </Link>
          </div>
        </section>
      </Page>
    );
  }

  const today = todayISO();
  const end = planEnd(state);
  const ratings = state.ratings ?? defaultRatings();
  const days = buildPlan(company, ratings, state.planStart, end);
  const doneSet = new Set(state.planDone);

  const todayDay = days.find((d) => d.date === today) ?? null;
  const later = days.filter((d) => d.date > today);
  const past = days.filter((d) => d.date < today);

  const doneCount = days.filter((d) => doneSet.has(d.date)).length;
  const pastDoneCount = past.filter((d) => doneSet.has(d.date)).length;
  const daysLeft = state.drive ? daysBetween(today, state.drive) : null;

  const queryCompanyId = new URLSearchParams(search).get("company");
  const queryCompany =
    queryCompanyId && queryCompanyId !== company.id ? getCompany(queryCompanyId) : undefined;

  const driveSummary =
    state.drive && daysLeft !== null
      ? daysLeft > 1
        ? `${daysLeft} days until ${niceDate(state.drive)}`
        : daysLeft === 1
          ? `1 day until ${niceDate(state.drive)}`
          : daysLeft === 0
            ? `Drive day, ${niceDate(state.drive)}`
            : `Test date passed (${niceDate(state.drive)})`
      : "Two-week plan, no test date set";

  return (
    <Page title="Plan" wide>
      <PageHeader
        art={<CompanyArt id={company.id} />}
        tone="company"
        title={`${company.name} plan`}
        sub={
          <>
            {driveSummary} ·{" "}
            <Link to="/setup?return_to=/plan" className="st-link">
              {state.drive ? "Edit" : "Add test date"}
            </Link>
          </>
        }
      />

      {queryCompany && (
        <div className="st-note st-split">
          <span>
            You opened a link for {queryCompany.name}. Your plan is set to {company.name}.
          </span>
          <button
            type="button"
            className="st-link"
            onClick={() => {
              rememberTarget(queryCompany.id);
              update({
                company: queryCompany.id,
                diagnostic: null,
                planStart: today,
                planDone: [],
              });
            }}
          >
            Switch to {queryCompany.name}
          </button>
        </div>
      )}

      <div className="st-cols">
        <div className="st-col-main">
          {todayDay ? (
            <section
              className={`st-card ${doneSet.has(todayDay.date) ? "pine-accent" : "focus"} st-stack`}
              aria-labelledby="plan-today-heading"
              data-guru="plan"
            >
              <div className="st-task-head">
                {todayDay.skill ? (
                  <SkillTile skill={todayDay.skill} size="lg" />
                ) : (
                  <span className="st-tile st-tile-neutral st-tile-lg" aria-hidden="true">
                    <CalendarDays />
                  </span>
                )}
                <div className="st-head-text">
                  <p className="st-eyebrow">{dayLabel(todayDay)}</p>
                  <h2 id="plan-today-heading">Today · {niceDate(todayDay.date)}</h2>
                  <p className="st-sub">{todayDay.title}</p>
                </div>
              </div>

              <label className="st-check" style={{ cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={doneSet.has(todayDay.date)}
                  onChange={() => togglePlanDay(todayDay.date)}
                />
                <span>{doneSet.has(todayDay.date) ? "Done for today" : "Mark today done"}</span>
              </label>

              {(todayDay.skill || todayDay.kind === "revision") && (
                <div className="st-actions">
                  {todayDay.skill ? (
                    <Link
                      to={taskFor(todayDay.skill, SHORT_LABEL[todayDay.skill]).to}
                      className="st-btn main"
                    >
                      {taskFor(todayDay.skill, SHORT_LABEL[todayDay.skill]).action}
                    </Link>
                  ) : (
                    <Link to="/practice" className="st-btn main">
                      Open practice
                    </Link>
                  )}
                </div>
              )}
              {!state.pass && todayDay.skill && fullItemsFor(todayDay.skill, company.id)[0] && (
                <p className="st-locked">
                  <Lock aria-hidden="true" />
                  <span>
                    Go further: {fullItemsFor(todayDay.skill, company.id)[0].name}.{" "}
                    <Link
                      to={`/full/${fullItemsFor(todayDay.skill, company.id)[0].id}`}
                      className="st-link"
                    >
                      With a pass
                    </Link>
                  </span>
                </p>
              )}
            </section>
          ) : later.length === 0 ? (
            <section className="st-card focus st-stack" aria-labelledby="plan-empty-heading">
              {state.drive && daysLeft === 0 ? (
                <>
                  <h2 id="plan-empty-heading">Your drive is today</h2>
                  <p className="st-sub">
                    Check your ID, login and internet before you start. You can still do a short
                    warm-up in Practice.
                  </p>
                  <div className="st-actions">
                    <Link to="/practice" className="st-btn main">
                      Open practice
                    </Link>
                    <Link to="/setup?return_to=/plan" className="st-btn">
                      Change company or date
                    </Link>
                  </div>
                </>
              ) : state.drive && daysLeft !== null && daysLeft < 0 ? (
                <>
                  <h2 id="plan-empty-heading">This test date has passed</h2>
                  <p className="st-sub">
                    Your {company.name} drive was set for {niceDate(state.drive)}. Set a new date or
                    pick your next company to build a fresh plan.
                  </p>
                  <div className="st-actions">
                    <Link to="/setup?return_to=/plan" className="st-btn main">
                      Update company or date
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <h2 id="plan-empty-heading">No upcoming days left in this window</h2>
                  <p className="st-sub">
                    Start a fresh schedule from today, or add a test date to count down to.
                  </p>
                  <div className="st-actions">
                    <button
                      type="button"
                      className="st-btn main"
                      onClick={() => update({ planStart: today })}
                    >
                      Start a fresh plan
                    </button>
                    <Link to="/setup?return_to=/plan" className="st-btn">
                      Set test date
                    </Link>
                  </div>
                </>
              )}
            </section>
          ) : null}

          {later.length > 0 && (
            <section aria-labelledby="plan-upcoming-heading">
              <div className="st-tight">
                <h2 id="plan-upcoming-heading">Coming up</h2>
                {state.drive && daysLeft !== null && daysLeft > days.length && (
                  <p className="st-small">
                    Showing the next {later.length + (todayDay ? 1 : 0)} days.
                  </p>
                )}
              </div>
              <Short items={later} n={4} what="days">
                {(shown) => (
                  <ol className="st-timeline">
                    {shown.map((day) => (
                      <TimelineDay key={day.date} day={day} done={doneSet.has(day.date)} />
                    ))}
                  </ol>
                )}
              </Short>
            </section>
          )}

          {past.length > 0 && (
            <section aria-labelledby="plan-past-heading">
              <h2 id="plan-past-heading" className="sr">
                Past days
              </h2>
              <details className="st-details">
                <summary>
                  <ChevronRight aria-hidden="true" />
                  <span>
                    Past days ({pastDoneCount} of {past.length} done)
                  </span>
                </summary>
                <ol className="st-timeline">
                  {past.map((day) => (
                    <TimelineDay key={day.date} day={day} done={doneSet.has(day.date)} />
                  ))}
                </ol>
              </details>
            </section>
          )}
        </div>

        <aside className="st-col-side">
          {days.length > 0 && (
            <section className="st-card quiet st-stack" aria-label="Plan progress">
              <div className="st-split">
                <Ring
                  value={doneCount}
                  max={days.length}
                  display={`${doneCount}/${days.length}`}
                  sub="done"
                  tone={doneCount >= days.length ? "good" : "pine"}
                  label="Plan days completed"
                  valueText={`${doneCount} of ${days.length} days done`}
                />
                <div className="st-head-text">
                  <p>
                    <strong>
                      {doneCount} of {days.length} {days.length === 1 ? "day" : "days"} done
                    </strong>
                  </p>
                  <p className="st-small">{driveSummary}</p>
                </div>
              </div>
            </section>
          )}

          {!state.ratings ? (
            <section className="st-card quiet st-tight">
              <p className="st-small">
                This plan uses an even starting mix for {company.name}.{" "}
                <Link to={`/check?company=${company.id}`} className="st-link">
                  Take the 5-minute check
                </Link>{" "}
                to focus it on your weak areas.
              </p>
            </section>
          ) : (
            <section className="st-card quiet st-tight">
              <p className="st-small">
                Want to re-order your plan?{" "}
                <Link to={`/check?company=${company.id}`} className="st-link">
                  Retake the 5-minute check
                </Link>
              </p>
            </section>
          )}
        </aside>
      </div>
    </Page>
  );
}
