/** Guruji, the single coach creature. Clips live in public/guruji (graded to white, keyed on a canvas like Bunty). */
export type CoachId = "guruji" | "buddy" | "captain";
/** "namaste" is Guruji's greeting, "wave" is Buddy's and "salute" is Captain's; every other clip exists for both. */
export type GurujiMood = "idle" | "think" | "happy" | "oops" | "point" | "getup" | "namaste" | "salute" | "wave" | "sleep";

export const COACH_NAME: Record<CoachId, string> = { guruji: "Guruji", buddy: "Buddy", captain: "Captain" };
export const greeting = (who: CoachId): GurujiMood => (who === "captain" ? "salute" : who === "buddy" ? "wave" : "namaste");
export const gurujiSrc = (mood: GurujiMood, kind: "mp4" | "jpg", who: CoachId = "guruji") => `/${who}/${mood}.${kind}`;

/** Bunty steps aside on the coaches hub and on every coach's own page. */
export const isGurujiPath = (p: string) => p === "/coaches" || p.startsWith("/coaches/");
/** Only the hub has the floating Guruji; each coach's own page has its coach in the page header. */
export const isCoachHub = (p: string) => p === "/coaches";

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
