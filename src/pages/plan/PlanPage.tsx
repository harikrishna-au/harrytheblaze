import { practiceLink } from "@/lib/nextAction";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, Flame, Share2, Sparkles } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import { CANDIDATE_LOADED, saveCandidatePart } from "@/app/candidateSync";
import { usePractice } from "@/app/practice";
import { useAuth } from "@clerk/clerk-react";
import AiCoachCard from "./AiCoachCard";
import DiagnosticFlow from "./DiagnosticFlow";
import WeeklyShareCard from "./WeeklyShareCard";
import { summarizeReadiness, type DiagnosticRecord, type SavedPlan } from "./diagnostic";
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
  streak,
  todayISO,
  type Ratings,
  type SkillId,
} from "@/lib/companies";

const KEY = "htb_plan_v1";
/** Plan length used when the student has not given a drive date yet. */
const ASSUMED_DAYS = 14;

type Saved = SavedPlan;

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
  const { isPremium } = usePremiumStatus();
  const [params, setParams] = useSearchParams();
  const requested = getCompany(params.get("company") ?? "")?.id;
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const { dates: activityDates } = usePractice();
  const [saved, setSaved] = useState<Saved | null>(load);
  // A link for another company opens the form for it instead of the plan already saved.
  const [editing, setEditing] = useState(
    () => !saved || (!!requested && requested !== saved.company),
  );
  const [diagCompany, setDiagCompany] = useState<string | null>(null);
  const [showShareCard, setShowShareCard] = useState(() => params.get("share") === "1");

  const today = todayISO();
  const tomorrow = addDays(today, 1);

  const [company, setCompany] = useState(() => requested ?? saved?.company ?? "");
  const [drive, setDrive] = useState(() =>
    saved && !saved.provisional && (!requested || requested === saved.company) ? saved.drive : "",
  );
  const [ratings, setRatings] = useState<Ratings>(saved?.ratings ?? blank());
  const [error, setError] = useState("");

  useEffect(() => {
    if (params.get("share") === "1" && saved) {
      setShowShareCard(true);
    }
  }, [params, saved]);

  const autoStart = params.get("diagnostic") === "1" ? (requested ?? saved?.company) : undefined;
  useEffect(() => {
    if (autoStart) openDiagnostic(autoStart);
  }, [autoStart]);

  useEffect(() => {
    const sync = () => {
      const next = load();
      setSaved(next);
      const otherCompany = !!requested && requested !== next?.company;
      setEditing(!next || otherCompany);
      if (next && !otherCompany) {
        setCompany(next.company);
        setDrive(next.provisional ? "" : next.drive);
        setRatings(next.ratings);
      }
    };
    window.addEventListener(CANDIDATE_LOADED, sync);
    return () => window.removeEventListener(CANDIDATE_LOADED, sync);
  }, [requested]);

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
      diagnostic: saved && saved.company === company ? saved.diagnostic : undefined,
    };
    setError("");
    store(next);
    setSaved(next);
    setEditing(false);
    track("plan_created", { company, days_left: daysBetween(today, drive) });
    window.scrollTo({ top: 0 });
  };

  const openDiagnostic = (id: string) => {
    setError("");
    setDiagCompany(id);
    track("diagnostic_started", { company: id });
    window.scrollTo({ top: 0 });
  };

  const startDiagnostic = () => {
    const id = editing ? company : (saved?.company ?? company);
    if (!getCompany(id)) return setError("Choose a company first before starting the diagnostic.");
    openDiagnostic(id);
  };

  /** Drops ?diagnostic=1 so finishing, leaving or refreshing does not reopen the test. */
  const closeDiagnostic = () => {
    setDiagCompany(null);
    setParams({}, { replace: true });
  };

  const completeDiagnostic = (testedRatings: Ratings, diagnostic: DiagnosticRecord) => {
    if (!diagCompany) return;
    const previous = saved?.company === diagCompany ? saved : null;
    const wanted = editing ? drive : (previous?.drive ?? "");
    // No date yet is fine: assume two weeks and say so, instead of blocking the result.
    const known = !!wanted && daysBetween(today, wanted) >= 1;
    const activeDrive = known ? wanted : addDays(today, ASSUMED_DAYS);
    const samePlan = previous?.drive === activeDrive ? previous : null;
    const provisional = known ? !editing && samePlan?.provisional : true;
    const next: Saved = {
      company: diagCompany,
      drive: activeDrive,
      ...(provisional ? { provisional } : {}),
      ratings: testedRatings,
      start: samePlan?.start ?? today,
      done: samePlan?.done ?? [],
      diagnostic,
    };
    setCompany(diagCompany);
    setDrive(provisional ? "" : activeDrive);
    setRatings(testedRatings);
    store(next);
    setSaved(next);
    setEditing(false);
    closeDiagnostic();
    track("diagnostic_completed", {
      company: diagCompany,
      baseline_score: diagnostic.baselineReadiness,
      accuracy: diagnostic.overallAccuracy,
    });
    window.scrollTo({ top: 0 });
  };

  const view = useMemo(() => {
    if (!saved) return null;
    const c = getCompany(saved.company)!;
    const plan = buildPlan(c, saved.ratings, saved.start, saved.drive);
    const summary = summarizeReadiness(c, saved, today);
    return {
      c,
      plan,
      summary,
      score: summary.current,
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
        {diagCompany && getCompany(diagCompany) ? (
          <>
            <p className="ws-kicker">Free 5-minute check · {getCompany(diagCompany)!.name}</p>
            <h1 className="ws-h1" style={{ marginBottom: 12 }}>
              Test your current readiness
            </h1>
            <DiagnosticFlow
              company={getCompany(diagCompany)!}
              replaces={
                saved && saved.company !== diagCompany ? getCompany(saved.company)?.name : undefined
              }
              onComplete={completeDiagnostic}
              onCancel={closeDiagnostic}
            />
          </>
        ) : editing || !view ? (
          <>
            <p className="ws-kicker">Your starting assessment</p>
            <h1 className="ws-h1">
              Twenty minutes a day, <em>until the drive</em>
            </h1>
            <p className="ws-sub">
              Pick your company and take the free 5-minute check. No drive date yet? You can add it
              later. You get a readiness score and a day-by-day plan.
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

              <section
                aria-labelledby="diag-banner-h"
                className="flex flex-col justify-between gap-4 border-2 border-[var(--line-strong)] bg-[var(--surface)] p-4 shadow-[var(--shadow-widget)] sm:flex-row sm:items-center sm:p-5"
              >
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 bg-[var(--agni)] px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--on-agni)]">
                    <Sparkles size={12} aria-hidden />
                    Recommended · 5 mins
                  </span>
                  <h2 id="diag-banner-h" className="ws-h2 mt-2">
                    Take the baseline diagnostic instead of guessing
                  </h2>
                  <p className="mt-1 text-[13.5px] leading-snug text-[var(--ink-2)]">
                    10 quick questions across Aptitude, Reasoning, Cognitive speed, Coding &amp;
                    Communication. Auto-fills your real Readiness Score and builds your daily plan.
                  </p>
                  <details className="mt-2 text-[13.5px]">
                    <summary className="min-h-[44px] cursor-pointer py-3 font-semibold">
                      See an example result
                    </summary>
                    <p className="text-[var(--ink-2)]">Made-up numbers, to show what you get:</p>
                    <ul className="mt-1 list-disc pl-5 text-[var(--ink-2)]">
                      <li>Readiness: 54 out of 100</li>
                      <li>Strongest: Aptitude, 100%. Weakest: Coding, 50%</li>
                      <li>Today: 25 minutes on arrays, then one speaking round</li>
                    </ul>
                  </details>
                </div>
                <button type="button" onClick={startDiagnostic} className="ws-btn primary shrink-0">
                  Start 5-min Diagnostic <ArrowRight aria-hidden />
                </button>
              </section>

              <details>
                <summary className="min-h-[44px] cursor-pointer py-3 font-semibold">
                  Or rate yourself instead (1 to 5)
                </summary>
                <div style={{ display: "grid", gap: 12 }}>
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
              </details>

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
              {saved?.provisional ? (
                view.daysLeft > 0 ? (
                  "Your two-week plan"
                ) : (
                  "Your two weeks are up"
                )
              ) : view.daysLeft > 0 ? (
                <>
                  {view.daysLeft} day{view.daysLeft === 1 ? "" : "s"} <em>to go</em>
                </>
              ) : (
                "The drive date has passed"
              )}
            </h1>

            {saved?.provisional && view.daysLeft > 0 && (
              <p className="ws-sub">
                We assumed your test is two weeks away.{" "}
                <button type="button" onClick={() => setEditing(true)} className="ws-link">
                  Set your real date
                </button>
              </p>
            )}

            {isLoaded && !isSignedIn && (
              <section
                aria-labelledby="save-plan-h"
                className="mt-4 flex flex-col justify-between gap-4 border-2 border-[var(--line-strong)] bg-[var(--surface)] p-4 shadow-[var(--shadow-widget)] sm:flex-row sm:items-center sm:p-5"
              >
                <div className="min-w-0">
                  <h2 id="save-plan-h" className="ws-h2">
                    Keep your score and plan
                  </h2>
                  <p className="mt-1 text-[13.5px] leading-snug text-[var(--ink-2)]">
                    They are only on this device for now. A free account saves them.
                  </p>
                </div>
                <Link
                  to="/login?return_to=%2Fplan"
                  onClick={() => track("plan_save_click", { company: view.c.id })}
                  className="ws-btn primary shrink-0"
                >
                  Save my plan, free <ArrowRight aria-hidden />
                </Link>
              </section>
            )}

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
                    <div className="flex items-center justify-between gap-2">
                      <p className="ws-faint">Readiness score</p>
                      <span className="border border-[var(--line-strong)] bg-[var(--agni)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--on-agni)]">
                        {view.summary.tier}
                      </span>
                    </div>
                    <p className="big">
                      {view.score}
                      <small>/100</small>
                    </p>
                    <span className="ws-bar" role="img" aria-label={`${view.score} out of 100`}>
                      <i style={{ width: `${view.score}%` }} />
                    </span>
                    <p className="ws-faint" style={{ marginTop: 6 }}>
                      {view.summary.baseline !== null ? (
                        <>
                          Tested baseline <b>{view.summary.baseline}%</b>
                          {view.summary.earnedBonus > 0
                            ? ` + ${view.summary.earnedBonus}% from consistency.`
                            : "."}{" "}
                          Independent prep score for {view.c.name}.
                        </>
                      ) : (
                        <>
                          Self-rated estimate for {view.c.name}.{" "}
                          <button
                            type="button"
                            onClick={startDiagnostic}
                            className="ws-link"
                            style={{ fontWeight: 600 }}
                          >
                            Take 5-min diagnostic →
                          </button>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="ws-card">
                    <p className="ws-faint">Biggest gaps &amp; next action</p>
                    {view.gap.length ? (
                      <ol style={{ margin: "4px 0 0", paddingLeft: 20, display: "grid", gap: 6 }}>
                        {view.gap.map((g) => (
                          <li key={g.skill}>
                            <Link
                              to={practiceLink(g.skill, view.c, isPremium).to}
                              className="ws-link"
                            >
                              {SKILLS[g.skill].label}
                            </Link>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p>You scored strong everywhere. Use the plan to stay sharp.</p>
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
                    {!saved!.provisional && (
                      <div className="foot">
                        <button
                          type="button"
                          onClick={() => setShowShareCard(true)}
                          className="ws-btn w-full justify-center"
                          style={{ minHeight: 38, fontSize: 13 }}
                        >
                          <Share2 size={14} aria-hidden />
                          Share weekly card
                        </button>
                      </div>
                    )}
                  </div>
                </section>

                {!saved!.provisional && (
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
                )}

                <section className="ws-sec" aria-labelledby="days-title">
                  <h2 id="days-title" className="ws-h2">
                    Your daily plan
                  </h2>
                  {/* Only when days still ahead outrun the plan, not when the plan simply started earlier. */}
                  {daysBetween(today, saved!.drive) >
                    view.plan.filter((d) => d.date >= today).length && (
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
                                to={practiceLink(d.skill, view.c, isPremium).to}
                                className="ws-link"
                                style={{ fontSize: 13 }}
                              >
                                {practiceLink(d.skill, view.c, isPremium).label}
                              </Link>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </section>

                <div className="ws-acts" style={{ marginTop: 24 }}>
                  <button type="button" onClick={startDiagnostic} className="ws-btn primary">
                    <Sparkles size={15} aria-hidden />
                    {saved?.diagnostic ? "Retake 5-min diagnostic" : "Take 5-min diagnostic"}
                  </button>
                  {!saved!.provisional && (
                    <button type="button" onClick={() => setShowShareCard(true)} className="ws-btn">
                      <Share2 size={15} aria-hidden />
                      Weekly card
                    </button>
                  )}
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
      {showShareCard && view && saved && !saved.provisional && (
        <WeeklyShareCard
          company={view.c}
          daysLeft={view.daysLeft}
          today={today}
          streakCount={view.streak}
          doneDates={saved.done}
          activityDates={activityDates}
          summary={view.summary}
          topGapSkill={view.gap[0]?.skill}
          onClose={() => setShowShareCard(false)}
        />
      )}
    </AppShell>
  );
};

export default PlanPage;
