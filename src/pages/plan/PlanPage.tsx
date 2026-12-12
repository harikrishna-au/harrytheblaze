import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, Flame } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import { CANDIDATE_LOADED, saveCandidatePart } from "@/app/candidateSync";
import { useAuth } from "@clerk/clerk-react";
import AiCoachCard from "./AiCoachCard";
import { trackStudentEvent } from "@/lib/agents";
import { track } from "@/lib/analytics";
import {
  COMPANIES,
  SKILLS,
  SKILL_IDS,
  addDays,
  buildPlan,
  daysBetween,
  gaps,
  getCompany,
  readiness,
  streak,
  todayISO,
  type Ratings,
  type SkillId,
} from "@/lib/companies";

const KEY = "htb_plan_v1";

interface Saved {
  company: string;
  drive: string;
  start: string;
  ratings: Ratings;
  done: string[];
}

const blank = (): Ratings => Object.fromEntries(SKILL_IDS.map((s) => [s, 3])) as Ratings;

const load = (): Saved | null => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Saved;
    if (
      !getCompany(s.company) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(s.drive) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(s.start)
    )
      return null;
    return {
      ...s,
      ratings: { ...blank(), ...s.ratings },
      done: Array.isArray(s.done) ? s.done : [],
    };
  } catch {
    return null;
  }
};

const store = (s: Saved | null) => {
  saveCandidatePart("plan", s);
};

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

const RATING_WORDS = ["", "Not started", "Shaky", "Okay", "Good", "Strong"];

const PlanPage = () => {
  const [params] = useSearchParams();
  const { getToken } = useAuth();
  const [saved, setSaved] = useState<Saved | null>(load);
  const [editing, setEditing] = useState(() => !load());

  const today = todayISO();
  const tomorrow = addDays(today, 1);

  const [company, setCompany] = useState(
    () => getCompany(params.get("company") ?? "")?.id ?? saved?.company ?? "",
  );
  const [drive, setDrive] = useState(saved?.drive ?? "");
  const [ratings, setRatings] = useState<Ratings>(saved?.ratings ?? blank());
  const [error, setError] = useState("");

  useEffect(() => {
    const sync = () => {
      const next = load();
      setSaved(next);
      setEditing(!next);
      if (next) {
        setCompany(next.company);
        setDrive(next.drive);
        setRatings(next.ratings);
      }
    };
    window.addEventListener(CANDIDATE_LOADED, sync);
    return () => window.removeEventListener(CANDIDATE_LOADED, sync);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!getCompany(company)) return setError("Choose a company.");
    if (!drive || daysBetween(today, drive) < 1)
      return setError("Choose a drive date that is after today.");
    const next: Saved = {
      company,
      drive,
      ratings,
      start: saved && saved.company === company && saved.drive === drive ? saved.start : today,
      done: saved && saved.company === company && saved.drive === drive ? saved.done : [],
    };
    setError("");
    store(next);
    setSaved(next);
    setEditing(false);
    track("plan_created", { company, days_left: daysBetween(today, drive) });
    window.scrollTo({ top: 0 });
  };

  const view = useMemo(() => {
    if (!saved) return null;
    const c = getCompany(saved.company)!;
    const plan = buildPlan(c, saved.ratings, saved.start, saved.drive);
    return {
      c,
      plan,
      score: readiness(c, saved.ratings),
      gap: gaps(c, saved.ratings).slice(0, 3),
      daysLeft: daysBetween(today, saved.drive),
      streak: streak(saved.done, today),
      missed: plan.filter(
        (d) => d.date < today && d.kind !== "rest" && !saved.done.includes(d.date),
      ).length,
    };
  }, [saved, today]);

  const toggle = (date: string) => {
    if (!saved) return;
    const done = saved.done.includes(date)
      ? saved.done.filter((d) => d !== date)
      : [...saved.done, date];
    const next = { ...saved, done };
    store(next);
    setSaved(next);
    if (!saved.done.includes(date)) {
      track("plan_day_done", { company: saved.company });
      trackStudentEvent({ kind: "plan_day_done", company: saved.company }, () => getToken());
    }
  };

  const reset = () => {
    store(null);
    setSaved(null);
    setEditing(true);
    setDrive("");
    setRatings(blank());
  };

  return (
    <AppShell>
      <SEO
        title="My Placement Plan: a daily 20-minute plan for any IT drive | you’re selected"
        description="Pick your company and drive date, rate your skills, and get a readiness estimate and a day-by-day 20-minute practice plan."
      />
      <div className="ws-page">
        {editing || !view ? (
          <>
            <p className="ws-kicker">Your starting assessment</p>
            <h1 className="ws-h1">
              Twenty minutes a day, <em>until the drive</em>
            </h1>
            <p className="ws-sub">
              Pick your company and drive date, then rate yourself honestly. We turn that into a
              readiness estimate and a day-by-day plan. Sign in to keep it across devices.
            </p>

            <form onSubmit={submit} className="ws-form" noValidate>
              <div className="ws-fields">
                <label className="ws-field">
                  Company
                  <select
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="ws-select"
                  >
                    <option value="">Choose one</option>
                    {COMPANIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ws-field">
                  Drive or test date
                  <input
                    type="date"
                    min={tomorrow}
                    value={drive}
                    onChange={(e) => setDrive(e.target.value)}
                    className="ws-input"
                  />
                </label>
              </div>

              <div style={{ display: "grid", gap: 12 }}>
                <h2 className="ws-h2">How ready do you feel?</h2>
                {SKILL_IDS.map((s: SkillId) => (
                  <fieldset key={s} className="ws-rate">
                    <legend>{SKILLS[s].label}</legend>
                    <p>{SKILLS[s].prompt}</p>
                    <div className="scale">
                      <div className="seg" role="radiogroup" aria-label={SKILLS[s].label}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={ratings[s] === n}
                            onClick={() => setRatings((r) => ({ ...r, [s]: n }))}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                      <span className="ws-muted">{RATING_WORDS[ratings[s]]}</span>
                    </div>
                  </fieldset>
                ))}
              </div>

              {error && (
                <p role="alert" className="ws-err">
                  {error}
                </p>
              )}
              <div className="ws-acts" style={{ marginTop: 0 }}>
                <button type="submit" className="ws-btn primary">
                  Build my plan <ArrowRight aria-hidden />
                </button>
                {saved && (
                  <button type="button" onClick={() => setEditing(false)} className="ws-btn ghost">
                    Back to my plan
                  </button>
                )}
              </div>
            </form>
          </>
        ) : (
          <>
            <p className="ws-kicker">My placement plan · {view.c.name}</p>
            <h1 className="ws-h1">
              {view.daysLeft > 0 ? (
                <>
                  {view.daysLeft} day{view.daysLeft === 1 ? "" : "s"} <em>to go</em>
                </>
              ) : (
                "The drive date has passed"
              )}
            </h1>

            {view.daysLeft <= 0 ? (
              <>
                <p className="ws-sub">Set a new date to get a fresh plan.</p>
                <div className="ws-acts">
                  <button type="button" onClick={() => setEditing(true)} className="ws-btn primary">
                    Update my plan
                  </button>
                </div>
              </>
            ) : (
              <>
                <section className="ws-trio" aria-label="Summary">
                  <div className="ws-card">
                    <p className="ws-faint">Readiness estimate</p>
                    <p className="big">
                      {view.score}
                      <small>/100</small>
                    </p>
                    <span className="ws-bar" role="img" aria-label={`${view.score} out of 100`}>
                      <i style={{ width: `${view.score}%` }} />
                    </span>
                    <p className="ws-faint" style={{ marginTop: 6 }}>
                      Based on how you rated yourself, weighted by what {view.c.name} leans on. It
                      is an estimate of how prepared you feel, not a test result or a prediction.
                    </p>
                  </div>
                  <div className="ws-card">
                    <p className="ws-faint">Biggest gaps</p>
                    {view.gap.length ? (
                      <ol style={{ margin: "4px 0 0", paddingLeft: 20, display: "grid", gap: 6 }}>
                        {view.gap.map((g) => (
                          <li key={g.skill}>
                            <Link to={SKILLS[g.skill].practice.to} className="ws-link">
                              {SKILLS[g.skill].label}
                            </Link>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p>You rated yourself strong everywhere. Use the plan to stay sharp.</p>
                    )}
                  </div>
                  <div className="ws-card">
                    <p className="ws-faint">Plan streak</p>
                    <p className="big">
                      <Flame aria-hidden />
                      {view.streak}
                    </p>
                    <p className="ws-faint">
                      Days in a row you ticked off. Miss a day and it starts again.
                    </p>
                  </div>
                </section>

                <AiCoachCard
                  day={today}
                  facts={{
                    company: view.c.id,
                    daysLeft: view.daysLeft,
                    readiness: view.score,
                    gaps: view.gap.map((g) => g.skill),
                    streak: view.streak,
                    doneToday: saved!.done.includes(today),
                    missedDays: Math.min(21, view.missed),
                  }}
                />

                <section className="ws-sec" aria-labelledby="days-title">
                  <h2 id="days-title" className="ws-h2">
                    Your daily plan
                  </h2>
                  {daysBetween(saved!.start, saved!.drive) > view.plan.length && (
                    <p className="ws-faint">
                      Showing the first {view.plan.length} days. Come back and update the plan as
                      the drive gets closer.
                    </p>
                  )}
                  <ol className="ws-days">
                    {view.plan.map((d) => {
                      const done = saved!.done.includes(d.date);
                      const isToday = d.date === today;
                      const future = d.date > today;
                      return (
                        <li
                          key={d.date}
                          className="ws-day"
                          data-today={isToday}
                          data-future={future}
                        >
                          <button
                            type="button"
                            onClick={() => toggle(d.date)}
                            aria-pressed={done}
                            aria-label={`${done ? "Unmark" : "Mark"} ${fmt(d.date)} as done`}
                            disabled={future}
                          >
                            <span className="ws-tick" data-on={done}>
                              {done && <Check strokeWidth={3} aria-hidden />}
                            </span>
                          </button>
                          <div>
                            <p className="when">
                              {isToday ? "Today" : fmt(d.date)}
                              {d.skill
                                ? ` · ${SKILLS[d.skill].label}`
                                : d.kind === "rest"
                                  ? " · Rest"
                                  : " · Revision"}
                            </p>
                            <p className="task">{d.title}</p>
                            {d.skill && (
                              <Link
                                to={SKILLS[d.skill].practice.to}
                                className="ws-link"
                                style={{ fontSize: 13 }}
                              >
                                {SKILLS[d.skill].practice.label}
                              </Link>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </section>

                <div className="ws-acts" style={{ marginTop: 24 }}>
                  <button type="button" onClick={() => setEditing(true)} className="ws-btn">
                    Update my ratings
                  </button>
                  <Link to={`/companies/${view.c.id}`} className="ws-link">
                    {view.c.name} overview
                  </Link>
                  <Link to="/connect" className="ws-link">
                    Talk to someone placed
                  </Link>
                  <button type="button" onClick={reset} className="ws-link ws-faint">
                    Start over
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
};

export default PlanPage;
