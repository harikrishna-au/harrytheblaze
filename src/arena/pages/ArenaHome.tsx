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

type Mode = "friendly" | "challenge";
type Level = "easy" | "medium" | "hard";

/** The arena front door: pick a side, pick a level, and Bunty finds you an opponent. */
const ArenaHome = () => {
    const navigate = useNavigate();
    const { user, sessionToken } = useSessionAuth();
    const [mode, setMode] = useState<Mode | null>(null);
    const [level, setLevel] = useState<Level | null>(null);

    // Rejoin a queue or a match that was already running (page refresh, second tab).
    useEffect(() => {
        if (!user || !sessionToken) return;
        fetchUserState(user.id, sessionToken).then((s) => {
            if (!s) return;
            if (s.state === "waiting" && s.mode && s.difficulty) {
                navigate("/arena/matchmaking", { state: { mode: s.mode, difficulty: s.difficulty } });
            } else if ((s.state === "matched" || s.state === "in-session") && s.roomId) {
                navigate(`/arena/session/${s.roomId}`, { state: { mode: s.mode, difficulty: s.difficulty } });
            }
        });
    }, [user, sessionToken, navigate]);

    const start = () => {
        if (mode && level) navigate("/arena/matchmaking", { state: { mode, difficulty: level } });
    };

    return (
        <>
            {user && <ActiveUserHeartbeat userId={user.id} />}
            <div className="relative min-h-screen overflow-x-hidden px-4 pb-24 pt-8">
                <BackgroundEffects />

                <nav className="mx-auto flex max-w-5xl items-center justify-between">
                    <Link to="/dashboard" className="text-sm font-semibold text-[var(--fg-dim)] hover:text-[var(--fg)]">
                        ← you’re selected
                    </Link>
                    <div className="flex items-center gap-2">
                        <Link to="/arena/leaderboard" className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line-strong)] px-4 py-2 text-sm font-semibold text-[var(--fg)] hover:bg-white/[0.06]">
                            <Trophy className="h-4 w-4 text-[var(--amber)]" /> Leaderboard
                        </Link>
                        <Link to="/arena/profile" className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line-strong)] px-4 py-2 text-sm font-semibold text-[var(--fg)] hover:bg-white/[0.06]">
                            <UserRound className="h-4 w-4" /> Profile
                        </Link>
                    </div>
                </nav>

                <header className="mx-auto mt-10 grid max-w-5xl items-center gap-6 md:grid-cols-[1.2fr_0.8fr]">
                    <div className="text-center md:text-left">
                        <span className="inline-block rounded-full border border-[var(--line-strong)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--teal-bright)]">
                            1v1 coding arena
                        </span>
                        <h1 className="mt-5 text-[clamp(2.8rem,8vw,5.5rem)] leading-[0.95] text-[var(--fg)]">
                            Code with a friend.
                            <br />
                            <span className="ct-text-duel">Or beat one.</span>
                        </h1>
                        <p className="mx-auto mt-5 max-w-lg text-base text-[var(--fg-dim)] md:mx-0">
                            Pair up on one problem with a shared editor and live video, or race a stranger to pass every test. Practice for placement rounds with someone beside you.
                        </p>
                    </div>
                    <div className="mx-auto w-56 rounded-[36px] border-2 border-[var(--fg)] bg-[#F0EDE6] p-3 md:w-72" style={{ boxShadow: "6px 6px 0 var(--coral)" }}>
                        <BuntyClip mood="stopwatch" loop className="w-full" label="Bunty is ready for a duel" />
                    </div>
                </header>

                <section className="mx-auto mt-14 max-w-4xl text-center">
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--fg-faint)]">Step 1</p>
                    <h2 className="mb-8 mt-2 text-4xl text-[var(--fg)]">Choose your side</h2>
                    <ModeSelector selectedMode={mode} onModeSelect={setMode} />

                    {mode && (
                        <div className="mt-12">
                            <p className="mb-5 text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--fg-faint)]">Step 2 · Pick a level</p>
                            <DifficultySelector selectedDifficulty={level} onDifficultySelect={setLevel} />
                        </div>
                    )}

                    {mode && level && (
                        <div className="mt-12 flex flex-col items-center gap-6">
                            <div className="w-full max-w-md">
                                <LiveUserCounts mode={mode} difficulty={level} />
                            </div>
                            <button
                                onClick={start}
                                className="inline-flex items-center gap-2.5 border-2 border-[var(--fg)] px-9 py-4 text-lg font-bold text-white transition-transform active:translate-x-0.5 active:translate-y-0.5"
                                style={{ background: mode === "friendly" ? "#15140F" : "var(--coral)", boxShadow: "5px 5px 0 var(--fg)", borderRadius: 10 }}
                            >
                                <Zap className="h-5 w-5" />
                                {mode === "friendly" ? "Start collaborating" : "Start competing"}
                                <ArrowRight className="h-5 w-5" />
                            </button>
                        </div>
                    )}

                    <div className="mt-16 border-t border-[var(--line)] pt-8">
                        <Link to="/arena/private-room" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--fg-dim)] hover:text-[var(--fg)]">
                            <Lock className="h-4 w-4" /> Have a friend? Make a private room
                        </Link>
                    </div>
                </section>
            </div>
        </>
    );
};

export default ArenaHome;
