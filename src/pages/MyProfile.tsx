import { lazy, Suspense, useMemo } from "react";
import { Link } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { CalendarDays, Code2, Flame, Gamepad2, Swords, Target } from "lucide-react";
import AppShell from "@/app/AppShell";
import BuntyStatus from "@/components/BuntyStatus";
import ExternalCodingProfiles from "@/components/ExternalCodingProfiles";
import PassBadge, { TIER_LOOK } from "@/components/PassBadge";
import PlanCard from "@/components/PlanCard";
import { usePractice, longestStreak } from "@/app/practice";
import { streak as streakOf } from "@/lib/companies";
import ActivityCalendar, { mergeActivity } from "@/components/ActivityCalendar";
import { useExternalActivity } from "@/hooks/useExternalActivity";
import { useCodingProgress } from "@/hooks/useCodingProgress";
import { useActivityResults } from "@/hooks/useActivityResults";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { CODING_TOPICS } from "@/pages/coding-questions/data";
import { usePageTitle } from "@/hooks/usePageTitle";

const ArenaProfileSection = lazy(() => import("@/arena/components/ArenaProfileSection"));

const card = "htb-card border border-[var(--line)] bg-[var(--surface)]";

function Tile({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: typeof Flame;
  label: string;
  value: string | number;
  note?: string;
}) {
  return (
    <div className={`${card} p-4`}>
      <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[var(--ink-3)]">
        <Icon className="h-4 w-4" aria-hidden />
        {label}
      </div>
      <div
        className="mt-2 text-3xl font-semibold tabular-nums"
        style={{ fontFamily: "var(--display)" }}
      >
        {value}
      </div>
      {note && <div className="mt-0.5 text-[12px] text-[var(--ink-3)]">{note}</div>}
    </div>
  );
}

const prettyRoute = (r: string) => r.replace(/^\/(game\/)?/, "").replace(/[-/]/g, " ");

/** One profile for everything: practice, coding questions, games, and the code arena. */
export default function MyProfile() {
  usePageTitle("Profile");
  const { user } = useUser();
  const { dates, today } = usePractice();
  const external = useExternalActivity();
  // A day counts when there was activity here or on any connected coding site.
  const byDay = useMemo(() => mergeActivity(dates, external.sources), [dates, external.sources]);
  const allDates = useMemo(() => [...byDay.keys()], [byDay]);
  const streak = streakOf(allDates, today);
  const longest = longestStreak(allDates);
  const { done } = useCodingProgress();
  const results = useActivityResults();
  const { tier, daysLeft } = usePremiumStatus();
  const ring = TIER_LOOK[tier].ring;

  const problems = useMemo(() => CODING_TOPICS.flatMap((t) => t.problems), []);
  const byLevel = useMemo(() => {
    const out = { Easy: [0, 0], Medium: [0, 0], Hard: [0, 0] } as Record<string, number[]>;
    for (const p of problems) {
      out[p.difficulty][1]++;
      if (done.has(p.id)) out[p.difficulty][0]++;
    }
    return out;
  }, [problems, done]);
  const played = Object.entries(results).filter(([, r]) => r.attempts > 0);
  const name = user?.fullName || user?.firstName || "Your activity";

  return (
    <AppShell>
      <div className="htb-activity mx-auto max-w-5xl space-y-6 px-4 py-6">
        <header className={`${card} flex flex-wrap items-center gap-4 p-5`}>
          {user?.imageUrl ? (
            <img
              src={user.imageUrl}
              alt=""
              className="h-16 w-16 rounded-full object-cover"
              style={{ boxShadow: `0 0 0 3px var(--surface), 0 0 0 5px ${ring}` }}
            />
          ) : (
            <div
              className="grid h-16 w-16 place-items-center rounded-full text-xl font-semibold"
              style={{ boxShadow: `0 0 0 3px var(--surface), 0 0 0 5px ${ring}` }}
            >
              {name.charAt(0)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1
              className="flex flex-wrap items-center gap-2 text-3xl"
              style={{ fontFamily: "var(--display)" }}
            >
              {name}
              {tier !== "free" && (
                <span style={{ fontFamily: "Inter, sans-serif" }}>
                  <PassBadge tier={tier} daysLeft={daysLeft} />
                </span>
              )}
            </h1>
            <p className="truncate text-[13px] text-[var(--ink-3)]">
              {user?.primaryEmailAddress?.emailAddress}
            </p>
            <p className="text-[12px] text-[var(--ink-3)]">
              Member since{" "}
              {user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString("en-IN", {
                    month: "long",
                    year: "numeric",
                  })
                : "today"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-[13px] font-semibold">
            <Link
              to="/forge/profile"
              className="border border-[var(--line-strong)] px-3 py-2 hover:bg-[var(--raised)]"
            >
              Resume
            </Link>
            <Link
              to="/plan"
              className="border border-[var(--line-strong)] px-3 py-2 hover:bg-[var(--raised)]"
            >
              My plan
            </Link>
            <Link
              to="/welcome"
              className="border border-[var(--line-strong)] px-3 py-2 hover:bg-[var(--raised)]"
            >
              Personalise
            </Link>
          </div>
        </header>

        <section aria-label="Overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile icon={Flame} label="Streak" value={streak} note={`Longest ${longest} days`} />
          <Tile
            icon={CalendarDays}
            label="Active days"
            value={allDates.length}
            note={external.connected.length ? "Here and on your coding sites" : undefined}
          />
          <Tile
            icon={Code2}
            label="Questions solved"
            value={done.size}
            note={`of ${problems.length}`}
          />
          <Tile icon={Gamepad2} label="Games played" value={played.length} />
        </section>

        <ActivityCalendar byDay={byDay} today={today} external={external} />

        <PlanCard />

        <ExternalCodingProfiles />

        <div className="grid gap-6 lg:grid-cols-2">
          <section className={`${card} p-5`} aria-label="Coding questions">
            <h2
              className="mb-3 flex items-center gap-2 text-lg"
              style={{ fontFamily: "var(--display)" }}
            >
              <Target className="h-4 w-4" aria-hidden /> Coding questions
            </h2>
            {(["Easy", "Medium", "Hard"] as const).map((l) => {
              const [n, total] = byLevel[l];
              return (
                <div key={l} className="mb-3 last:mb-0">
                  <div className="flex justify-between text-[13px]">
                    <span>{l}</span>
                    <span className="tabular-nums text-[var(--ink-3)]">
                      {n} / {total}
                    </span>
                  </div>
                  <div className="mt-1 h-2 bg-[var(--raised)]">
                    <div
                      className="h-full bg-[var(--agni)]"
                      style={{ width: `${total ? (n / total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
            <Link
              to="/coding-questions"
              className="mt-3 inline-block text-[13px] font-semibold underline"
            >
              Open the questions
            </Link>
          </section>

          <section className={`${card} p-5`} aria-label="Games">
            <h2
              className="mb-3 flex items-center gap-2 text-lg"
              style={{ fontFamily: "var(--display)" }}
            >
              <Gamepad2 className="h-4 w-4" aria-hidden /> Games and rounds
            </h2>
            {played.length === 0 ? (
              <p className="text-[13px] text-[var(--ink-3)]">
                Nothing played yet.{" "}
                <Link to="/games" className="font-semibold underline">
                  Try a game
                </Link>
                .
              </p>
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {played.slice(0, 8).map(([route, r]) => (
                  <li key={route} className="flex items-center justify-between py-2 text-[13px]">
                    <Link to={route} className="capitalize hover:underline">
                      {prettyRoute(route)}
                    </Link>
                    <span className="tabular-nums text-[var(--ink-3)]">
                      {r.bestScore != null
                        ? `Best ${r.bestScore}${r.bestTotal ? `/${r.bestTotal}` : ` ${r.label}`}`
                        : "Played"}{" "}
                      · {r.attempts}×
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section aria-label="Code arena">
          <h2
            className="mb-3 flex items-center gap-2 text-lg"
            style={{ fontFamily: "var(--display)" }}
          >
            <Swords className="h-4 w-4" aria-hidden /> Code arena
          </h2>
          <Suspense fallback={<BuntyStatus state="loading" title="Loading arena stats" compact />}>
            <ArenaProfileSection />
          </Suspense>
        </section>
      </div>
    </AppShell>
  );
}
