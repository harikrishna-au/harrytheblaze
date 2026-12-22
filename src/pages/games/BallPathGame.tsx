import { useCallback, useMemo, useState } from "react";
import { useRecordOnFinish } from "@/hooks/useActivityResults";
import { GameEnd, GameIntro, GameShell, Hud } from "./GameFrame";

// Ball Path: slide blocks on a grid to open a route for the ball to roll to the goal.
// Puzzles are generated so a solution always exists: a carved path, then blockers placed
// on it that can each slide out of the way.

const N = 6;
const LEVELS = 8;
type Cell = [number, number];
const key = (r: number, c: number) => `${r},${c}`;

interface Puzzle {
  start: Cell;
  goal: Cell;
  walls: Set<string>; // fixed
  blocks: Cell[]; // movable
  par: number;
}

function rand(n: number) {
  return Math.floor(Math.random() * n);
}

function makePuzzle(level: number): Puzzle {
  // Carve a monotone-ish path from the left column to the right column.
  for (;;) {
    const path: Cell[] = [];
    let r = rand(N);
    let c = 0;
    path.push([r, c]);
    let justTurned = false;
    while (c < N - 1) {
      // Never two vertical steps in a row, so the path cannot double back onto itself.
      const turn = !justTurned && Math.random() < 0.45;
      justTurned = false;
      if (turn) {
        const nr = Math.max(0, Math.min(N - 1, r + (Math.random() < 0.5 ? -1 : 1)));
        if (nr !== r) {
          r = nr;
          path.push([r, c]);
          justTurned = true;
          continue;
        }
      }
      c += 1;
      path.push([r, c]);
    }
    const onPath = new Set(path.map(([a, b]) => key(a, b)));
    const walls = new Set<string>(); // filled in once the blockers' escape squares are known
    // Blockers sit on the path (not start/goal) and need a free neighbour off the path to move into.
    const need = Math.min(1 + Math.floor(level / 2), 4);
    const inner = path.slice(1, -1).sort(() => Math.random() - 0.5);
    const blocks: Cell[] = [];
    const used = new Set<string>();
    for (const [a, b] of inner) {
      if (blocks.length >= need) break;
      // Reserve the square this blocker can slide into, so every blocker keeps its own way out.
      const spot = [
        [a - 1, b],
        [a + 1, b],
        [a, b - 1],
        [a, b + 1],
      ].find(
        ([x, y]) =>
          x >= 0 &&
          y >= 0 &&
          x < N &&
          y < N &&
          !onPath.has(key(x, y)) &&
          !used.has(key(x, y)),
      );
      if (spot) {
        blocks.push([a, b]);
        used.add(key(a, b));
        used.add(key(spot[0], spot[1]));
      }
    }
    if (blocks.length === 0) continue;
    // Everything off the path is wall except the escape squares and a few open squares
    // away from the path (they look like options but lead nowhere), so the only route is the path.
    const near = (a: number, b: number) =>
      [
        [a - 1, b],
        [a + 1, b],
        [a, b - 1],
        [a, b + 1],
      ].some(([x, y]) => onPath.has(key(x, y)));
    const openSpots = Math.max(2, 6 - level);
    let opened = 0;
    for (let a = 0; a < N; a++)
      for (let b = 0; b < N; b++) {
        const k = key(a, b);
        if (onPath.has(k) || used.has(k)) continue;
        if (!near(a, b) && opened < openSpots && Math.random() < 0.35) {
          opened++;
          continue;
        }
        walls.add(k);
      }
    const p: Puzzle = { start: path[0], goal: path[path.length - 1], walls, blocks, par: blocks.length };
    if (reachable(p, blocks).has(key(...p.goal))) continue; // already open: not a puzzle
    return p;
  }
}

// Breadth-first search over open cells: does the ball have any route to the goal?
function reachable(p: Puzzle, blocks: Cell[]): Set<string> {
  const blocked = new Set([...p.walls, ...blocks.map(([a, b]) => key(a, b))]);
  const seen = new Set<string>([key(...p.start)]);
  const q: Cell[] = [p.start];
  while (q.length) {
    const [r, c] = q.shift()!;
    for (const [dr, dc] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nr = r + dr;
      const nc = c + dc;
      const k = key(nr, nc);
      if (nr < 0 || nc < 0 || nr >= N || nc >= N || blocked.has(k) || seen.has(k)) continue;
      seen.add(k);
      q.push([nr, nc]);
    }
  }
  return seen;
}

export default function BallPathGame() {
  const [phase, setPhase] = useState<"intro" | "playing" | "end">("intro");
  const [level, setLevel] = useState(0);
  const [puzzle, setPuzzle] = useState<Puzzle>(() => makePuzzle(0));
  const [blocks, setBlocks] = useState<Cell[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(0);
  const [efficient, setEfficient] = useState(0);
  const [won, setWon] = useState(false);

  useRecordOnFinish("/game/ball-path", phase === "end", () => ({
    score: solved,
    total: LEVELS,
    label: "puzzles",
  }));

  const load = useCallback((lv: number) => {
    const p = makePuzzle(lv);
    setPuzzle(p);
    setBlocks(p.blocks);
    setPicked(null);
    setMoves(0);
    setWon(false);
  }, []);

  const start = () => {
    setLevel(0);
    setSolved(0);
    setEfficient(0);
    load(0);
    setPhase("playing");
  };

  const reach = useMemo(() => reachable(puzzle, blocks), [puzzle, blocks]);

  const next = () => {
    if (level + 1 >= LEVELS) {
      setPhase("end");
      return;
    }
    setLevel(level + 1);
    load(level + 1);
  };

  const tap = (r: number, c: number) => {
    if (won) return;
    const bi = blocks.findIndex(([a, b]) => a === r && b === c);
    if (bi >= 0) {
      setPicked(bi === picked ? null : bi);
      return;
    }
    if (picked === null) return;
    const [pr, pc] = blocks[picked];
    const k = key(r, c);
    const adjacent = Math.abs(pr - r) + Math.abs(pc - c) === 1;
    const isFixed =
      puzzle.walls.has(k) || k === key(...puzzle.start) || k === key(...puzzle.goal);
    if (!adjacent || isFixed) return;
    const nb = blocks.map((b, i) => (i === picked ? ([r, c] as Cell) : b));
    setBlocks(nb);
    setPicked(null);
    const m = moves + 1;
    setMoves(m);
    if (reachable(puzzle, nb).has(key(...puzzle.goal))) {
      setWon(true);
      setSolved((s) => s + 1);
      if (m <= puzzle.par) setEfficient((e) => e + 1);
    }
  };

  if (phase === "intro")
    return (
      <GameIntro
        title="Ball Path"
        blurb="A planning game in the style of the obstacle-moving task some campus cognitive rounds use. Clear a route so the ball can roll from the start to the goal."
        how={[
          "Tap a dark block to pick it, then tap an empty square next to it to slide it there.",
          "Grey walls never move.",
          "The puzzle is solved once the ball has any open route to the flag.",
          "Fewer moves is better: try to hit the target shown.",
        ]}
        stats={[
          [String(LEVELS), "Puzzles"],
          ["6×6", "Grid"],
          ["Plan", "Skill"],
        ]}
        onStart={start}
      />
    );

  if (phase === "end")
    return (
      <GameEnd
        heading="Done!"
        stats={[
          [`${solved}/${LEVELS}`, "Solved"],
          [efficient, "On target"],
          [`${Math.round((solved / LEVELS) * 100)}%`, "Score"],
        ]}
        note="Planning tests reward thinking a few moves ahead before you touch anything."
        onAgain={() => setPhase("intro")}
      />
    );

  return (
    <GameShell>
      <Hud
        onQuit={() => setPhase("intro")}
        left={<span>Puzzle {level + 1}/{LEVELS}</span>}
        right={
          <span>
            Moves {moves} · target {puzzle.par}
          </span>
        }
        frac={(level + (won ? 1 : 0)) / LEVELS}
      />
      <div
        className="grid select-none gap-1 rounded-2xl border-2 border-[var(--color-ink)] bg-white p-2"
        style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: N * N }, (_, i) => {
          const r = Math.floor(i / N);
          const c = i % N;
          const k = key(r, c);
          const bi = blocks.findIndex(([a, b]) => a === r && b === c);
          const isStart = k === key(...puzzle.start);
          const isGoal = k === key(...puzzle.goal);
          const wall = puzzle.walls.has(k);
          const lit = reach.has(k) && !isStart;
          let bg = lit ? "rgba(232,93,44,0.14)" : "#f5f5f4";
          if (wall) bg = "#a8a29e";
          if (bi >= 0) bg = bi === picked ? "var(--color-accent)" : "#1c1917";
          return (
            <button
              key={k}
              onClick={() => tap(r, c)}
              aria-label={wall ? "Wall" : bi >= 0 ? "Movable block" : isGoal ? "Goal" : "Square"}
              className="flex aspect-square items-center justify-center rounded-md text-xl transition-colors"
              style={{ background: bg }}
            >
              {isStart && <span className="h-3/5 w-3/5 rounded-full bg-[var(--color-accent)]" />}
              {isGoal && <span aria-hidden>⚑</span>}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-center font-['Inter'] text-sm text-stone-500">
        {won
          ? moves <= puzzle.par
            ? "Solved on target."
            : `Solved in ${moves} moves. Target was ${puzzle.par}.`
          : picked !== null
            ? "Now tap an empty square next to the orange block."
            : "Tap a dark block to pick it up."}
      </p>
      <div className="mt-4 flex justify-center gap-3">
        {!won && (
          <button
            onClick={() => {
              setBlocks(puzzle.blocks);
              setPicked(null);
              setMoves(0);
            }}
            className="rounded-full border-2 border-[var(--color-ink)] bg-white px-5 py-2 font-['Inter'] text-sm font-semibold"
          >
            Reset
          </button>
        )}
        <button
          onClick={next}
          className="rounded-full border-2 border-[var(--color-ink)] bg-[var(--color-ink)] px-5 py-2 font-['Inter'] text-sm font-semibold text-white"
        >
          {won ? "Next puzzle" : "Skip"}
        </button>
      </div>
    </GameShell>
  );
}

