import { useEffect, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Play, Trophy } from "lucide-react";
import Header from "@/components/Header";

// Shared intro / result screens for the newer games, so each game file only holds its own play logic.

export function GameShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  // Each screen (intro, play, result) starts at the top so the timer bar is never hidden.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div style={{ background: "var(--color-paper)", minHeight: "100vh" }}>
      <Header />
      <div className={`mx-auto w-full px-4 pt-24 pb-12 ${wide ? "max-w-xl" : "max-w-md"}`}>
        {children}
      </div>
    </div>
  );
}

const tile = {
  background: "#fff",
  border: "2px solid var(--color-ink)",
  borderRadius: 16,
} as const;

export function GameIntro({
  title,
  blurb,
  how,
  stats,
  onStart,
}: {
  title: string;
  blurb: string;
  how: string[];
  stats: Array<[string, string]>;
  onStart: () => void;
}) {
  const navigate = useNavigate();
  return (
    <GameShell>
      <button
        onClick={() => navigate("/games")}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-['Inter'] text-stone-500 hover:text-stone-800"
      >
        <ArrowLeft className="h-4 w-4" /> All games
      </button>
      <h1 className="font-display text-5xl uppercase leading-none text-stone-900">{title}</h1>
      <p className="mt-3 font-['Inter'] text-[15px] leading-relaxed text-stone-600">{blurb}</p>
      <ol className="mt-5 list-decimal space-y-1.5 pl-5 font-['Inter'] text-sm text-stone-700">
        {how.map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ol>
      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        {stats.map(([v, l]) => (
          <div key={l} className="px-2 py-3" style={tile}>
            <div className="font-['Inter'] text-lg font-bold text-stone-900">{v}</div>
            <div className="font-['Inter'] text-xs text-stone-500">{l}</div>
          </div>
        ))}
      </div>
      <button
        onClick={onStart}
        className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-8 py-3 font-['Inter'] font-semibold text-white shadow-[3px_3px_0_var(--color-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
      >
        <Play className="h-4 w-4" /> Start
      </button>
    </GameShell>
  );
}

export function GameEnd({
  heading,
  stats,
  note,
  onAgain,
}: {
  heading: string;
  stats: Array<[string | number, string]>;
  note?: string;
  onAgain: () => void;
}) {
  const navigate = useNavigate();
  return (
    <GameShell>
      <div className="text-center">
        <Trophy className="mx-auto mb-4 h-14 w-14 text-amber-500" />
        <h2 className="font-display text-5xl uppercase leading-none text-stone-900">{heading}</h2>
        <div className="mt-6 grid grid-cols-3 gap-3">
          {stats.map(([v, l]) => (
            <div key={l} className="px-2 py-4" style={tile}>
              <div className="font-['Inter'] text-2xl font-bold text-stone-900">{v}</div>
              <div className="mt-0.5 font-['Inter'] text-xs text-stone-500">{l}</div>
            </div>
          ))}
        </div>
        {note && <p className="mt-5 font-['Inter'] text-sm text-stone-600">{note}</p>}
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => navigate("/games")}
            className="rounded-full border-2 border-[var(--color-ink)] bg-white px-5 py-2.5 font-['Inter'] text-sm font-semibold"
          >
            All games
          </button>
          <button
            onClick={onAgain}
            className="rounded-full border-2 border-[var(--color-ink)] bg-[var(--color-ink)] px-5 py-2.5 font-['Inter'] text-sm font-semibold text-white"
          >
            Play again
          </button>
        </div>
      </div>
    </GameShell>
  );
}

export function Hud({
  onQuit,
  left,
  right,
  frac,
}: {
  onQuit: () => void;
  left: ReactNode;
  right: ReactNode;
  frac: number;
}) {
  return (
    <>
      <div className="mb-3 flex items-center justify-between font-['Inter'] text-sm">
        <button
          onClick={onQuit}
          className="flex items-center gap-1.5 text-stone-500 hover:text-stone-800"
        >
          <ArrowLeft className="h-4 w-4" /> Quit
        </button>
        <div className="flex items-center gap-4 font-bold text-stone-700">
          {left}
          {right}
        </div>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-stone-200">
        <div
          className="h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-300"
          style={{ width: `${Math.max(0, Math.min(1, frac)) * 100}%` }}
        />
      </div>
    </>
  );
}
