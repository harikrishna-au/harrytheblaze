import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { Check, ExternalLink, Share2, Sparkles } from "lucide-react";
import SEO from "@/components/SEO";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { useCodingProgress } from "@/hooks/useCodingProgress";
import { useActivityResults } from "@/hooks/useActivityResults";
import { diagnosticPath, readTarget } from "@/lib/targetCompany";
import { COMPANIES, SKILLS, SKILL_IDS, buildPlan, daysBetween, getCompany } from "@/lib/companies";
import { CODING_TOPICS, FREE_IDS } from "@/pages/coding-questions/data";
import { summarizeReadiness, weakestActionSummary, type SavedPlan } from "@/pages/plan/diagnostic";
import AppShell from "./AppShell";
import { CANDIDATE_LOADED } from "./candidateSync";
import Register from "./Register";
import { dailyProblem, sourceName, usePractice } from "./practice";
import { useJourney } from "./journey";
import { useOnboarding } from "./onboarding";
import { formatBestScore } from "@/lib/activityResults";

/** Where each company's own communication round saves its result. */
const COMMUNICATION_ROUND: Record<string, string> = {
  accenture: "/game/communication",
  cognizant: "/game/communication-p2",
  capgemini: "/game/communication-capgemini",
};

const loadPlan = (): SavedPlan | null => {
  try {
    const p = JSON.parse(localStorage.getItem("htb_plan_v1") || "null");
    return p && getCompany(p.company) && p.drive && p.start ? (p as SavedPlan) : null;
  } catch {
    return null;
  }
};

export default function TodayPage() {
  const { isSignedIn } = useAuth();
  const { isPremium } = usePremiumStatus();
  const { done, toggle } = useCodingProgress();
  const { dates, today, streak, longest, record, undo } = usePractice();

  const canSee = (id: string) => isPremium || FREE_IDS.has(id);
  const daily = useMemo(() => dailyProblem(today, canSee), [today, isPremium]); // eslint-disable-line react-hooks/exhaustive-deps
  const [plan, setPlan] = useState(loadPlan);
  useEffect(() => {
    const sync = () => setPlan(loadPlan());
    window.addEventListener(CANDIDATE_LOADED, sync);
    return () => window.removeEventListener(CANDIDATE_LOADED, sync);
  }, []);
  const journey = useJourney();
  const results = useActivityResults();
  const { answers } = useOnboarding();

  // The company this student is preparing for: their plan, then the page they came from, then sign-up.
  const target =
    getCompany(plan?.company) ?? readTarget() ?? getCompany(answers?.companies?.[0]) ?? null;

  const planInfo = useMemo(() => {
    if (!plan) return null;
    const c = getCompany(plan.company)!;
    const left = daysBetween(today, plan.drive);
    const task = buildPlan(c, plan.ratings, plan.start, plan.drive).find((d) => d.date === today);
    const summary = summarizeReadiness(c, plan, today);
    const topGap = weakestActionSummary(c, plan.ratings)[0] ?? null;
    return { c, left, task, doneToday: plan.done.includes(today), summary, topGap };
  }, [plan, today]);

  const topics = useMemo(
    () =>
      CODING_TOPICS.map((t) => {
        const open = t.problems.filter((p) => canSee(p.id));
        return { t, open: open.length, doneCount: open.filter((p) => done.has(p.id)).length };
      })
        .filter((x) => x.open > x.doneCount)
        .sort((a, b) => b.doneCount / b.open - a.doneCount / a.open || b.open - a.open)
        .slice(0, 5),
    [done, isPremium], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const totalDone = CODING_TOPICS.reduce(
    (n, t) => n + t.problems.filter((p) => canSee(p.id) && done.has(p.id)).length,
    0,
  );

  const tested = plan?.diagnostic;
  const skillRows = target
    ? SKILL_IDS.filter((s) => target.rounds.some((r) => r.skills.includes(s)))
        .sort((a, b) => (target.weight[b] ?? 1) - (target.weight[a] ?? 1))
        .slice(0, 5)
        .map((s) => {
          const round = s === "english" ? COMMUNICATION_ROUND[target.id] : undefined;
          const result = round ? results[round] : undefined;
          const notes = [
            tested ? `${tested.perSkillPercent[s]}% in your check` : null,
            s === "coding" && totalDone > 0 ? `${totalDone} solved` : null,
            result ? formatBestScore(result) : null,
          ].filter(Boolean);
          return {
            id: s,
            label: SKILLS[s].label,
            to: round ?? SKILLS[s].practice.to,
            note: notes.join(" · ") || "Not started",
          };
        })
    : [];

  const mark = (id: string) => {
    const was = done.has(id);
    toggle(id);
    if (was) undo();
    else record();
  };

  const dateLabel = new Date(`${today}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const isDone = daily ? done.has(daily.problem.id) : false;

  return (
    <AppShell>
      <SEO
        title="Today | you’re selected"
        description="Your daily practice problem, streak and placement plan."
      />
      <div className="ws-page">
        <h1 className="ws-h1">Today</h1>
        <p className="ws-sub">
          {dateLabel}.{" "}
          {planInfo && planInfo.left > 0 && !plan?.provisional ? (
            <>
              {planInfo.c.name} drive in {planInfo.left} {planInfo.left === 1 ? "day" : "days"}.{" "}
              <Link to="/plan" className="ws-link">
                Open plan
              </Link>
            </>
          ) : (
            <>
              <Link to="/plan" className="ws-link">
                Set your drive date
              </Link>{" "}
              {plan ? "to fit your plan to it." : "to get a daily plan."}
            </>
          )}
        </p>

        <div className="ws-today">
          <div style={{ display: "grid", gap: 16 }}>
            {target && (
              <section className="ws-panel" aria-labelledby="target-h">
                <div className="ws-panel-h">
                  <h2 id="target-h" className="ws-h2">
                    Your {target.name} preparation
                  </h2>
                  <Link to={`/companies/${target.id}`} className="ws-link">
                    Rounds and tips
                  </Link>
                </div>
                <ul className="ws-target">
                  {skillRows.map((r) => (
                    <li key={r.id}>
                      <Link to={r.to}>
                        <span>{r.label}</span>
                        <span className="ws-faint">{r.note}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="ws-pad">
                  {tested ? (
                    <Link to={planInfo?.topGap?.to ?? "/plan"} className="ws-btn primary">
                      Continue: {planInfo?.topGap?.label ?? "my plan"}
                    </Link>
                  ) : (
                    <Link to={diagnosticPath(target.id)} className="ws-btn primary">
                      <Sparkles aria-hidden /> Start free 10-minute check
                    </Link>
                  )}
                </div>
              </section>
            )}

            {daily && (
              <section className="ws-patra" aria-labelledby="daily-h">
                <div>
                  <p className="ws-faint" style={{ margin: 0 }}>
                    Today's problem
                  </p>
                  <h2 id="daily-h">{daily.problem.title}</h2>
                  <div className="meta">
                    <span className={`ws-diff ${daily.problem.difficulty}`}>
                      {daily.problem.difficulty}
                    </span>
                    <span>{daily.topic.title}</span>
                    {daily.problem.link && <span>on {sourceName(daily.problem.link)}</span>}
                  </div>
                  <div className="acts">
                    {daily.problem.link && (
                      <a
                        className="ws-btn primary"
                        href={daily.problem.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Solve <ExternalLink aria-hidden />
                      </a>
                    )}
                    <button
                      type="button"
                      className="ws-btn done"
                      aria-pressed={isDone}
                      onClick={() => mark(daily.problem.id)}
                    >
                      <Check aria-hidden /> {isDone ? "Done today" : "Mark done"}
                    </button>
                  </div>
                  <p className="ws-faint" style={{ marginTop: 14 }}>
                    Opens in a new tab. Come back and mark it done to fill today's box in the
                    register.
                  </p>
                </div>
              </section>
            )}

            {planInfo?.task && planInfo.left > 0 && (
              <section className="ws-panel" aria-labelledby="plan-h">
                <div className="ws-panel-h">
                  <h2 id="plan-h" className="ws-h2">
                    Today in your plan
                  </h2>
                  <Link to="/plan" className="ws-link">
                    {planInfo.doneToday ? "Done" : "Open"}
                  </Link>
                </div>
                <p className="ws-pad" style={{ margin: 0 }}>
                  {planInfo.task.title}
                </p>
              </section>
            )}

            <section className="ws-panel" aria-labelledby="cont-h">
              <div className="ws-panel-h">
                <h2 id="cont-h" className="ws-h2">
                  Keep going
                </h2>
                <Link to="/coding-questions" className="ws-link">
                  All problems
                </Link>
              </div>
              {topics.length ? (
                <ul className="ws-topics">
                  {topics.map(({ t, open, doneCount }) => (
                    <li key={t.id}>
                      <Link to={`/coding-questions?topic=${t.id}`}>
                        <span>{t.title}</span>
                        <span
                          className="ws-bar"
                          role="img"
                          aria-label={`${doneCount} of ${open} done`}
                        >
                          <i style={{ width: `${(doneCount / open) * 100}%` }} />
                        </span>
                        <span className="n">
                          {doneCount}/{open}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="ws-empty">
                  You have finished every open problem. Unlock the full set for more.
                </p>
              )}
            </section>

            <section className="ws-panel" aria-labelledby="co-h">
              <div className="ws-panel-h">
                <h2 id="co-h" className="ws-h2">
                  Prepare by company
                </h2>
                <Link to="/companies" className="ws-link">
                  See all
                </Link>
              </div>
              <div className="ws-companies">
                {COMPANIES.map((c) => (
                  <Link key={c.id} to={`/companies/${c.id}`}>
                    {c.name}
                  </Link>
                ))}
                <Link to="/companies" style={{ fontWeight: 600 }}>
                  All companies
                </Link>
              </div>
            </section>
          </div>

          <aside style={{ display: "grid", gap: 16 }} aria-label="Your progress">
            {planInfo && planInfo.left > 0 ? (
              <section className="ws-panel" aria-labelledby="ready-h">
                <div className="ws-panel-h">
                  <h2 id="ready-h" className="ws-h2">
                    {planInfo.c.name} readiness
                  </h2>
                  <span className="border border-[var(--line-strong)] bg-[var(--agni)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--on-agni)]">
                    {planInfo.summary.tier}
                  </span>
                </div>
                <div className="ws-pad" style={{ display: "grid", gap: 10 }}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-3xl leading-none">
                      {planInfo.summary.current}
                      <small className="text-sm font-normal text-[var(--ink-3)]">/100</small>
                    </span>
                    {!plan?.provisional && (
                      <span className="ws-faint">{planInfo.left}d to drive</span>
                    )}
                  </div>
                  <div
                    className="ws-bar"
                    role="img"
                    aria-label={`${planInfo.summary.current} out of 100 readiness`}
                  >
                    <i style={{ width: `${planInfo.summary.current}%` }} />
                  </div>
                  {planInfo.topGap && (
                    <p className="ws-faint" style={{ margin: 0 }}>
                      Next focus:{" "}
                      <Link to={planInfo.topGap.to} className="ws-link">
                        {planInfo.topGap.label}
                      </Link>
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {planInfo.summary.baseline === null && (
                      <Link
                        to="/plan?diagnostic=1"
                        className="ws-btn primary flex-1 justify-center"
                        style={{ minHeight: 38, fontSize: 13 }}
                      >
                        <Sparkles size={14} aria-hidden />
                        10-min Diagnostic
                      </Link>
                    )}
                    {!plan?.provisional && (
                      <Link
                        to="/plan?share=1"
                        className="ws-btn flex-1 justify-center"
                        style={{ minHeight: 38, fontSize: 13 }}
                      >
                        <Share2 size={14} aria-hidden />
                        Weekly card
                      </Link>
                    )}
                  </div>
                </div>
              </section>
            ) : target ? null : (
              <section className="ws-panel" aria-labelledby="ready-h">
                <div className="ws-panel-h">
                  <h2 id="ready-h" className="ws-h2">
                    Readiness check
                  </h2>
                  <span className="ws-faint">10 mins</span>
                </div>
                <div className="ws-pad" style={{ display: "grid", gap: 10 }}>
                  <p style={{ margin: 0, fontSize: 13.5 }} className="ws-muted">
                    Pick your target company, test your baseline in 10 minutes, and get a daily
                    20-minute plan + shareable scorecard.
                  </p>
                  <Link
                    to="/plan"
                    className="ws-btn primary w-full justify-center"
                    style={{ minHeight: 40, fontSize: 13.5 }}
                  >
                    <Sparkles size={14} aria-hidden />
                    Check my readiness
                  </Link>
                </div>
              </section>
            )}
            <section className="ws-panel" aria-labelledby="path-h">
              <div className="ws-panel-h">
                <h2 id="path-h" className="ws-h2">
                  Your path
                </h2>
                <Link to="/path" className="ws-link">
                  Open
                </Link>
              </div>
              <div className="ws-mini-path" aria-hidden>
                {journey.steps.map((s, i) => (
                  <span
                    key={s.key}
                    data-state={journey.states[i] === "ahead" ? undefined : journey.states[i]}
                  />
                ))}
              </div>
              <p className="ws-pad" style={{ margin: 0, paddingTop: 4 }}>
                {journey.chosen ? (
                  <>
                    Step {journey.index + 1} of {journey.steps.length}:{" "}
                    <b>{journey.steps[journey.index].name}</b>
                  </>
                ) : (
                  <>
                    <Link to="/path" className="ws-link">
                      Tell us where you are
                    </Link>{" "}
                    to get a path made for you.
                  </>
                )}
              </p>
            </section>
            <section className="ws-panel" aria-labelledby="reg-h">
              <div className="ws-panel-h">
                <h2 id="reg-h" className="ws-h2">
                  Activity
                </h2>
                <span className="ws-faint">Last 12 weeks</span>
              </div>
              <div className="ws-stats">
                <div>
                  <b>{streak}</b>
                  <span>day streak</span>
                </div>
                <div>
                  <b>{longest}</b>
                  <span>longest</span>
                </div>
                <div>
                  <b>{totalDone}</b>
                  <span>solved</span>
                </div>
              </div>
              <Register dates={dates} today={today} />
              <p className="ws-faint ws-pad" style={{ paddingTop: 0 }}>
                A tick for every day you solve a problem or finish a plan day.
                {!isSignedIn && (
                  <>
                    {" "}
                    <Link to="/login" className="ws-link">
                      Sign in
                    </Link>{" "}
                    to keep ticked problems across devices.
                  </>
                )}
              </p>
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
