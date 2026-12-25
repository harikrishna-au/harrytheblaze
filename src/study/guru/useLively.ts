import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { GurujiBeat } from "@/lib/guruji";
import { rest, resting } from "@/lib/feedback";
import type { GuruMood } from "./Face";
import type { GuruFacts } from "./facts";
import { getGuru, setGuru } from "./store";
import { DONE_TIP, HELLO_TIP, tipFor, type Tip } from "./tips";

const PHONE = "(max-width: 719px)";
const watchPhone = (l: () => void) => {
  const q = window.matchMedia(PHONE);
  q.addEventListener("change", l);
  return () => q.removeEventListener("change", l);
};
export const useOnPhone = () =>
  useSyncExternalStore(watchPhone, () => window.matchMedia(PHONE).matches);

const MET = "gu_met_v1";
const TIPS = "guru_tips";
/** Between two lines, so moving quickly through the site stays quiet. */
const GAP_MS = 30_000;
const STAYS_MS = 7_000;
const NAPS_AFTER_MS = 70_000;
const FIDGETS: GuruMood[] = ["think", "point", "happy"];

/** His ×: no more lines for three days. He still moves, and still answers. */
export const hushTips = () => {
  rest(TIPS, 3);
  setGuru({ tip: null });
};

/**
 * What Guruji is doing and saying in his corner. He greets, fidgets now and then, dozes off when the student
 * does, and says one short line on some pages, once per page in a visit. He never opens his panel himself.
 */
export function useLively(path: string, facts: GuruFacts, quiet: boolean) {
  const phone = useOnPhone();
  const [awake, setAwake] = useState(() => document.visibilityState === "visible");
  const act = useCallback((mood: GuruMood, loop = false) => {
    const { act: now } = getGuru();
    setGuru({ act: { mood, loop, n: now.n + 1 } });
  }, []);
  // A phone keeps him still between moves, which saves its battery.
  const settle = useCallback(() => act("idle", !window.matchMedia(PHONE).matches), [act]);

  const lastSaid = useRef(0);
  const finished = useRef(false);
  const factsNow = useRef(facts);
  factsNow.current = facts;
  const say = useCallback(
    (tip: Tip) => {
      lastSaid.current = Date.now();
      act(tip.mood);
      setGuru({ tip: tip.text });
    },
    [act],
  );

  // One line for the page they opened, a moment after it settles.
  useEffect(() => {
    setGuru({ tip: null });
    if (quiet) return;
    // Home and his own page already carry his words. On a phone a bubble would cover what they opened,
    // so there he only speaks up when something is finished.
    if (/^\/(today|guruji)$/.test(path) || (phone && !finished.current)) return;
    const t = setTimeout(() => {
      const g = getGuru();
      if (g.open || g.tour || resting(TIPS)) return;
      if (finished.current) {
        finished.current = false;
        return say(DONE_TIP);
      }
      const key = `gu_said_${path}`;
      try {
        if (sessionStorage.getItem(key) || Date.now() - lastSaid.current < GAP_MS) return;
        // No line for this page, no hello either: on a job link he would cover what they came to read.
        const own = tipFor(path, factsNow.current);
        if (!own) return;
        const first = !localStorage.getItem(MET);
        const tip = first ? HELLO_TIP : own;
        if (first) localStorage.setItem(MET, "1");
        sessionStorage.setItem(key, "1");
        say(tip);
      } catch {
        /* he cannot remember what he said, so he says nothing */
      }
    }, 1800);
    return () => clearTimeout(t);
  }, [path, quiet, phone, say]);

  // Finished something: he says so once they are back on a page with him on it.
  useEffect(() => {
    const done = () => {
      finished.current = true;
    };
    const asked = (e: Event) => {
      const b = (e as CustomEvent<GurujiBeat>).detail;
      if (!b || (b.who ?? "guruji") !== "guruji") return;
      act(b.mood);
      if (b.say && !resting(TIPS)) setGuru({ tip: b.say });
    };
    window.addEventListener("hb:activity-recorded", done);
    window.addEventListener("guruji:react", asked);
    return () => {
      window.removeEventListener("hb:activity-recorded", done);
      window.removeEventListener("guruji:react", asked);
    };
  }, [act]);

  // Fidgets, naps and wakes. Nothing moves in a tab nobody is looking at.
  useEffect(() => {
    if (quiet) return;
    let seen = Date.now();
    let next = Date.now() + 20_000;
    act("namaste");
    const here = () => {
      seen = Date.now();
      if (getGuru().act.mood === "sleep") act("getup");
    };
    const look = () => setAwake(document.visibilityState === "visible");
    const t = setInterval(() => {
      if (document.visibilityState !== "visible" || getGuru().act.mood !== "idle") return;
      if (Date.now() - seen > NAPS_AFTER_MS) return act("sleep");
      if (Date.now() < next) return;
      next = Date.now() + 18_000 + Math.random() * 14_000;
      act(FIDGETS[Math.floor(Math.random() * FIDGETS.length)]);
    }, 2_000);
    const on = ["pointermove", "pointerdown", "keydown", "scroll"] as const;
    on.forEach((n) => window.addEventListener(n, here, { passive: true }));
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(t);
      on.forEach((n) => window.removeEventListener(n, here));
      document.removeEventListener("visibilitychange", look);
    };
  }, [quiet, act]);

  const onEnd = useCallback(() => {
    // Asleep, he stays as the clip left him until someone moves.
    const { mood } = getGuru().act;
    if (mood !== "sleep" && mood !== "idle") settle();
  }, [settle]);
  return { phone, awake, onEnd };
}

/** The line goes by itself, but not while someone is reading it with the pointer or keyboard on it. */
export function useTipTimer(tip: string | null) {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!tip || held) return;
    const t = setTimeout(() => setGuru({ tip: null }), STAYS_MS);
    return () => clearTimeout(t);
  }, [tip, held]);
  return {
    onPointerEnter: () => setHeld(true),
    onPointerLeave: () => setHeld(false),
    onFocus: () => setHeld(true),
    onBlur: () => setHeld(false),
  };
}
