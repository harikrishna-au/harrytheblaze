import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Lock, Trophy, UserRound, Zap } from "lucide-react";
import BackgroundEffects from "@/arena/components/BackgroundEffects";
import ActiveUserHeartbeat from "@/arena/components/ActiveUserHeartbeat";
import { ModeSelector } from "@/arena/components/ModeSelector";
import { DifficultySelector } from "@/arena/components/DifficultySelector";
import { LiveUserCounts } from "@/arena/components/LiveUserCounts";
import { useSessionAuth } from "@/arena/context/SessionAuthContext";
import { fetchUserState } from "@/arena/lib/userState";
import BuntyClip from "@/components/BuntyClip";
import { arenaFetch } from "@/arena/lib/arenaFetch";
import { API_ENDPOINTS } from "@/arena/lib/api";

type Mode = "friendly" | "challenge";
type Level = "easy" | "medium" | "hard";

/** The arena front door: pick a side, pick a level, and Bunty finds you an opponent. */
const ArenaHome = () => {
  const navigate = useNavigate();
  const { user, sessionToken } = useSessionAuth();
  const [mode, setMode] = useState<Mode | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [available, setAvailable] = useState<Record<Level, number> | null>(null);
  const [availabilityError, setAvailabilityError] = useState(false);

  useEffect(() => {
    if (!sessionToken) return;
    let active = true;
    arenaFetch(API_ENDPOINTS.QUESTION_AVAILABILITY, {
      headers: { Authorization: `Bearer ${sessionToken}` },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Question availability is unavailable");
        return response.json();
      })
      .then((payload) => {
        if (active) setAvailable(payload.availability);
      })
      .catch(() => {
        if (active) setAvailabilityError(true);
      });
    return () => {
      active = false;
    };
  }, [sessionToken]);

  // Rejoin a queue or a match that was already running (page refresh, second tab).
  useEffect(() => {
    if (!user || !sessionToken) return;
    fetchUserState(user.id, sessionToken).then((s) => {
      if (!s) return;
      if (s.state === "waiting" && s.mode && s.difficulty) {
        navigate("/arena/matchmaking", { state: { mode: s.mode, difficulty: s.difficulty } });
      } else if ((s.state === "matched" || s.state === "in-session") && s.roomId) {
        navigate(`/arena/session/${s.roomId}`, {
          state: { mode: s.mode, difficulty: s.difficulty },
        });
      }
    });
  }, [user, sessionToken, navigate]);

  const start = () => {
    if (mode && level && (!available || available[level] > 0))
      navigate("/arena/matchmaking", { state: { mode, difficulty: level } });
  };

  return (
    <>
      {user && <ActiveUserHeartbeat userId={user.id} />}
      <div className="relative min-h-[calc(100dvh-56px)] overflow-x-hidden px-4 pb-16 pt-3 sm:pt-6">
        <BackgroundEffects />

        <nav className="mx-auto flex max-w-5xl items-center justify-between">
          <span />
          <div className="flex items-center gap-2">
            <Link
              to="/arena/leaderboard"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--line-strong)] px-3 py-2 text-sm font-semibold text-[var(--fg)] hover:bg-[var(--wash-2)] sm:px-4"
            >
              <Trophy className="h-4 w-4 text-[var(--amber)]" aria-hidden />
              <span className="sr-only sm:not-sr-only">Leaderboard</span>
            </Link>
            <Link
              to="/profile"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--line-strong)] px-3 py-2 text-sm font-semibold text-[var(--fg)] hover:bg-[var(--wash-2)] sm:px-4"
            >
              <UserRound className="h-4 w-4" aria-hidden />
              <span className="sr-only sm:not-sr-only">Profile</span>
            </Link>
          </div>
        </nav>

        <header className="mx-auto mt-2 grid max-w-4xl grid-cols-[1fr_auto] items-center gap-4 sm:mt-6 sm:grid-cols-1 sm:gap-6 md:grid-cols-[1fr_auto]">
          <div className="text-left sm:text-center md:text-left">
            <span className="inline-block rounded-full border border-[var(--line-strong)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--teal-bright)]">
              1v1 coding arena
            </span>
            <h1 className="mt-3 text-[clamp(2rem,5vw,3.4rem)] sm:mt-4 leading-[0.98] text-[var(--fg)]">
              Practice together.
              <br />
              <span className="ct-text-duel">Or compete.</span>
            </h1>
            <p className="mx-auto mt-3 hidden max-w-lg md:mx-0 text-base leading-relaxed text-[var(--fg-dim)] sm:block">
              Choose a mode and difficulty. We’ll find a partner for a shared coding problem.
            </p>
          </div>
          <div
            className="w-20 rounded-[20px] border-2 border-[var(--fg)] bg-[#F0EDE6] p-1.5 sm:mx-auto sm:w-40 sm:rounded-[28px] sm:p-2 md:w-32 xl:w-36"
            style={{ boxShadow: "5px 5px 0 var(--coral)" }}
          >
            <BuntyClip mood="stopwatch" loop className="w-full" label="Bunty is ready for a duel" />
          </div>
        </header>

        <section
          className="mx-auto mt-5 max-w-4xl text-center sm:mt-8"
          aria-labelledby="arena-setup-title"
        >
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--coral-bright)]">
            Set up your match
          </p>
          <h2
            id="arena-setup-title"
            className="mb-4 mt-1 text-2xl sm:mb-6 sm:text-3xl text-[var(--fg)]"
          >
            1. How do you want to play?
          </h2>
          <ModeSelector selectedMode={mode} onModeSelect={setMode} />

          <div className="mt-8">
            <h3 className="mb-4 text-xl font-semibold text-[var(--fg)]">2. Choose a difficulty</h3>
            <DifficultySelector
              selectedDifficulty={level}
              onDifficultySelect={setLevel}
              disabled={!mode}
              unavailable={
                available
                  ? (["easy", "medium", "hard"] as Level[]).filter((d) => available[d] === 0)
                  : []
              }
            />
            {availabilityError && (
              <p className="mt-3 text-sm text-[var(--fg-dim)]">
                We could not check question availability. You can still try to match.
              </p>
            )}
            {available && Object.values(available).every((count) => count === 0) && (
              <p className="mt-3 text-sm text-[var(--fg-dim)]">
                Arena questions are temporarily unavailable.
              </p>
            )}
            {!mode && (
              <p className="mt-3 text-sm text-[var(--fg-dim)]">Choose how to play first.</p>
            )}
          </div>

          <div className="mt-8 flex flex-col items-center gap-4">
            <p className="text-sm text-[var(--fg-dim)]" aria-live="polite">
              {mode && level
                ? `${mode === "friendly" ? "Collaborative" : "Ranked"} · ${level} problem`
                : "Choose a mode and difficulty to continue"}
            </p>
            <button
              type="button"
              onClick={start}
              disabled={!mode || !level || (available !== null && available[level] === 0)}
              className="inline-flex min-h-14 items-center justify-center gap-2.5 rounded-lg border-2 border-[var(--fg)] bg-[var(--fg)] px-8 py-3 text-base font-bold text-[var(--panel)] transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--fg)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
              style={{
                boxShadow:
                  mode && level && (!available || available[level] > 0)
                    ? "4px 4px 0 var(--coral)"
                    : "none",
              }}
            >
              <Zap className="h-5 w-5" />
              Find a match
              <ArrowRight className="h-5 w-5" />
            </button>
            {mode && level && <LiveUserCounts mode={mode} difficulty={level} />}
          </div>

          <div className="mt-10 border-t border-[var(--line)] pt-6">
            <Link
              to="/arena/private-room"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--fg-dim)] hover:text-[var(--fg)]"
            >
              <Lock className="h-4 w-4" /> Have a friend? Make a private room
            </Link>
          </div>
        </section>
      </div>
    </>
  );
};

export default ArenaHome;
