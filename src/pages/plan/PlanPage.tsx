import { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, Flame } from "lucide-react";
import Header from "@/components/Header";
import SEO from "@/components/SEO";
import LegalNote from "@/components/LegalNote";
import { useGsapReveal } from "@/hooks/useGsapReveal";
import { track } from "@/lib/analytics";
import {
  COMPANIES, SKILLS, SKILL_IDS, addDays, buildPlan, daysBetween, gaps, getCompany, readiness, streak, todayISO,
  type Ratings, type SkillId,
} from "@/lib/companies";
import { BTN, DISPLAY, SHEET, WRAP } from "../companies/ui";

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
    if (!getCompany(s.company) || !/^\d{4}-\d{2}-\d{2}$/.test(s.drive) || !/^\d{4}-\d{2}-\d{2}$/.test(s.start)) return null;
    return { ...s, ratings: { ...blank(), ...s.ratings }, done: Array.isArray(s.done) ? s.done : [] };
  } catch {
    return null;
  }
};

const store = (s: Saved | null) => {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch { /* private mode: the plan still works for this visit */ }
};

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

const RATING_WORDS = ["", "Not started", "Shaky", "Okay", "Good", "Strong"];

const PlanPage = () => {
  const [params] = useSearchParams();
  const page = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState<Saved | null>(load);
  const [editing, setEditing] = useState(() => !load());
  useGsapReveal(page, [editing]);

  const today = todayISO();
  const tomorrow = addDays(today, 1);

  const [company, setCompany] = useState(() => getCompany(params.get("company") ?? "")?.id ?? saved?.company ?? "");
  const [drive, setDrive] = useState(saved?.drive ?? "");
  const [ratings, setRatings] = useState<Ratings>(saved?.ratings ?? blank());
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!getCompany(company)) return setError("Choose a company.");
    if (!drive || daysBetween(today, drive) < 1) return setError("Choose a drive date that is after today.");
    const next: Saved = {
      company, drive, ratings,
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
      c, plan,
      score: readiness(c, saved.ratings),
      gap: gaps(c, saved.ratings).slice(0, 3),
      daysLeft: daysBetween(today, saved.drive),
      streak: streak(saved.done, today),
    };
  }, [saved, today]);

  const toggle = (date: string) => {
    if (!saved) return;
    const done = saved.done.includes(date) ? saved.done.filter((d) => d !== date) : [...saved.done, date];
    const next = { ...saved, done };
    store(next);
    setSaved(next);
    if (!saved.done.includes(date)) track("plan_day_done", { company: saved.company });
  };

  const reset = () => {
    store(null);
    setSaved(null);
    setEditing(true);
    setDrive("");
    setRatings(blank());
  };

  return (
    <div ref={page} className="min-h-screen bg-[var(--color-paper)] font-sans text-[var(--color-ink)]">
      <SEO
        title="My Placement Plan: a daily 20-minute plan for any IT drive | Harry The Blaze"
        description="Pick your company and drive date, rate your skills, and get a readiness estimate and a day-by-day 20-minute practice plan."
      />
      <Header />
      <main className={`${WRAP} pb-16 pt-28 lg:pt-32`}>
        {editing || !view ? (
          <>
            <p data-intro className="text-base font-medium text-[var(--color-muted)]">My Placement Plan</p>
            <h1 data-intro className={`${DISPLAY} mt-3 text-[clamp(2.6rem,6vw,5rem)] leading-[0.92]`}>
              Twenty minutes a day,
              <em className="block">until the drive.</em>
            </h1>
            <p data-intro className="mt-5 max-w-[56ch] text-lg leading-snug">
              Pick your company and drive date, then rate yourself honestly. We turn that into a readiness estimate and a day-by-day plan.
              It is saved on this device, no account needed.
            </p>

            <form onSubmit={submit} className="mt-10 grid max-w-[760px] gap-8" noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-semibold">
                  Company
                  <select
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className={`${SHEET} rounded-xl px-3 py-3 text-base font-normal`}
                  >
                    <option value="">Choose one</option>
                    {COMPANIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm font-semibold">
                  Drive or test date
                  <input
                    type="date"
                    min={tomorrow}
                    value={drive}
                    onChange={(e) => setDrive(e.target.value)}
                    className={`${SHEET} rounded-xl px-3 py-3 text-base font-normal`}
                  />
                </label>
              </div>

              <div className="grid gap-5">
                <h2 className="text-lg font-semibold">How ready do you feel?</h2>
                {SKILL_IDS.map((s: SkillId) => (
                  <fieldset key={s} className={`${SHEET} rounded-[20px] p-5`}>
                    <legend className="px-1 text-base font-semibold">{SKILLS[s].label}</legend>
                    <p className="text-sm text-[var(--color-muted)]">{SKILLS[s].prompt}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2" role="radiogroup" aria-label={SKILLS[s].label}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={ratings[s] === n}
                          onClick={() => setRatings((r) => ({ ...r, [s]: n }))}
                          className={`h-11 w-11 rounded-full text-base font-semibold ${ratings[s] === n ? "bg-[var(--color-ink)] text-[var(--color-paper)]" : "bg-[var(--color-paper)]"}`}
                        >
                          {n}
                        </button>
                      ))}
                      <span className="ml-1 text-sm text-[var(--color-muted)]">{RATING_WORDS[ratings[s]]}</span>
                    </div>
                  </fieldset>
                ))}
              </div>

              {error && <p role="alert" className="text-sm font-semibold text-[var(--color-accent-ink,#9a3412)]">{error}</p>}
              <div className="flex flex-wrap items-center gap-4">
                <button type="submit" className={`${BTN} bg-[var(--color-accent)]`}>
                  Build my plan <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
                {saved && (
                  <button type="button" onClick={() => setEditing(false)} className="text-sm font-semibold underline underline-offset-4">
                    Back to my plan
                  </button>
                )}
              </div>
            </form>
          </>
        ) : (
          <>
            <p data-intro className="text-base font-medium text-[var(--color-muted)]">My Placement Plan · {view.c.name}</p>
            <h1 data-intro className={`${DISPLAY} mt-3 text-[clamp(2.6rem,6vw,5rem)] leading-[0.92]`}>
              {view.daysLeft > 0 ? `${view.daysLeft} day${view.daysLeft === 1 ? "" : "s"} to go` : "The drive date has passed"}
            </h1>

            {view.daysLeft <= 0 ? (
              <div className="mt-6">
                <p className="max-w-[56ch] text-lg leading-snug">Set a new date to get a fresh plan.</p>
                <button type="button" onClick={() => setEditing(true)} className={`${BTN} mt-6 bg-[var(--color-accent)]`}>Update my plan</button>
              </div>
            ) : (
              <>
                <section data-intro className="mt-8 grid gap-5 lg:grid-cols-3" aria-label="Summary">
                  <div className={`${SHEET} rounded-[20px] p-6`}>
                    <p className="text-sm font-semibold text-[var(--color-muted)]">Readiness estimate</p>
                    <p className="mt-1 font-display text-7xl leading-none">{view.score}<span className="text-3xl">/100</span></p>
                    <p className="mt-3 text-sm text-[var(--color-muted)]">
                      Based on how you rated yourself, weighted by what {view.c.name} leans on. It is an estimate of how prepared you feel,
                      not a test result or a prediction.
                    </p>
                  </div>
                  <div className={`${SHEET} rounded-[20px] p-6`}>
                    <p className="text-sm font-semibold text-[var(--color-muted)]">Biggest gaps</p>
                    {view.gap.length ? (
                      <ol className="mt-2 grid gap-2">
                        {view.gap.map((g) => (
                          <li key={g.skill}>
                            <Link to={SKILLS[g.skill].practice.to} className="text-base font-semibold underline underline-offset-4">
                              {SKILLS[g.skill].label}
                            </Link>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="mt-2 text-base">You rated yourself strong everywhere. Use the plan to stay sharp.</p>
                    )}
                  </div>
                  <div className={`${SHEET} rounded-[20px] p-6`}>
                    <p className="text-sm font-semibold text-[var(--color-muted)]">Streak</p>
                    <p className="mt-1 flex items-center gap-2 font-display text-7xl leading-none">
                      <Flame className="h-10 w-10 text-[var(--color-accent)]" aria-hidden />{view.streak}
                    </p>
                    <p className="mt-3 text-sm text-[var(--color-muted)]">Days in a row you ticked off. Miss a day and it starts again.</p>
                  </div>
                </section>

                <section className="mt-12" aria-labelledby="days-title">
                  <h2 id="days-title" className={`${DISPLAY} text-[clamp(1.8rem,4vw,3rem)]`}>Your daily plan</h2>
                  {daysBetween(saved!.start, saved!.drive) > view.plan.length && (
                    <p className="mt-2 text-sm text-[var(--color-muted)]">Showing the first {view.plan.length} days. Come back and update the plan as the drive gets closer.</p>
                  )}
                  <ol className="mt-6 grid max-w-[820px] gap-3">
                    {view.plan.map((d) => {
                      const done = saved!.done.includes(d.date);
                      const isToday = d.date === today;
                      const future = d.date > today;
                      return (
                        <li
                          key={d.date}
                          className={`${SHEET} flex items-start gap-4 rounded-[20px] p-4 ${isToday ? "outline outline-2 outline-[var(--color-accent)]" : ""} ${future ? "opacity-70" : ""}`}
                        >
                          <button
                            type="button"
                            onClick={() => toggle(d.date)}
                            aria-pressed={done}
                            aria-label={`${done ? "Unmark" : "Mark"} ${fmt(d.date)} as done`}
                            disabled={future}
                            className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[var(--color-ink)] ${done ? "bg-[var(--color-ink)] text-[var(--color-paper)]" : ""} disabled:opacity-40`}
                          >
                            {done && <Check className="h-5 w-5" aria-hidden />}
                          </button>
                          <div>
                            <p className="text-sm font-semibold text-[var(--color-muted)]">
                              {isToday ? "Today" : fmt(d.date)}
                              {d.skill ? ` · ${SKILLS[d.skill].label}` : d.kind === "rest" ? " · Rest" : " · Revision"}
                            </p>
                            <p className="mt-0.5 text-base leading-snug">{d.title}</p>
                            {d.skill && (
                              <Link to={SKILLS[d.skill].practice.to} className="mt-1 inline-block text-sm font-semibold underline underline-offset-4">
                                {SKILLS[d.skill].practice.label}
                              </Link>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </section>

                <div className="mt-10 flex flex-wrap items-center gap-5">
                  <button type="button" onClick={() => setEditing(true)} className={`${BTN} bg-[var(--color-paper-3)]`}>Update my ratings</button>
                  <Link to={`/companies/${view.c.id}`} className="text-sm font-semibold underline underline-offset-4">{view.c.name} overview</Link>
                  <Link to="/connect" className="text-sm font-semibold underline underline-offset-4">Talk to someone placed</Link>
                  <button type="button" onClick={reset} className="text-sm font-semibold text-[var(--color-muted)] underline underline-offset-4">Start over</button>
                </div>
              </>
            )}
          </>
        )}
        <LegalNote className="mt-14" />
      </main>
    </div>
  );
};

export default PlanPage;
