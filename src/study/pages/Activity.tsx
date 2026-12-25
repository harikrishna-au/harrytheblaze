import { Suspense, lazy, useMemo, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, Code2, Flame, Gamepad2, type LucideIcon } from "lucide-react";
import { HAS_ARENA } from "@/arena/lib/api";
import { longestStreak, usePractice } from "@/app/practice";
import { GROUPS } from "@/components/dashboard/CognitiveGamesPage";
import { useActivityResults } from "@/hooks/useActivityResults";
import { useExternalActivity } from "@/hooks/useExternalActivity";
import { formatBestScore } from "@/lib/activityResults";
import { streak } from "@/lib/companies";
import { CODING_TOPICS } from "@/pages/coding-questions/data";
import { ActivityMap, mergeActivity } from "../ActivityMap";
import { CodingProfiles } from "../CodingProfiles";
import { useStudy } from "../store";
import { Page, PageHeader, RowLink } from "../ui";
import "../profile.css";

const ArenaStats = lazy(() => import("../ArenaStats"));
const LEVELS = ["Easy", "Medium", "Hard"] as const;

/** Everything they have done, here and on other coding sites. */
export function Activity() {
  const s = useStudy();
  const { dates, today } = usePractice();
  const external = useExternalActivity();
  const byDay = useMemo(() => mergeActivity(dates, external.sources), [dates, external.sources]);
  const all = useMemo(() => [...byDay.keys()], [byDay]);
  const results = useActivityResults();
  const games = GROUPS.flatMap((g) => g.games).filter((g) => results[g.path]);
  const run = streak(all, today);
  const best = longestStreak(all);
  const levels = useMemo(() => {
    const solved = new Set(s.solved);
    const problems = CODING_TOPICS.flatMap((t) => t.problems);
    return LEVELS.map((level) => {
      const of = problems.filter((p) => p.difficulty === level);
      return { level, n: of.filter((p) => solved.has(p.id)).length, total: of.length };
    });
  }, [s.solved]);
  const stats: [LucideIcon, number, string][] = [
    [Flame, run, `${run === 1 ? "day" : "days"} in a row${best > run ? `, best ${best}` : ""}`],
    [CalendarCheck, all.length, all.length === 1 ? "active day" : "active days"],
    [Code2, s.solved.length + s.lab.length, "coding solved here"],
    [Gamepad2, games.length, games.length === 1 ? "game played" : "games played"],
  ];

  return (
    <Page title="Activity" wide>
      <PageHeader
        back={{ to: "/profile", label: "Profile" }}
        title="Your activity"
        sub="Every day you practised, here and on the coding sites you link."
      />
      <ul className="st-stats pf-stats">
        {stats.map(([Icon, n, label]) => (
          <li key={label}>
            <Icon aria-hidden="true" />
            <span className="st-num">{n}</span>
            <span className="st-small">{label}</span>
          </li>
        ))}
      </ul>
      <ActivityMap byDay={byDay} today={today} external={external} />
      <CodingProfiles />
      <div className="pf-two">
        <section className="st-card" aria-labelledby="lv-h">
          <h2 id="lv-h">Coding questions</h2>
          <ul className="lv">
            {levels.map(({ level, n, total }) => (
              <li key={level}>
                <span>{level}</span>
                <span className="st-small">
                  {n} of {total}
                </span>
                <span
                  className="pf-bar"
                  style={{ "--p": total ? n / total : 0 } as CSSProperties}
                  aria-hidden="true"
                />
              </li>
            ))}
          </ul>
          <Link to="/coding-questions" className="st-action-link">
            Open the questions
          </Link>
        </section>
        <section className="st-card" aria-labelledby="gm-h">
          <h2 id="gm-h">Games</h2>
          {games.length ? (
            <ul className="st-list">
              {games.slice(0, 6).map((g) => (
                <li key={g.path}>
                  <RowLink to={g.path} title={g.name} end={formatBestScore(results[g.path])} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="st-small">
              Nothing played yet on this device.{" "}
              <Link to="/games" className="st-link">
                Pick a game
              </Link>
            </p>
          )}
        </section>
      </div>
      {/* Without its server (staging, a preview) there is nothing to show. */}
      {HAS_ARENA && (
        <section className="st-card st-stack" aria-labelledby="ar-h">
          <h2 id="ar-h">Code arena</h2>
          <Suspense fallback={<p className="st-small">Getting your matches</p>}>
            <ArenaStats />
          </Suspense>
        </section>
      )}
    </Page>
  );
}
