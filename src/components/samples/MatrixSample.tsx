import { useState } from "react";
import { ArrowLeftRight, RotateCw } from "lucide-react";
import { newSampleBoard } from "@/lib/gameSamples";
import { evaluateBoard } from "@/puzzle/matrix/validation";
import type { EvaluationResult, MatrixSymbol, TileState } from "@/puzzle/matrix/types";

const ARROWS: Partial<Record<MatrixSymbol, string>> = { "1": "→", "-1": "←", "^": "↑", v: "↓" };

const describe = (t: TileState) =>
  `Tile ${t.id}, ${t.shape.type}. ${t.shape
    .getConnectors()
    .map((c) => `${c.flow === "in" ? "Enters from" : "Leaves to"} the ${c.side}`)
    .join(", ")
    .replace(/the (up|down)/g, (_, d) => (d === "up" ? "the top" : "the bottom"))}.`;

const MatrixSample = () => {
  const [tiles, setTiles] = useState(newSampleBoard);
  const [selected, setSelected] = useState(0);
  const [result, setResult] = useState<EvaluationResult | null>(null);

  const change = (how: (t: TileState) => TileState["shape"]) => {
    setTiles((all) => all.map((t, i) => (i === selected ? { ...t, shape: how(t) } : t)));
    setResult(null);
  };
  const reset = () => {
    setTiles(newSampleBoard());
    setSelected(0);
    setResult(null);
  };

  return (
    <div>
      <div className="gs-flow">
        <span className="gs-end" style={{ alignSelf: "start" }}>
          Start →
        </span>
        <div className="gs-board" role="group" aria-label="Path tiles, 3 rows of 3">
          {tiles.map((t, i) => (
            <button
              key={t.id}
              type="button"
              className="gs-tile"
              aria-pressed={i === selected}
              aria-label={describe(t)}
              data-path={result?.solved && result.path?.includes(t.id) ? "" : undefined}
              onClick={() => setSelected(i)}
            >
              {t.shape
                .getMatrix()
                .flat()
                .map((s, n) => (
                  <span key={n} aria-hidden className={s === "x" ? "wall" : undefined}>
                    {ARROWS[s]}
                  </span>
                ))}
            </button>
          ))}
        </div>
        <span className="gs-end" style={{ alignSelf: "end" }}>
          → End
        </span>
      </div>
      <div className="ws-acts">
        <button
          type="button"
          className="ws-btn"
          onClick={() => change((t) => t.shape.rotateClockwise())}
        >
          <RotateCw aria-hidden /> Rotate {tiles[selected].id}
        </button>
        <button
          type="button"
          className="ws-btn"
          onClick={() => change((t) => t.shape.toggleFlip())}
        >
          <ArrowLeftRight aria-hidden /> Flip {tiles[selected].id}
        </button>
        <button
          type="button"
          className="ws-btn primary"
          onClick={() => setResult(evaluateBoard(tiles))}
        >
          Check path
        </button>
        <button type="button" className="ws-btn" onClick={reset}>
          Start again
        </button>
      </div>
      <p role="status" className="ws-note">
        {!result
          ? "Select a tile, then rotate or flip it. Check the path when you are ready."
          : result.solved
            ? "Solved. Your path runs from start to end."
            : `Not yet. ${result.errors[0]}`}
      </p>
    </div>
  );
};

export default MatrixSample;
