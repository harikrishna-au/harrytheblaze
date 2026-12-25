import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  CalendarCheck,
  Check,
  ChevronRight,
  Code2,
  Flame,
  ListChecks,
  type LucideIcon,
} from "lucide-react";
import {
  SKILL_IDS,
  SKILLS,
  addDays,
  daysBetween,
  readiness,
  streak,
  todayISO,
} from "@/lib/companies";
import WeeklyShareCard from "@/pages/plan/WeeklyShareCard";
import { summarizeReadiness } from "@/pages/plan/diagnostic";
import { useActivityResults } from "@/hooks/useActivityResults";
import { formatBestScore } from "@/lib/activityResults";
import { GROUPS } from "@/components/dashboard/CognitiveGamesPage";
import { SceneArt } from "../Art";
import { SHORT_LABEL } from "../data";
import { milestones } from "../progress";
import { RoundMap } from "../RoundMap";
import { typeOf } from "../questionTypes";
import { SET_COUNT, findQuestion, setsFor, type Placed } from "../sets";
import { companySkills } from "../drive";
import { Short } from "../Short";
import { defaultRatings, planEnd, targetCompany, useStudy } from "../store";
import { Page, PageHeader, Ring, RowLink, ScoreBar, SkillTile, niceDate } from "../ui";

const WEEKS = 6;
const WIDE = window.matchMedia("(min-width: 720px)");

/** Six weeks of practice, one square a day, Monday first. */
function Calendar({ days }: { days: string[] }) {
  const today = todayISO();
  const weekday = (new Date(`${today}T00:00:00`).getDay() + 6) % 7;
  const first = addDays(today, -weekday - (WEEKS - 1) * 7);
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(first, i));
  const on = new Set(days);
  const count = cells.filter((d) => on.has(d)).length;
  return (
    <section className="st-card quiet st-stack" aria-labelledby="cal-h">
      <div className="st-split">
        <h2 id="cal-h">Last {WEEKS} weeks</h2>
        <span className="st-small">
          {count} {count === 1 ? "day" : "days"} practised
        </span>
      </div>
      <div
        className="st-cal"
        role="img"
        aria-label={`${count} days practised in the last ${WEEKS} weeks`}
      >
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="st-cal-h">
            {d}
          </span>
        ))}
        {cells.map((d) => (
          <span
            key={d}
            title={niceDate(d)}
            className={["st-cal-d", on.has(d) && "on", d === today && "today", d > today && "later"]
              .filter(Boolean)
              .join(" ")}
          >
            {on.has(d) && <Check />}
          </span>
        ))}
      </div>
    </section>
  );
}

/** Everything a student has done, in one place, and what is still open. */
export function Progress() {
  const s = useStudy();
  const [sharing, setSharing] = useState(false);
  const company = targetCompany(s);
  const results = useActivityResults();
  const run = streak(s.days, todayISO());
  const games = GROUPS.flatMap((g) => g.games).filter((g) => results[g.path]);
  const goals = milestones(s, run, games.length);
  const earned = goals.filter((g) => g.now >= g.goal).length;
  // The nearest one first, and those already reached at the end.
  const share = (g: (typeof goals)[number]) => (g.now >= g.goal ? -1 : g.now / g.goal);
  const toDo = [...goals].sort((a, b) => share(b) - share(a));
  const ready = company && s.ratings ? readiness(company, s.ratings) : null;
  const solved = s.solved.length + s.lab.length;
  const stats: Array<{ icon: LucideIcon; n: number; of?: number; label: string }> = [
    {
      icon: CalendarCheck,
      n: s.days.length,
      label: s.days.length === 1 ? "day practised" : "days practised",
    },
    { icon: Flame, n: run, label: run === 1 ? "day in a row" : "days in a row" },
    { icon: ListChecks, n: Object.keys(s.sets).length, of: SET_COUNT, label: "sets finished" },
    { icon: Code2, n: solved, label: "coding solved" },
  ];

  return (
    <Page title="Progress" wide>
      <PageHeader
        art={<SceneArt scene="progress" />}
        tone="progress"
        title="Your progress"
        sub={
          s.days.length
            ? "What you have practised, what is getting stronger, and what to do next."
            : "Your scores, streak and milestones collect here from your first practice."
        }
      />

      {sharing && company && (
        <WeeklyShareCard
          company={company}
          daysLeft={daysBetween(todayISO(), planEnd(s))}
          today={todayISO()}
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
            todayISO(),
          )}
          topGapSkill={companySkills(company, s)[0]}
          onClose={() => setSharing(false)}
        />
      )}
      {company && s.days.length > 0 && (
        <button type="button" className="st-btn" onClick={() => setSharing(true)}>
          Share my week
        </button>
      )}

      <ul className="st-stats" data-guru="stats">
        {stats.map((x) => (
          <li key={x.label}>
            <x.icon aria-hidden="true" />
            <span className="st-num">
              {x.n}
              {x.of && <small> / {x.of}</small>}
            </span>
            <span className="st-small">{x.label}</span>
          </li>
        ))}
      </ul>

      {company && (
        <section className="st-card" aria-labelledby="ready-h" data-guru="rounds">
          <div className="st-ready">
            <Ring
              value={ready}
              display={ready === null ? "—" : String(ready)}
              sub="/ 100"
              label={`Estimated readiness for ${company.name}`}
              tone={ready !== null && ready >= 75 ? "good" : "main"}
            />
            <div className="st-tight">
              <h2 id="ready-h">Ready for {company.name}?</h2>
              <p className="st-small">
                {ready === null
                  ? "Take the 5-minute check to get your readiness score."
                  : "The score comes from your readiness check. The rounds below move with your practice."}
              </p>
              <Link to={`/check?company=${company.id}`} className="st-action-link">
                {ready === null ? "Take the check" : "Retake the check"}
              </Link>
            </div>
          </div>
          {/* Home lists the rounds too, so on a phone they start folded here. */}
          <details className="st-details" open={WIDE.matches}>
            <summary>
              <ChevronRight aria-hidden="true" />
              <span>Round by round</span>
            </summary>
            <RoundMap
              company={company}
              scores={s.scores}
              compact
              showAction={false}
              labelledBy="ready-h"
            />
          </details>
        </section>
      )}

      <div className="st-cols">
        <div className="st-col-main">
          <section aria-labelledby="skills-h">
            <h2 id="skills-h">Skill by skill</h2>
            <ul className="st-list">
              {SKILL_IDS.map((id) => {
                const score = s.scores[id];
                const sets = setsFor(id);
                const done = sets.filter((x) => s.sets[x.id]).length;
                return (
                  <li key={id}>
                    <Link to={`/practice/${id}`} className="st-row st-skillrow">
                      <SkillTile skill={id} size="md" />
                      <span className="st-row-main">
                        <span className="st-row-t">{SKILLS[id].label}</span>
                        <span className="st-small">
                          {done} of {sets.length} sets
                          {score ? ` · last practised ${niceDate(score.at)}` : ""}
                        </span>
                        <ScoreBar
                          value={score ? score.right : null}
                          max={score ? score.total : 5}
                          label={`${SHORT_LABEL[id]}: ${score ? `${score.right} of ${score.total}` : "not started"}`}
                        />
                      </span>
                      <span className="st-row-end">
                        {score ? `${score.right} / ${score.total}` : "Not started"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="goals-h" data-guru="milestones">
            <div className="st-split">
              <h2 id="goals-h">Milestones</h2>
              <span className="st-small">
                {earned} of {goals.length} reached
              </span>
            </div>
            <Short items={toDo} n={3} what="milestones">
              {(shown) => (
                <ul className="st-goals">
                  {shown.map((g) => {
                    const got = g.now >= g.goal;
                    return (
                      <li key={g.id} className={got ? "got" : undefined}>
                        <span
                          className="st-goal-ring"
                          style={{ "--p": Math.round((g.now / g.goal) * 100) } as CSSProperties}
                          aria-hidden="true"
                        >
                          {got ? <Award /> : <span>{g.goal > 1 ? `${g.now}/${g.goal}` : "–"}</span>}
                        </span>
                        <span className="st-tight">
                          <strong>{g.name}</strong>
                          <span className="st-small">{got ? "Reached" : g.how}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Short>
          </section>
        </div>

        <aside className="st-col-side">
          <Calendar days={s.days} />
          <section className="st-card quiet st-stack" aria-labelledby="miss-h">
            <div className="st-tight">
              <h2 id="miss-h">Mistakes notebook</h2>
              <p className="st-small">
                {s.missed.length
                  ? `${s.missed.length} ${s.missed.length === 1 ? "question" : "questions"} to put right.`
                  : "Empty for now. Questions you get wrong are kept here."}
              </p>
            </div>
            <Link to="/mistakes" className="st-btn">
              {s.missed.length ? "Practise them" : "How it works"}
            </Link>
          </section>
          <section className="st-card quiet" aria-labelledby="best-h">
            <h2 id="best-h">Best game scores</h2>
            {games.length ? (
              <ul className="st-list">
                {games.slice(0, 5).map((g) => (
                  <li key={g.path}>
                    <RowLink to={g.path} title={g.name} end={formatBestScore(results[g.path])} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="st-small">
                No games played on this device yet.{" "}
                <Link to="/games" className="st-link">
                  Pick one
                </Link>
              </p>
            )}
          </section>
        </aside>
      </div>
    </Page>
  );
}

/** Questions answered wrong, kept until they are answered right. */
export function Mistakes() {
  const { missed } = useStudy();
  const found = missed.map(findQuestion).filter((p): p is Placed => !!p);
  const bySkill = SKILL_IDS.map((id) => ({
    id,
    items: found.filter((p) => p.skill === id),
  })).filter((x) => x.items.length);
  return (
    <Page title="Mistakes notebook" wide>
      <PageHeader
        back={{ to: "/practice", label: "Practice" }}
        art={<SceneArt scene="mistakes" />}
        tone="mistakes"
        title="Mistakes notebook"
        sub="Every question you get wrong is kept here. Get it right once and it leaves."
      />
      {found.length === 0 ? (
        <section className="st-card focus st-stack">
          <div className="st-tight">
            <h2>Nothing to put right</h2>
            <p className="st-sub">
              Finish a practice set and any question you miss will be saved here.
            </p>
          </div>
          <div className="st-actions">
            <Link to="/practice" className="st-btn main">
              Choose a set
            </Link>
          </div>
        </section>
      ) : (
        <>
          <section className="st-card focus st-split" aria-labelledby="mis-h">
            <div className="st-tight">
              <h2 id="mis-h">
                {found.length} {found.length === 1 ? "question" : "questions"} to put right
              </h2>
              <p className="st-sub">
                {found.length > 10 ? "Ten at a time, newest first." : "It takes a few minutes."}
              </p>
            </div>
            <Link to="/mistakes/start" className="st-btn main">
              Practise {found.length === 1 ? "it" : found.length > 10 ? "10 now" : "them all"}
            </Link>
          </section>
          {bySkill.map(({ id, items }) => (
            <section key={id} aria-labelledby={`mis-${id}`}>
              <div className="st-split">
                <h2 id={`mis-${id}`}>{SKILLS[id].label}</h2>
                <Link to={`/mistakes/start?skill=${id}`} className="st-action-link">
                  Only {SHORT_LABEL[id].toLowerCase()}
                </Link>
              </div>
              <ul className="st-list">
                {items.map(({ question, set }) => (
                  <li key={question.id} className="st-row">
                    <SkillTile skill={id} size="sm" />
                    <span className="st-row-main">
                      <span className="st-row-t">{typeOf(question).ask ?? question.prompt}</span>
                      <span className="st-small">From {set.title}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </Page>
  );
}
