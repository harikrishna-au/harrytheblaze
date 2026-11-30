import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "./AppShell";
import { STAGES, useJourney, type StageId } from "./journey";

/**
 * The Path: the six stages of a Gurukul education, drawn as a stepwell. Each step's left block widens,
 * so the column reads as stairs going down. Status lines come only from data the app really has.
 */
export default function PathPage() {
  const j = useJourney();
  const pct = j.open ? Math.round((j.solved / j.open) * 100) : 0;

  const status: Record<StageId, ReactNode> = {
    pravesh: j.plan && j.company
      ? <span className="ws-faint">Readiness {j.readiness}% for {j.company.name}, from your own ratings (an estimate, not a test score)</span>
      : <span className="ws-faint">Not started. Takes about two minutes.</span>,
    sadhana: <span className="ws-faint">{j.streak} day streak · {j.practisedToday ? "practised today" : "not practised today"}</span>,
    abhyas: (
      <>
        <span className="ws-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${j.solved} of ${j.open} solved`}><i style={{ width: `${pct}%` }} /></span>
        <span className="ws-faint">{j.solved} of {j.open} solved</span>
      </>
    ),
    pariksha: <span className="ws-faint">Scores are on your games dashboard. Not tracked here yet.</span>,
    shastrartha: <span className="ws-faint">Not tracked here yet.</span>,
    samavartan: j.plan && j.company && j.daysLeft !== null
      ? <span className="ws-faint">{j.daysLeft > 0 ? `${j.company.name} drive in ${j.daysLeft} ${j.daysLeft === 1 ? "day" : "days"}` : `${j.company.name} drive date has passed. Set the next one.`}</span>
      : <span className="ws-faint">Set a drive date to start the countdown.</span>,
  };

  const links: Record<StageId, Array<{ to: string; label: string; primary?: boolean }>> = {
    pravesh: [{ to: "/plan", label: j.plan ? "Update ratings" : "Start the assessment" }],
    sadhana: [{ to: "/today", label: "Open today's problem" }],
    abhyas: [{ to: "/coding-questions?s=todo", label: "Next problems" }, { to: "/coding-questions", label: "All topics" }],
    pariksha: [{ to: "/dashboard", label: "Games and rounds" }, { to: "/infosys-se/mock", label: "Mock test" }],
    shastrartha: [{ to: "/ai-interview", label: "AI interview" }, { to: "/connect", label: "Talk to a senior" }],
    samavartan: [{ to: "/plan", label: "Day-by-day plan" }, { to: j.company ? `/companies/${j.company.id}` : "/companies", label: j.company ? `${j.company.name} page` : "Companies" }],
  };

  return (
    <AppShell>
      <SEO title="Your path | Harry The Blaze" description="Six stages from your first assessment to placement day: daily practice, topic practice, timed rounds, interviews and your drive plan." />
      <div className="ws-page">
        <p className="ws-kicker"><b lang="sa">मार्ग</b>Marg</p>
        <h1 className="ws-h1">Your path to <em>placement</em></h1>
        <p className="ws-sub">
          Six stages, the way a Gurukul moved a student from the first day to graduation. You are on step {j.index + 1} of 6.
        </p>

        <ol className="ws-path" aria-label={`Your path, step ${j.index + 1} of 6`}>
          {STAGES.map((s, i) => {
            const st = j.states[s.id];
            const now = st === "now";
            return (
              <li key={s.id} className="ws-step" data-state={st === "ahead" ? undefined : st} style={{ ["--i" as string]: i }} aria-current={now ? "step" : undefined}>
                <div className="well" aria-hidden><span>{st === "done" ? <Check size={12} strokeWidth={3} /> : i + 1}</span></div>
                <div className="body">
                  <div className="name">
                    <b>{s.name}</b>
                    <i><span lang="sa">{s.dev}</span> {s.latin}</i>
                    {now && <span className="ws-now">You are here</span>}
                    {st === "done" && <span className="sr">Done</span>}
                  </div>
                  <p className="what">{s.what}</p>
                  <div className="status">{status[s.id]}</div>
                  <div className="links">
                    {links[s.id].map((l, k) =>
                      now && k === 0 ? (
                        <Link key={l.to} to={l.to} className="ws-btn primary">{l.label} <ArrowRight aria-hidden /></Link>
                      ) : (
                        <Link key={l.to} to={l.to} className="ws-pill">{l.label} <ArrowRight aria-hidden /></Link>
                      ),
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="ws-faint" style={{ marginTop: 12 }}>
          Your path is worked out on this device from your plan, your ticks and your register.
        </p>
      </div>
    </AppShell>
  );
}
