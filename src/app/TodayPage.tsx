import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useUser } from "@clerk/clerk-react";
import { Check, ExternalLink, Share2 } from "lucide-react";
import SEO from "@/components/SEO";
import CompanyJobs from "@/components/CompanyJobs";
import { useCodingProgress } from "@/hooks/useCodingProgress";
import { track } from "@/lib/analytics";
import { practicePath } from "@/lib/nextAction";
import { COMMUNICATION_ROUND, rememberTarget } from "@/lib/targetCompany";
import { COMPANIES, SKILLS, SKILL_IDS, buildPlan, daysBetween, getCompany } from "@/lib/companies";
import { CODING_TOPICS, FREE_IDS } from "@/pages/coding-questions/data";
import { summarizeReadiness, weakestActionSummary } from "@/pages/plan/diagnostic";
import AppShell from "./AppShell";
import NextStep from "./NextStep";
import { readLastPractice } from "./lastPractice";
import { useNextActions } from "./useNextActions";
import Register from "./Register";
import { sourceName, usePractice } from "./practice";
import { useJourney } from "./journey";
import { useOnboarding } from "./onboarding";
import { formatBestScore } from "@/lib/activityResults";

export default function TodayPage() {
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const { done, toggle } = useCodingProgress();
  const { dates, streak, longest, record, undo } = usePractice();
  const { actions, target, plan, daily, results, today, isPremium, loading } = useNextActions();
  const { done: setUp, save } = useOnboarding();
  const journey = useJourney();
  const [last] = useState(readLastPractice);
  const canSee = (id: string) => isPremium || FREE_IDS.has(id);

  useEffect(() => track("dashboard_view"), []);

  const switchCompany = (id: string) => {
    rememberTarget(id);
    // Only once they have been through the first questions: saving marks those as answered.
    if (setUp) void save({ companies: [id] });
    track("target_company_selected", { company: id, from: "today" });
  };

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
            to: practicePath(s, target, isPremium),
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
  // Someone with nothing done yet sees one task, not every section at once.
  const isNew = !tested && !last && totalDone === 0 && Object.keys(results).length === 0;
  const isDone = daily ? done.has(daily.problem.id) : false;

  return (
    <AppShell>
      <SEO
        title="Today | you’re selected"
        description="Your daily practice problem, streak and placement plan."
      />
      <div className="ws-page">
        <h1 className="ws-h1">{user?.firstName ? `Hi ${user.firstName}` : "Today"}</h1>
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

        <label className="ws-switch">
          <span className="ws-muted">Preparing for</span>
          <select value={target?.id ?? ""} onChange={(e) => switchCompany(e.target.value)}>
            {!target && (
              <option value="" disabled>
                Choose a company
              </option>
            )}
            {COMPANIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <div className="ws-today">
          <div style={{ display: "grid", gap: 16 }}>
            {/* Free and Premium students get different steps, so wait rather than swap them under a tap. */}
            {loading ? (
              <section className="ws-panel" aria-busy="true" aria-label="Loading your next step">
                <div className="ws-pad" style={{ minHeight: 230 }}>
                  <p className="ws-faint" style={{ margin: 0 }}>
                    Loading your next step…
                  </p>
                </div>
              </section>
            ) : (
              <NextStep actions={actions} from="today" then={isNew ? 0 : 2} />
            )}

            {last && last.to !== actions[0]?.to && (
              <section className="ws-panel" aria-labelledby="last-h">
                <div className="ws-panel-h">
                  <h2 id="last-h" className="ws-h2">
                    Continue where you left off
                  </h2>
                  <Link
                    to={last.to}
                    className="ws-link"
                    onClick={() =>
                      track("recommended_action_clicked", { action: "continue", from: "today" })
                    }
                  >
                    {last.label}
                  </Link>
                </div>
              </section>
            )}

            {target && (
              <section className="ws-panel" aria-labelledby="target-h">
                <div className="ws-panel-h">
                  <h2 id="target-h" className="ws-h2">
                    {isNew ? "Or start with a round" : `Your ${target.name} preparation`}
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
              </section>
            )}

            {!loading && !isNew && daily && (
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
                        className="ws-btn"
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

            {target && !isNew && <CompanyJobs company={target} />}

            {!loading && !isNew && (
              <section className="ws-panel" aria-labelledby="cont-h">
                <div className="ws-panel-h">
                  <h2 id="cont-h" className="ws-h2">
                    Coding topics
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
            )}

            {(!isNew || !target) && (
              <section className="ws-panel" aria-labelledby="co-h">
                <div className="ws-panel-h">
                  <h2 id="co-h" className="ws-h2">
                    Prepare by company
                  </h2>
                  <Link to="/dashboard" className="ws-link">
                    All tools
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
            )}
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
            ) : null}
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
            {(dates.length > 0 || totalDone > 0) && (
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
            )}
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
