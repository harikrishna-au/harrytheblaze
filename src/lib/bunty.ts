/** The clips Bunty has, named for the feeling they show. Each is /public/bunty/<mood>.mp4 with a .jpg still. */
export type BuntyMood =
    | "bounce" | "wave" | "jump" | "laugh" | "thumbs" | "relief"
    | "amaze" | "smirk" | "think" | "nervous" | "sad" | "shock";

/** Ask the floating Bunty to react from anywhere: buntyReact("jump", "Payment done. Welcome aboard!"). */
export const buntyReact = (mood: BuntyMood, say?: string) => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("bunty:react", { detail: { mood, say } }));
};
