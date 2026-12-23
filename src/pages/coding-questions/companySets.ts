import { CODING_TOPICS, type Problem, type TopicSection } from "./data";

/**
 * Problems from the bank that fit the topics candidates and prep sites report for each company's
 * coding round (checked December 2026). No company publishes its questions, so the page calls these
 * practice picks, never past papers.
 */
const POOLS: Record<string, string> = {
  // Specialist routes: greedy, DP and XOR problems, then graphs.
  infosys:
    "arr-1 arr-3 arr-13 arr-17 arr-21 arr-24 bs-18 bs-24 bit-2 bit-3 bit-8 gr-1 gr-2 gr-3 gr-6 gr-11 sw-1 sw-2 sq-17 gr2-4 gr2-5 gr2-18 gr2-24 dp-2 dp-5 dp-6 dp-23 dp-24 dp-29 dp-35 dp-42 tr-5",
  // Arrays, strings and bit logic.
  accenture:
    "arr-1 arr-2 arr-3 arr-4 arr-8 arr-9 arr-10 arr-12 arr-22 arr-23 bs-1 bs-2 bs-20 hp-9 bit-2 bit-3 bit-8 str-1 str-3 sw-1 sw-2 math-1 math-2 dp-6",
  // Arrays, strings, linked lists and basic trees.
  cognizant:
    "arr-1 arr-2 arr-3 arr-9 arr-13 sw-1 sw-2 str-1 sq-7 sq-8 ll-2 ll-3 ll-17 ll-19 ll-23 ll-28 bt-2 bt-3 bt-7 bt-8 dp-2 dp-8 gr2-5 math-1",
  // Arrays and strings first, then number theory, greedy and DP.
  tcs: "arr-1 arr-2 arr-3 arr-9 arr-13 arr-22 arr-23 str-1 sw-1 math-1 math-2 math-3 gr-1 gr-2 gr-3 gr-6 dp-2 dp-5 dp-6 dp-13 dp-23 dp-24 dp-35 bs-1",
  // Arrays, strings and matrices, with searching, recursion and basic DP.
  wipro:
    "arr-1 arr-2 arr-3 arr-4 arr-8 arr-9 arr-12 arr-16 str-1 sw-1 sw-2 bs-1 bs-2 bs-5 bs-13 rec-1 rec-2 rec-3 rec-9 dp-2 dp-6 dp-13 math-1 math-2",
  // Easy to medium arrays, strings and hashing.
  capgemini:
    "arr-1 arr-2 arr-3 arr-9 arr-12 arr-13 arr-20 arr-21 arr-22 arr-23 str-1 str-2 sw-1 sw-2 sw-4 sq-7 bs-1 bs-2 bs-5 bs-7 math-1 bit-3",
  // Arrays, hashing and strings, then linked lists.
  hcltech:
    "arr-1 arr-2 arr-3 arr-9 arr-13 arr-15 str-1 sw-1 sw-2 sq-7 ll-2 ll-3 ll-17 ll-19 ll-24 ll-25 ll-28 bs-1 bs-8 math-1 math-2 dp-2 dp-13",
};

export const SET_SIZE = 10;
/** A free student's set mixes problems they can open with ones Premium adds. */
export const FREE_IN_SET = 5;

export type SetItem = { p: Problem; t: TopicSection };

const ALL: SetItem[] = CODING_TOPICS.flatMap((t) => t.problems.map((p) => ({ p, t })));

export function companyPool(companyId: string): SetItem[] {
  const ids = new Set((POOLS[companyId] ?? "").split(" "));
  return ALL.filter(({ p }) => ids.has(p.id));
}

function shuffled<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A random set for one company, in the bank's topic order. */
export function pickCompanySet(
  companyId: string,
  canSee: (id: string) => boolean,
  random: () => number = Math.random,
): SetItem[] {
  const pool = shuffled(companyPool(companyId), random);
  const locked = pool.filter(({ p }) => !canSee(p.id));
  const open = pool.filter(({ p }) => canSee(p.id));
  const picked = locked.length
    ? [...open.slice(0, FREE_IN_SET), ...locked.slice(0, SET_SIZE - FREE_IN_SET)]
    : open.slice(0, SET_SIZE);
  return ALL.filter((item) => picked.some(({ p }) => p.id === item.p.id));
}
