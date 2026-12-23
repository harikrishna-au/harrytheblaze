import { useRef, useState, type KeyboardEvent } from "react";
import { DoorOpen, KeyRound, PersonStanding } from "lucide-react";
import {
  MAZE_DOOR,
  MAZE_KEY,
  MAZE_SIZE,
  cellId,
  moveInMaze,
  newMaze,
  type Cell,
  type MazeState,
} from "@/lib/gameSamples";

const STEPS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};
const CELLS: Cell[] = Array.from({ length: MAZE_SIZE ** 2 }, (_, i) => ({
  row: Math.floor(i / MAZE_SIZE),
  col: i % MAZE_SIZE,
}));

const MESSAGES: Record<MazeState["event"], string> = {
  start: "Choose a square next to you, or use the arrow keys while the board is focused.",
  moved: "Safe.",
  wall: "Hidden wall. You are back at the start. Remember where it was.",
  key: "You have the key. Now find the door.",
  locked: "The door is locked. Get the key first.",
  won: "You reached the door with the key.",
};

const MazeSample = () => {
  const [maze, setMaze] = useState(() => newMaze());
  const board = useRef<HTMLDivElement>(null);
  const here = cellId(maze.at);

  const go = (to: Cell) => {
    const next = moveInMaze(maze, to);
    if (next === maze) return false;
    setMaze(next);
    // Keep focus on the player's square, so the arrow keys and Tab carry on from there.
    board.current?.querySelector<HTMLElement>(`[data-cell="${cellId(next.at)}"]`)?.focus();
    return true;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = STEPS[e.key];
    if (!step || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    // At the edge of the board nothing moves, so the page scrolls as usual.
    if (go({ row: maze.at.row + step[0], col: maze.at.col + step[1] })) e.preventDefault();
  };
  const label = (c: Cell) => {
    const id = cellId(c);
    return [
      `Row ${c.row + 1}, column ${c.col + 1}`,
      id === here && "you are here",
      id === cellId(MAZE_KEY) && !maze.hasKey && "key",
      id === cellId(MAZE_DOOR) && "door",
    ]
      .filter(Boolean)
      .join(", ");
  };

  return (
    <div>
      <div
        ref={board}
        className="gs-maze"
        role="group"
        aria-label="Maze, 4 rows of 4"
        onKeyDown={onKeyDown}
      >
        {CELLS.map((c) => {
          const id = cellId(c);
          return (
            <button
              key={id}
              type="button"
              data-cell={id}
              className="gs-cell"
              aria-label={label(c)}
              aria-current={id === here ? "location" : undefined}
              data-seen={maze.trail.includes(id) ? "" : undefined}
              onClick={() => go(c)}
            >
              {id === here ? (
                <PersonStanding aria-hidden />
              ) : id === cellId(MAZE_KEY) && !maze.hasKey ? (
                <KeyRound aria-hidden />
              ) : id === cellId(MAZE_DOOR) ? (
                <DoorOpen aria-hidden />
              ) : null}
            </button>
          );
        })}
      </div>
      <p role="status" className="ws-note">
        {MESSAGES[maze.event]}{" "}
        {maze.event === "moved" && `Row ${maze.at.row + 1}, column ${maze.at.col + 1}. `}
        Walls hit: {maze.resets}.
      </p>
      <div className="ws-acts">
        <button type="button" className="ws-btn" onClick={() => setMaze(newMaze())}>
          {maze.event === "won" ? "Play again" : "Start again"}
        </button>
      </div>
    </div>
  );
};

export default MazeSample;
