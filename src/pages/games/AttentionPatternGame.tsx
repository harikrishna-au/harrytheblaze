import { useEffect, useRef, useState } from "react";
import { useRecordOnFinish } from "@/hooks/useActivityResults";
import { GameEnd, GameIntro, GameShell, Hud } from "./GameFrame";

// Attention Pattern: a grid of arrow symbols, one of which differs from the rest
// (different direction). Find the odd one out quickly. The grid grows and the
// difference gets subtler as rounds go on, so it trains focused visual search.

const ROUNDS = 20;
const ROUND_MS = 7000;
const ARROWS = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"];

interface Round {
  size: number;
  base: string;
  odd: string;
  oddAt: number;
}

function makeRound(i: number): Round {
  const size = i < 5 ? 4 : i < 12 ? 5 : 6;
  const b = Math.floor(Math.random() * ARROWS.length);
  // Early rounds: opposite direction (easy). Later: the next direction over (45°, harder).
  const step = i < 7 ? 4 : i < 14 ? 2 : 1;
  const o = (b + (Math.random() < 0.5 ? step : ARROWS.length - step)) % ARROWS.length;
  return { size, base: ARROWS[b], odd: ARROWS[o], oddAt: Math.floor(Math.random() * size * size) };
}

export default function AttentionPatternGame() {
  const [phase, setPhase] = useState<"intro" | "playing" | "end">("intro");
  const [i, setI] = useState(0);
  const [round, setRound] = useState<Round>(() => makeRound(0));
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [times, setTimes] = useState<number[]>([]);
  const [flash, setFlash] = useState<null | "hit" | "miss">(null);
  const [left, setLeft] = useState(ROUND_MS);
  const shownAt = useRef(0);
  const busy = useRef(false);

  useRecordOnFinish("/game/attention-pattern", phase === "end", () => ({
    score: correct,
    total: ROUNDS,
    label: "found",
  }));

  const advance = (n: number) => {
    if (n >= ROUNDS) {
      setPhase("end");
      return;
    }
    setI(n);
    setRound(makeRound(n));
    shownAt.current = Date.now();
    setLeft(ROUND_MS);
    busy.current = false;
    setFlash(null);
  };

  const start = () => {
    setCorrect(0);
    setWrong(0);
    setTimes([]);
    setPhase("playing");
    advance(0);
  };

  // Countdown for the current round; running out counts as a miss.
  useEffect(() => {
    if (phase !== "playing") return;
    const t = setInterval(() => {
      const l = ROUND_MS - (Date.now() - shownAt.current);
      setLeft(Math.max(0, l));
      if (l <= 0 && !busy.current) {
        busy.current = true;
        setWrong((w) => w + 1);
        setFlash("miss");
        setTimeout(() => advance(i + 1), 500);
      }
    }, 100);
    return () => clearInterval(t);
  }, [phase, i]);

  const pick = (idx: number) => {
    if (busy.current) return;
    busy.current = true;
    if (idx === round.oddAt) {
      setCorrect((c) => c + 1);
      setTimes((t) => [...t, Date.now() - shownAt.current]);
      setFlash("hit");
    } else {
      setWrong((w) => w + 1);
      setFlash("miss");
    }
    setTimeout(() => advance(i + 1), 450);
  };

  if (phase === "intro")
    return (
      <GameIntro
        title="Odd One Out"
        blurb="An attention game in the style of the pattern-spotting tasks used in campus cognitive rounds. Every arrow points the same way except one."
        how={[
          "Tap the arrow that points a different way.",
          "Each grid has 7 seconds. Running out counts as a miss.",
          "The grid gets bigger and the odd arrow gets subtler as you go.",
        ]}
        stats={[
          [String(ROUNDS), "Grids"],
          ["7s", "Each"],
          ["Focus", "Skill"],
        ]}
        onStart={start}
      />
    );

  if (phase === "end") {
    const avg = times.length ? (times.reduce((a, b) => a + b, 0) / times.length / 1000).toFixed(2) : "—";
    return (
      <GameEnd
        heading="Done!"
        stats={[
          [`${correct}/${ROUNDS}`, "Found"],
          [wrong, "Missed"],
          [`${avg}s`, "Avg time"],
        ]}
        note="Scan in rows instead of jumping around: it is faster and you miss less."
        onAgain={() => setPhase("intro")}
      />
    );
  }

  return (
    <GameShell>
      <Hud
        onQuit={() => setPhase("intro")}
        left={<span>Grid {i + 1}/{ROUNDS}</span>}
        right={<span className={left < 2000 ? "text-red-600" : ""}>{(left / 1000).toFixed(1)}s</span>}
        frac={left / ROUND_MS}
      />
      <div
        className="grid select-none gap-1.5 rounded-2xl border-2 bg-white p-3 transition-colors"
        style={{
          gridTemplateColumns: `repeat(${round.size}, minmax(0, 1fr))`,
          borderColor:
            flash === "hit" ? "#16a34a" : flash === "miss" ? "#dc2626" : "var(--color-ink)",
        }}
      >
        {Array.from({ length: round.size * round.size }, (_, idx) => (
          <button
            key={idx}
            onClick={() => pick(idx)}
            className="flex aspect-square items-center justify-center rounded-lg bg-stone-100 text-2xl font-bold text-stone-900 hover:bg-stone-200 sm:text-3xl"
            style={
              flash && idx === round.oddAt
                ? { background: flash === "hit" ? "#bbf7d0" : "#fecaca" }
                : undefined
            }
          >
            {idx === round.oddAt ? round.odd : round.base}
          </button>
        ))}
      </div>
      <p className="mt-3 text-center font-['Inter'] text-sm text-stone-500">
        Found {correct} · Missed {wrong}
      </p>
    </GameShell>
  );
}
