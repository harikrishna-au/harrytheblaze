/** Every clip Bunty has. Each is /public/bunty/<mood>.mp4 with a .jpg still of the same name. */
export type BuntyMood =
  // reactions
  | "bounce"
  | "wave"
  | "jump"
  | "laugh"
  | "thumbs"
  | "relief"
  | "amaze"
  | "smirk"
  | "think"
  | "nervous"
  | "sad"
  | "shock"
  // alive when idle
  | "idle-breathe"
  | "fall-asleep"
  | "sleep-loop"
  | "wake-up"
  // eyes that follow the cursor (stills, not clips)
  | "look-left"
  | "look-right"
  | "look-up"
  | "look-down"
  | "look-center"
  // support chat
  | "listen"
  | "talk"
  | "write"
  | "sent"
  // touch and play
  | "hover-wiggle"
  | "picked-up"
  | "dropped"
  | "tickled"
  | "high-five"
  // guiding
  | "point-left"
  | "point-up"
  | "point-down"
  | "peek-in"
  | "peek-out"
  // moments
  | "trophy"
  | "fire"
  | "stopwatch"
  | "read"
  | "clap"
  | "facepalm"
  | "heart";

/** The gaze poses are a single held frame; the cursor picks which one to show. */
export const STILL_ONLY = new Set<BuntyMood>([
  "look-left",
  "look-right",
  "look-up",
  "look-down",
  "look-center",
]);

/**
 * Clips that need more room than the standard 400 x 374 stage (arms, confetti, flames overhead, or Bunty
 * sliding in from the screen edge). Same pixel scale as the standard stage, so Bunty never changes size.
 */
export const STAGE: Record<
  "std" | "big" | "peek",
  { w: number; h: number; left: number; top: number; widthPct: number }
> = {
  std: { w: 400, h: 374, left: 0, top: 0, widthPct: 100 },
  big: { w: 574, h: 400, left: -21.75, top: -6.95, widthPct: 143.5 },
  peek: { w: 624, h: 374, left: 0, top: 0, widthPct: 156 },
};
const BIG = new Set<BuntyMood>(["picked-up", "tickled", "high-five", "trophy", "fire"]);
const PEEK = new Set<BuntyMood>(["peek-in", "peek-out"]);
export const stageFor = (m: BuntyMood) =>
  BIG.has(m) ? STAGE.big : PEEK.has(m) ? STAGE.peek : STAGE.std;

/** Ask the floating Bunty to react from anywhere: buntyReact("trophy", "Payment done. Welcome aboard!"). */
export const buntyReact = (mood: BuntyMood, say?: string) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("bunty:react", { detail: { mood, say } }));
};
