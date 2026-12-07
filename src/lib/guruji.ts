/** Guruji, the single coach creature. Clips live in public/guruji (graded to white, keyed on a canvas like Bunty). */
export type GurujiMood = "idle" | "think" | "happy" | "oops" | "point" | "getup" | "namaste" | "sleep";

export const GURUJI_MOODS: GurujiMood[] = ["idle", "think", "happy", "oops", "point", "getup", "namaste", "sleep"];
export const gurujiSrc = (mood: GurujiMood, kind: "mp4" | "jpg") => `/guruji/${mood}.${kind}`;

/** The page where Guruji takes over from Bunty. */
export const isGurujiPath = (p: string) => p === "/coaches";

export type GurujiBeat = { mood: GurujiMood; say?: string };

/** Ask Guruji to react: gurujiReact("happy", "Here is your plan."). Does nothing when Guruji is not on screen. */
export const gurujiReact = (mood: GurujiMood, say?: string) => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent<GurujiBeat>("guruji:react", { detail: { mood, say } }));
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
