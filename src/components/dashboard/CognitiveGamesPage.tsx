import { Link, useSearchParams } from "react-router-dom";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Cpu, Zap, Navigation, Crown, Check } from "lucide-react";
import { useGsapReveal } from "@/hooks/useGsapReveal";
import { readTarget } from "@/lib/targetCompany";
import { useActivityResults } from "@/hooks/useActivityResults";
import { formatAttempts, formatBestScore, type ActivityResult } from "@/lib/activityResults";

// ─── Game definitions ─────────────────────────────────────────────────────────

// Each group mirrors the assessment used by a specific company, so the games
// are grouped and labelled by that company rather than by an internal name.
const COMPANIES = {
  accenture: { name: "Accenture", accent: "#1c1917" },
  cognizant: { name: "Cognizant", accent: "#78716c" },
  capgemini: { name: "Capgemini", accent: "#57534e" },
} as const;

const ACCENTURE_GAMES = [
  {
    num: "01",
    name: "Matrix Flow",
    path: "/game/matrix",
    desc: "Spot patterns in shifting matrices and find the missing piece. Tests logical reasoning speed under pressure.",
    tag: "Logic · Patterns",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
    Icon: Cpu,
    hasPremium: true,
  },
  {
    num: "02",
    name: "Balloon Math",
    path: "/game/balloon",
    desc: "Pop the correct balloons to solve arithmetic sequences at pace. Builds numerical fluency and decision speed.",
    tag: "Arithmetic · Speed",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
    Icon: Zap,
    hasPremium: false,
  },
  {
    num: "03",
    name: "Hidden Maze",
    path: "/game/hidden-maze",
    desc: "Navigate invisible pathways using spatial memory alone. Tests working memory and orientation.",
    tag: "Spatial · Memory",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
    Icon: Navigation,
    hasPremium: true,
  },
];

const COGNIZANT_GAMES = [
  {
    num: "04",
    name: "Geo-Sudo",
    path: "/game/geo-sudo",
    desc: "Fill a 4×4 grid so every row & column contains all 4 shapes. Tests deductive logic and pattern recognition.",
    tag: "Deductive · Logic",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
  },
  {
    num: "05",
    name: "Grid Challenge",
    path: "/game/grid-challenge",
    desc: "Spot the rule in a 3×3 matrix and select the missing element from 4 choices. Inductive reasoning under time.",
    tag: "Inductive · Patterns",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
  },
  {
    num: "06",
    name: "Motion Challenge",
    path: "/game/motion",
    desc: "Tap shrinking coloured targets before they vanish. Tests hand-eye coordination, reaction speed, and focus.",
    tag: "Reaction · Speed",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
  },
  {
    num: "07",
    name: "Switch Challenge",
    path: "/game/switch",
    desc: "Classify numbers (odd/even) and letters (vowel/consonant) as the task switches without warning. Adaptability under load.",
    tag: "Switching · Focus",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
  },
  {
    num: "08",
    name: "Digit Challenge",
    path: "/game/digit",
    desc: "Watch digits flash one-by-one, then type the full sequence. Sequence length grows until you reach your limit.",
    tag: "Memory · Working",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
  },
  {
    num: "09",
    name: "BART",
    path: "/game/bart",
    desc: "Pump a balloon to earn points, but it can pop at any moment. Reveals your real risk appetite under uncertainty.",
    tag: "Risk · Strategy",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
  },
  {
    num: "10",
    name: "Mapping Challenge",
    path: "/game/swith",
    desc: "Symbols appear in two rows, decode the output order back to input positions. Tests logical mapping and speed.",
    tag: "Logic · Mapping",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
  },
  {
    num: "11",
    name: "Dual Task Challenge",
    path: "/game/dual-task",
    desc: "Remember which circle blinks, judge symmetry of patterns, then recall all 3 circles in order. Tests divided attention and memory.",
    tag: "Attention · Memory",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
  },
  {
    num: "12",
    name: "Inductive Challenge",
    path: "/game/inductive",
    desc: "Two grids show a hidden transformation rule. Find which two of four answer grids follow the same rule.",
    tag: "Inductive · Recognition",
    color: "#1c1917",
    bg: "rgba(28,25,23,0.05)",
    border: "rgba(28,25,23,0.14)",
    glow: "rgba(28,25,23,0.10)",
  },
];

// Modelled on the cognitive section reported in Capgemini Exceller rounds: a ball-and-obstacle
// planning task, an attention pattern task and statement reasoning. Original games, not copies.
const CAPGEMINI_GAMES = [
  {
    num: "13",
    name: "Ball Path",
    path: "/game/ball-path",
    desc: "Slide blocks out of the way to open a route for the ball to reach the flag, in as few moves as you can.",
    tag: "Planning · Problem solving",
  },
  {
    num: "14",
    name: "Odd One Out",
    path: "/game/attention-pattern",
    desc: "Every arrow in the grid points the same way except one. Spot it before the timer runs out.",
    tag: "Attention · Visual search",
  },
  {
    num: "15",
    name: "Statement Logic",
    path: "/game/statement-reasoning",
    desc: "Read a few statements and pick the option closest to the truth, using only what they say.",
    tag: "Reasoning · Deduction",
  },
];

export const GROUPS: { id: string; name: string; blurb: string; games: GameLike[] }[] = [
  {
    id: "accenture",
    name: COMPANIES.accenture.name,
    blurb:
      "Modelled on the Accenture cognitive assessment: pattern logic, numerical fluency and spatial memory.",
    games: ACCENTURE_GAMES,
  },
  {
    id: "cognizant",
    name: COMPANIES.cognizant.name,
    blurb:
      "Modelled on the Cognizant assessment pack: logic, memory, reaction speed and risk appetite.",
    games: COGNIZANT_GAMES,
  },
  {
    id: "capgemini",
    name: COMPANIES.capgemini.name,
    blurb:
      "Modelled on the cognitive section reported in Capgemini Exceller rounds: planning, attention and statement reasoning.",
    games: CAPGEMINI_GAMES,
  },
];

// ─── Card ─────────────────────────────────────────────────────────────────────

export interface GameLike {
  num: string;
  name: string;
  path: string;
  desc: string;
  tag: string;
  hasPremium?: boolean;
}

// One card for every game. The whole card is a link (stretched anchor), and the optional tag
// (Harder levels / New) is a separate button above it, so nothing nests.
// Reading order: what skill it trains, the name, what you do, then where you stand and the action.
function GameCard({
  game,
  result,
  badge,
}: {
  game: GameLike;
  result?: ActivityResult;
  badge?: { label: string; onClick?: () => void };
}) {
  return (
    <article className="group relative flex h-full flex-col border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[var(--color-focus)]">
      <div className="flex flex-1 flex-col gap-2 p-4 sm:gap-3 sm:p-5">
        <div className="flex min-h-[24px] items-center justify-between gap-3">
          <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-agni-text)]">
            {game.tag}
          </p>
          {badge &&
            (badge.onClick ? (
              <button
                onClick={badge.onClick}
                className="relative z-10 inline-flex items-center gap-1 border border-[var(--color-ink)] bg-[var(--color-accent)] px-2 py-0.5 text-xs font-bold text-[var(--color-ink)]"
              >
                <Crown className="h-3 w-3" aria-hidden />
                {badge.label}
              </button>
            ) : (
              <span className="border border-[var(--color-ink)] px-2 py-0.5 text-xs font-bold">
                {badge.label}
              </span>
            ))}
        </div>

        <div
          role="heading"
          aria-level={3}
          className="font-sans text-[1.15rem] sm:text-[1.35rem] font-extrabold normal-case leading-[1.15] tracking-[-0.02em]"
        >
          <Link
            to={game.path}
            className="after:absolute after:inset-0 after:content-[''] focus:outline-none"
          >
            {game.name}
          </Link>
        </div>
        <p className="line-clamp-2 text-[14px] leading-relaxed sm:line-clamp-3 sm:text-[14.5px] text-[var(--color-muted)]">
          {game.desc}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 border-t-2 border-[var(--color-ink)] px-4 py-3 text-sm sm:px-5">
        {result ? (
          <p className="flex min-w-0 items-center gap-2">
            <span
              className="flex h-4 w-4 flex-none items-center justify-center bg-[var(--color-accent)]"
              aria-hidden
            >
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            <span className="truncate">
              <b className="font-semibold">{formatBestScore(result)}</b>{" "}
              <span className="text-[var(--color-muted)]">· {formatAttempts(result)}</span>
            </span>
          </p>
        ) : (
          <span className="text-[var(--color-muted)]">Not played yet</span>
        )}
        <span className="inline-flex min-h-9 flex-none items-center gap-1 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-3 font-semibold transition-shadow group-hover:shadow-[2px_2px_0_var(--color-ink)]">
          {result ? "Play again" : "Play"}
          <ArrowUpRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden
          />
        </span>
      </div>
    </article>
  );
}

function GroupHeading({ name, count, blurb }: { name: string; count: number; blurb: string }) {
  return (
    <div
      data-reveal
      className="mb-3 mt-8 border-b-2 sm:mb-5 sm:mt-12 border-[var(--color-ink)] pb-3 first:mt-0"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl font-normal uppercase leading-none sm:text-4xl">
          {name}
        </h2>
        <span className="text-sm text-[var(--color-muted)]">{count} games</span>
      </div>
      <p className="mt-2 line-clamp-2 max-w-[60ch] text-[14px] sm:line-clamp-none sm:text-[15px]">
        {blurb}
      </p>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

interface Props {
  isPremium: boolean;
  onSubscribe: () => void;
}

export const CognitiveGamesPage = ({ isPremium, onSubscribe }: Props) => {
  const page = useRef<HTMLDivElement>(null);
  const results = useActivityResults();
  useGsapReveal(page);
  // The company in the link comes first, then the one they are preparing for; the rest keep their order.
  const [params] = useSearchParams();
  const [savedTarget] = useState(() => readTarget()?.id);
  const linked = params.get("company")?.toLowerCase();
  const target = GROUPS.some((g) => g.id === linked) ? linked : savedTarget;
  const groups = [...GROUPS].sort((a, b) => Number(b.id === target) - Number(a.id === target));

  const totalGames = ACCENTURE_GAMES.length + COGNIZANT_GAMES.length + CAPGEMINI_GAMES.length;
  const gamesPlayed = [...ACCENTURE_GAMES, ...COGNIZANT_GAMES, ...CAPGEMINI_GAMES].filter(
    (g) => results[g.path],
  ).length;
  const pct = Math.round((gamesPlayed / totalGames) * 100);

  return (
    <div ref={page} className="mx-auto w-full max-w-[1240px] px-1 pb-16 pt-2 sm:px-4">
      <Link
        to="/dashboard"
        className="mb-2 hidden min-h-[44px] items-center gap-2 text-[15px] underline sm:mb-3 sm:inline-flex decoration-[var(--color-rule)] underline-offset-4 hover:decoration-[var(--color-ink)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back
      </Link>

      <header>
        <p
          data-intro
          className="text-[13px] font-bold uppercase tracking-[0.14em] text-[var(--color-agni-text)]"
        >
          Cognitive assessment prep
        </p>
        <h1
          data-intro
          className="mt-2 font-display font-normal uppercase leading-[0.95] tracking-[0.005em]"
          style={{ fontSize: "clamp(1.875rem, 4vw, 2.75rem)" }}
        >
          Cognitive <em>games</em>
        </h1>
        <p data-intro className="mt-2 max-w-[56ch] text-[15px] leading-snug sm:mt-3 sm:text-lg">
          Game-based simulations modelled on the cognitive tests used in MNC assessments.
        </p>

        {/* Only once something has been played: an empty bar on arrival says "all the work is ahead of you". */}
        {gamesPlayed > 0 && (
          <div data-intro className="mt-5 flex items-center gap-4 text-sm">
            <span className="tabular-nums">
              <b className="font-semibold">{gamesPlayed}</b> of {totalGames} played
            </span>
            <div
              className="h-2 w-40 bg-[var(--color-paper-2)]"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Games played"
            >
              <div
                className="h-full bg-[var(--color-accent)] transition-[width] duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </header>

      <div className="mt-6 sm:mt-7">
        {groups.map((group) => (
          <section key={group.id} aria-label={`${group.name} games`}>
            <GroupHeading name={group.name} count={group.games.length} blurb={group.blurb} />
            <div
              id={group.id === "accenture" ? "onboarding-tr-group" : undefined}
              data-reveal-group
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3 lg:gap-6"
            >
              {group.games.map((g) => (
                <GameCard
                  key={g.num}
                  game={g}
                  result={results[g.path]}
                  badge={
                    group.id === "accenture"
                      ? g.hasPremium && !isPremium
                        ? { label: "Harder levels", onClick: onSubscribe }
                        : undefined
                      : results[g.path]
                        ? undefined
                        : { label: "New" }
                  }
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
