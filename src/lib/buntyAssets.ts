import type { BuntyMood } from "@/lib/bunty";

/**
 * Bunty's clips (about 1.3 MB) are fetched quietly in the background once the page is up, and kept in memory as
 * blobs, so when Bunty needs a clip it starts at once with no network wait. The browser's own cache keeps them
 * between visits too (see the cache headers in vercel.json). Anything not loaded yet falls back to its URL.
 */
const ALL: BuntyMood[] = [
  "idle-breathe",
  "peek-in",
  "wave",
  "look-center",
  "look-left",
  "look-right",
  "look-up",
  "look-down",
  "hover-wiggle",
  "listen",
  "talk",
  "write",
  "sent",
  "picked-up",
  "dropped",
  "wake-up",
  "fall-asleep",
  "sleep-loop",
  "peek-out",
  "thumbs",
  "smirk",
  "think",
  "bounce",
  "relief",
  "nervous",
  "tickled",
  "point-up",
  "stopwatch",
  "read",
  "jump",
  "laugh",
  "amaze",
  "sad",
  "shock",
  "trophy",
  "fire",
  "heart",
  "clap",
  "high-five",
  "facepalm",
  "point-left",
  "point-down",
];
const STILL_ONLY = new Set(["look-left", "look-right", "look-up", "look-down", "look-center"]);

const urls = new Map<string, string>();
let started = false;

export const buntySrc = (mood: string, kind: "mp4" | "jpg") =>
  urls.get(`${mood}.${kind}`) ?? `/bunty/${mood}.${kind}`;

const grab = async (file: string) => {
  if (urls.has(file)) return;
  try {
    const res = await fetch(`/bunty/${file}`);
    if (res.ok) urls.set(file, URL.createObjectURL(await res.blob()));
  } catch {
    /* offline or blocked: the plain URL still works later */
  }
};

/** Call once. Waits for the page to settle, skips data-saver connections, then loads two files at a time. */
export const preloadBunty = () => {
  if (started || typeof window === "undefined") return;
  started = true;
  const conn = (navigator as any).connection;
  if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? "")) return;
  const files = ALL.flatMap((m) => (STILL_ONLY.has(m) ? [`${m}.jpg`] : [`${m}.jpg`, `${m}.mp4`]));
  const run = async () => {
    const queue = [...files];
    const worker = async () => {
      for (let f = queue.shift(); f; f = queue.shift()) await grab(f);
    };
    await Promise.all([worker(), worker()]);
  };
  const idle = (window as any).requestIdleCallback as
    undefined | ((cb: () => void, o?: object) => void);
  if (idle) idle(run, { timeout: 3000 });
  else window.setTimeout(run, 1500);
};
