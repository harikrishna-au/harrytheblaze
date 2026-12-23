import { createShape } from "../puzzle/matrix/createShape";
import type { TileState } from "../puzzle/matrix/types";
import { generateLevel } from "../puzzle/matrix/utils";

/** Rules and levels for the free game samples on /accenture-cognitive-games. No account, nothing saved. */

export const newSampleBoard = (): TileState[] =>
  generateLevel(1).map(({ row, col, type, rotation, flipped, isStart, isEnd, ports }) => ({
    id: `${String.fromCharCode(65 + row)}${col + 1}`,
    row,
    col,
    shape: createShape(type, rotation, flipped),
    isStart,
    isEnd,
    ports,
  }));

export interface Balloon {
  sum: string;
  value: number;
}
export const BALLOON_ROUNDS: Balloon[][] = [
  [
    { sum: "9 + 6", value: 15 },
    { sum: "40 ÷ 2", value: 20 },
    { sum: "4 × 3", value: 12 },
  ],
  [
    { sum: "7 × 3", value: 21 },
    { sum: "17 % 5", value: 2 },
    { sum: "30 − 12", value: 18 },
  ],
  [
    { sum: "14 − 9", value: 5 },
    { sum: "0.5 × 8", value: 4 },
    { sum: "27 ÷ 9", value: 3 },
  ],
];

/** True when `pick` is the lowest balloon that has not been popped yet. */
export const isNextBalloon = (round: Balloon[], popped: number[], pick: number): boolean =>
  round.every((b, i) => popped.includes(i) || b.value >= round[pick].value);

export interface Cell {
  row: number;
  col: number;
}
export interface MazeState {
  at: Cell;
  hasKey: boolean;
  trail: string[];
  resets: number;
  event: "start" | "moved" | "wall" | "key" | "locked" | "won";
}
export const cellId = (c: Cell) => `${c.row},${c.col}`;

export const MAZE_SIZE = 4;
export const MAZE_START: Cell = { row: 0, col: 0 };
export const MAZE_KEY: Cell = { row: 3, col: 0 };
export const MAZE_DOOR: Cell = { row: 0, col: 3 };
/** Open ways between neighbours. Every other pair has a hidden wall. */
const OPEN = new Set([
  "0,0|0,1",
  "0,1|0,2",
  "0,0|1,0",
  "1,0|1,1",
  "1,1|2,1",
  "2,0|2,1",
  "2,0|3,0",
  "3,0|3,1",
  "2,1|2,2",
  "2,2|3,2",
  "1,2|2,2",
  "1,2|1,3",
  "0,3|1,3",
]);

export const newMaze = (resets = 0): MazeState => ({
  at: MAZE_START,
  hasKey: false,
  trail: [cellId(MAZE_START)],
  resets,
  event: "start",
});

export const isNeighbour = (a: Cell, b: Cell) =>
  Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;

/** Moves one square. Squares that are not neighbours, or are off the board, change nothing. */
export function moveInMaze(state: MazeState, to: Cell): MazeState {
  const inside = to.row >= 0 && to.col >= 0 && to.row < MAZE_SIZE && to.col < MAZE_SIZE;
  if (state.event === "won" || !inside || !isNeighbour(state.at, to)) return state;
  const [a, b] = [cellId(state.at), cellId(to)].sort();
  if (!OPEN.has(`${a}|${b}`)) return { ...newMaze(state.resets + 1), event: "wall" };

  const id = cellId(to);
  const foundKey = !state.hasKey && id === cellId(MAZE_KEY);
  const hasKey = state.hasKey || foundKey;
  const atDoor = id === cellId(MAZE_DOOR);
  return {
    at: to,
    hasKey,
    trail: state.trail.includes(id) ? state.trail : [...state.trail, id],
    resets: state.resets,
    event: atDoor ? (hasKey ? "won" : "locked") : foundKey ? "key" : "moved",
  };
}
