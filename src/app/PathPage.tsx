import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "./AppShell";
import { GROUPS, useGroup, useJourney, type GroupId, type Step } from "./journey";

/** "Where are you right now?" Nine plain-English choices; the answer picks the route below. */
export function GroupPicker({
  current,
  onPick,
}: {
  current: GroupId | null;
  onPick: (id: GroupId) => void;
}) {
  return (
    <section className="ws-picker" aria-labelledby="pick-h">
      <h2 id="pick-h" className="ws-h2">
        Where are you right now?
      </h2>
      <p className="ws-faint" style={{ margin: "4px 0 0" }}>
        Pick the one closest to you. Your path, plan and daily tasks follow from it. You can change
        it any time.
      </p>
      <div className="ws-picks" role="radiogroup" aria-labelledby="pick-h">
        {GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            role="radio"
            aria-checked={current === g.id}
            className="ws-pick"
            onClick={() => onPick(g.id)}
          >
            <b>{g.label}</b>
            <span>{g.hint}</span>
            {current === g.id && <Check aria-hidden className="tick" />}
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * The Path: one route per group, drawn as a stepwell. Each step's left block widens, so the column reads as
 * stairs going down. Status lines come only from data the app really has.
 */
export default function PathPage() {
  const j = useJourney();
  const { group, setGroup } = useGroup();
  const [picking, setPicking] = useState(false);
  const pct = j.open ? Math.round((j.solved / j.open) * 100) : 0;
  const showPicker = !j.chosen || picking;

  const status = (s: Step): ReactNode => {
    switch (s.measure) {
      case "plan":
        return j.plan && j.company ? (
          <span className="ws-faint">
            Set for {j.company.name}. Readiness {j.readiness}%, from your own ratings (an estimate,
            not a test score).
          </span>
        ) : (
          <span className="ws-faint">Not started. Takes about two minutes.</span>
        );
      case "daily":
        return (
          <span className="ws-faint">
            {j.streak} day streak · {j.practisedToday ? "practised today" : "not practised today"}
          </span>
        );
      case "solved":
        return (
          <>
            <span
              className="ws-bar"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${j.solved} of ${j.open} solved`}
            >
              <i style={{ width: `${pct}%` }} />
            </span>
            <span className="ws-faint">
              {j.solved} of {j.open} solved
            </span>
          </>
        );
      case "drive":
        return j.plan && j.company && j.daysLeft !== null ? (
          <span className="ws-faint">
            {j.daysLeft > 0
              ? `${j.company.name} drive in ${j.daysLeft} ${j.daysLeft === 1 ? "day" : "days"}`
              : `${j.company.name} drive date has passed. Set the next one.`}
          </span>
        ) : (
          <span className="ws-faint">Set a drive date to start the countdown.</span>
        );
      default:
        return <span className="ws-faint">Not tracked here yet.</span>;
    }
  };

  const linksFor = (s: Step) =>
    s.measure === "plan" && j.plan ? [{ to: "/plan", label: "Open your plan" }] : s.links;
  const n = j.steps.length;

  return (
    <AppShell>
      <SEO
        title="Your path | you’re selected"
        description="A step-by-step route for where you are now: student, fresher, career switcher or experienced professional."
      />
      <div className="ws-page">
        <h1 className="ws-h1">
          Your path to <em>{j.group.goal}</em>
        </h1>
        {j.chosen && !picking ? (
          <p className="ws-sub">
            {j.group.label} · step {j.index + 1} of {n}.{" "}
            <button type="button" className="ws-link" onClick={() => setPicking(true)}>
              Change
            </button>
          </p>
        ) : (
          <p className="ws-sub">Tell us where you are, and we will lay out the route from there.</p>
        )}

        {showPicker && (
          <GroupPicker
            current={group}
            onPick={(id) => {
              setGroup(id);
              setPicking(false);
            }}
          />
        )}

        <ol className="ws-path" aria-label={`Your path, step ${j.index + 1} of ${n}`}>
          {j.steps.map((s, i) => {
            const st = j.states[i];
            const now = st === "now";
            return (
              <li
                key={s.key}
                className="ws-step"
                data-state={st === "ahead" ? undefined : st}
                style={{ ["--i" as string]: i }}
                aria-current={now ? "step" : undefined}
              >
                <div className="well" aria-hidden>
                  <span>{st === "done" ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
                </div>
                <div className="body">
                  <div className="name">
                    <b>{s.name}</b>
                    {now && <span className="ws-now">You are here</span>}
                    {st === "done" && <span className="sr">Done</span>}
                  </div>
                  <p className="what">{s.what}</p>
                  <div className="status">{status(s)}</div>
                  <div className="links">
                    {linksFor(s).map((l, k) =>
                      now && k === 0 ? (
                        <Link key={l.to} to={l.to} className="ws-btn primary">
                          {l.label} <ArrowRight aria-hidden />
                        </Link>
                      ) : (
                        <Link key={l.to} to={l.to} className="ws-pill">
                          {l.label} <ArrowRight aria-hidden />
                        </Link>
                      ),
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="ws-faint" style={{ marginTop: 12 }}>
          Your path is worked out on this device from your group, your plan, your ticks and your
          register.
        </p>
      </div>
    </AppShell>
  );
}
