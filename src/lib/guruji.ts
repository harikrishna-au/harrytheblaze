/** Guruji, the single coach creature. Clips live in public/guruji (graded to white, keyed on a canvas like Bunty). */
export type CoachId = "guruji" | "buddy" | "captain";
/** "namaste" is Guruji's greeting, "wave" is Buddy's and "salute" is Captain's; every other clip exists for both. */
export type GurujiMood =
  | "idle"
  | "think"
  | "happy"
  | "oops"
  | "point"
  | "getup"
  | "namaste"
  | "salute"
  | "wave"
  | "sleep"
  | "slide-in"
  | "slide-out";

/** Coaches that have their own slide-in and slide-out clips (all three now). One without would slide in with a simple animation. */
export const HAS_SLIDE: Record<CoachId, boolean> = { guruji: true, buddy: true, captain: true };
/** The slide clips are a wider frame so there is room to travel in from the screen edge. */
export const isSlide = (m: GurujiMood) => m === "slide-in" || m === "slide-out";

export const COACH_NAME: Record<CoachId, string> = {
  guruji: "Guruji",
  buddy: "Buddy",
  captain: "Captain",
};
export const greeting = (who: CoachId): GurujiMood =>
  who === "captain" ? "salute" : who === "buddy" ? "wave" : "namaste";
export const gurujiSrc = (mood: GurujiMood, kind: "mp4" | "jpg", who: CoachId = "guruji") =>
  `/${who}/${mood}.${kind}`;

export type GurujiBeat = { mood: GurujiMood; say?: string; who?: CoachId };

/** Ask Guruji to react: gurujiReact("happy", "Here is your plan."). Does nothing when Guruji is not on screen. */
export const gurujiReact = (mood: GurujiMood, say?: string, who: CoachId = "guruji") => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<GurujiBeat>("guruji:react", { detail: { mood, say, who } }));
};

/**
 * Hand-off between Bunty and Guruji, so one is never on screen while the other is still leaving.
 * Bunty says when it has gone (or was never there); Guruji only walks in after that.
 */
let gone = true;
export const buntyIsGone = () => gone;
export const setBuntyGone = (v: boolean) => {
  gone = v;
  if (v && typeof window !== "undefined") window.dispatchEvent(new Event("bunty:gone"));
};

/** What each coach says the first time they meet a student in a visit. */
export const INTRO: Record<CoachId, string> = {
  guruji: "Namaste. I am Guruji. I help you get better at the skills, a little every day.",
  buddy: "Hey, I am Buddy. I keep your journal and your progress, and I am on your side.",
  captain: "Captain here. I show you the way from ready to applied.",
};

/**
 * Whether a coach is still on screen, so Bunty only comes back once the coach has really gone
 * (a clip can take a few seconds to finish leaving).
 */
let onScreen = false;
export const coachIsOnScreen = () => onScreen;
export const setCoachOnScreen = (v: boolean) => {
  onScreen = v;
  if (!v && typeof window !== "undefined") window.dispatchEvent(new Event("coach:gone"));
};
