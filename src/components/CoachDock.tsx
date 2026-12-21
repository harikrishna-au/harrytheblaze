import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import GurujiClip from "@/components/GurujiClip";
import CoachPanel from "@/components/coaches/CoachPanel";
import { useCoachSnapshot } from "@/hooks/useCoachSnapshot";
import { briefFor } from "@/lib/coachBrains";
import { isPhoneQuietPath, territoryOf } from "@/lib/coachTerritory";
import { usePhoneLayout } from "@/hooks/use-mobile";
import {
  COACH_NAME,
  HAS_SLIDE,
  gurujiSrc,
  INTRO,
  buntyIsGone,
  greeting,
  setCoachOnScreen,
  type CoachId,
  type GurujiBeat,
  type GurujiMood,
} from "@/lib/guruji";

type Act = { mood: GurujiMood; loop: boolean; n: number };
const KEY_MET = (c: CoachId) => `coach_met_${c}`;
const KEY_SEEN = (c: CoachId, p: string) => `coach_seen_${c}_${p}`;
const seen = (k: string) => {
  try {
    return !!sessionStorage.getItem(k);
  } catch {
    return false;
  }
};
const mark = (k: string) => {
  try {
    sessionStorage.setItem(k, "1");
  } catch {
    /* fine */
  }
};

/**
 * The coach in the corner, where Bunty usually sits. Each coach owns some pages (see coachTerritory). When you open
 * one, Bunty steps aside and that coach arrives, says something that fits you and the page, and opens their panel when
 * tapped. Moving to another coach's pages is a relay: one leaves, then the next arrives. Never two at once.
 */
const CoachDock = () => {
  const { pathname } = useLocation();
  const phone = usePhoneLayout();
  const target = phone && isPhoneQuietPath(pathname) ? null : territoryOf(pathname);
  const snap = useCoachSnapshot();
  const reduced =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const [who, setWho] = useState<CoachId | null>(null);
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const [act, setAct] = useState<Act>({ mood: "idle", loop: true, n: 0 });
  const [say, setSay] = useState<string | null>(null);

  const whoRef = useRef(who);
  whoRef.current = who;
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const moodRef = useRef<GurujiMood>("idle");
  moodRef.current = act.mood;
  const snapRef = useRef(snap);
  snapRef.current = snap;
  const pathRef = useRef(pathname);
  pathRef.current = pathname;
  const sayTimer = useRef<number>();
  const lastActive = useRef(Date.now());
  const after = useRef<{ mood: GurujiMood; say: string | null } | null>(null);
  const button = useRef<HTMLButtonElement>(null);

  const play = useCallback((mood: GurujiMood, text?: string | null) => {
    setAct((a) => ({ mood, loop: mood === "idle" || mood === "sleep", n: a.n + 1 }));
    if (text) {
      setSay(text);
      window.clearTimeout(sayTimer.current);
      sayTimer.current = window.setTimeout(() => setSay(null), 4500);
    }
  }, []);

  // What a coach does the moment they arrive, or when you move to another of their pages.
  const arrive = useCallback(
    (c: CoachId, slide = false) => {
      lastActive.current = Date.now();
      const page = pathRef.current;
      const b = briefFor(c, snapRef.current, page);
      const firstTime = !seen(KEY_MET(c));
      if (slide) {
        // The slide-in clip already ends with a wave, so go straight to what they have to say.
        mark(KEY_MET(c));
        const fresh = !seen(KEY_SEEN(c, page));
        mark(KEY_SEEN(c, page));
        after.current = firstTime
          ? { mood: b.mood, say: INTRO[c] }
          : fresh
            ? { mood: b.mood, say: null }
            : null;
        play("slide-in");
      } else if (firstTime) {
        mark(KEY_MET(c));
        mark(KEY_SEEN(c, page));
        after.current = { mood: b.mood, say: b.nudge };
        play(greeting(c), INTRO[c]);
      } else if (!seen(KEY_SEEN(c, page))) {
        // New page: react, but keep the nudge inside the panel instead of a bubble over the page.
        mark(KEY_SEEN(c, page));
        play(b.mood);
      } else if (c === "guruji" && page.startsWith("/everyday-india-coding/")) {
        play(b.mood, b.nudge);
      } else {
        play("idle");
      }
    },
    [play],
  );

  // Bunty leaves, the coach comes; coach to coach is a relay.
  useEffect(() => {
    let alive = true;
    let waiting: (() => void) | null = null;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => {
      timers.push(
        window.setTimeout(() => {
          if (alive) fn();
        }, ms),
      );
    };
    const slides = (c: CoachId | null) => !!c && HAS_SLIDE[c] && !reduced;
    const enter = (c: CoachId) => {
      setWho(c);
      setShown(true);
      setCoachOnScreen(true);
      arrive(c, slides(c));
    };

    if (!target) {
      setOpen(false);
      setSay(null);
      if (slides(whoRef.current) && shownRef.current) {
        play("slide-out");
        later(() => {
          setShown(false);
          setWho(null);
          setCoachOnScreen(false);
        }, 3500);
      } else {
        setShown(false);
        later(() => {
          setWho(null);
          setCoachOnScreen(false);
        }, 650);
      }
    } else if (whoRef.current === null) {
      // First coach after Bunty: wait until Bunty reports he has gone (or was never there).
      if (reduced || buntyIsGone()) later(() => enter(target), 80);
      else {
        waiting = () => later(() => enter(target), 0);
        window.addEventListener("bunty:gone", waiting, { once: true });
        later(() => enter(target), 3600);
      }
    } else if (whoRef.current !== target) {
      setOpen(false);
      setSay(null);
      if (slides(whoRef.current) && shownRef.current) {
        play("slide-out");
        later(() => enter(target), 3500);
      } else {
        setShown(false);
        later(() => enter(target), 700);
      }
    } else if (!shownRef.current) {
      setShown(true);
      setCoachOnScreen(true);
      arrive(target, slides(target));
    } else {
      arrive(target); // moved to another page of the same coach
    }

    return () => {
      alive = false;
      timers.forEach((t) => window.clearTimeout(t));
      if (waiting) window.removeEventListener("bunty:gone", waiting);
    };
  }, [target, pathname, reduced, arrive, play]);

  const onEnd = useCallback(() => {
    const m = moodRef.current;
    if (m === "idle" || m === "sleep" || m === "slide-out") return;
    const next = after.current;
    if (next) {
      after.current = null;
      return play(next.mood, next.say);
    }
    play("idle");
  }, [play]);

  // Warm the cache with this coach's clips so none of them waits on the network the moment it is needed.
  useEffect(() => {
    if (!who || reduced) return;
    const moods = [
      "idle",
      "think",
      "happy",
      "oops",
      "point",
      "getup",
      "sleep",
      greeting(who),
      "slide-in",
      "slide-out",
    ] as const;
    const ctl = new AbortController();
    const go = () =>
      moods.forEach((m) => {
        fetch(gurujiSrc(m, "mp4", who), { signal: ctl.signal }).catch(() => undefined);
      });
    // Safari has no requestIdleCallback, so fall back to a short timer.
    const hasIdle = "requestIdleCallback" in window;
    const handle = hasIdle
      ? window.requestIdleCallback(go, { timeout: 1500 })
      : window.setTimeout(go, 400);
    return () => {
      ctl.abort();
      if (hasIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
    };
  }, [who, reduced]);

  // Pages and panels can ask the coach on screen to react.
  useEffect(() => {
    const on = (e: Event) => {
      const b = (e as CustomEvent<GurujiBeat>).detail;
      if (b && whoRef.current && (b.who ?? "guruji") === whoRef.current) {
        lastActive.current = Date.now();
        play(b.mood, b.say);
      }
    };
    window.addEventListener("guruji:react", on);
    return () => window.removeEventListener("guruji:react", on);
  }, [play]);

  // Sleeps when you go quiet, stands up when you come back.
  useEffect(() => {
    if (reduced) return;
    const touch = () => {
      lastActive.current = Date.now();
      if (moodRef.current === "sleep") play("getup", "Back already? Good.");
    };
    const check = window.setInterval(() => {
      if (
        whoRef.current &&
        shownRef.current &&
        Date.now() - lastActive.current > 60000 &&
        moodRef.current === "idle"
      )
        play("sleep");
    }, 5000);
    const ev = ["pointermove", "keydown", "scroll", "pointerdown"] as const;
    ev.forEach((n) => window.addEventListener(n, touch, { passive: true }));
    return () => {
      window.clearInterval(check);
      ev.forEach((n) => window.removeEventListener(n, touch));
    };
  }, [reduced, play]);

  useEffect(() => () => window.clearTimeout(sayTimer.current), []);

  const toggle = () => {
    lastActive.current = Date.now();
    setSay(null);
    setOpen((o) => !o);
  };
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  if (!who) return null;
  const name = COACH_NAME[who];
  const brief = briefFor(who, snap, pathname);

  return (
    <>
      <div
        className={`coach-dock pointer-events-none fixed bottom-5 right-3 z-[150] w-[106px] sm:right-4 sm:w-[96px] xl:w-[112px]${shown ? " is-in" : ""}${HAS_SLIDE[who] && !reduced ? " has-slide" : ""}`}
        data-open={open ? "1" : undefined}
      >
        {say && !open && (
          <div
            role="status"
            aria-live="polite"
            className="coach-say pointer-events-auto absolute bottom-full right-0 mb-1 w-[200px] rounded-2xl rounded-br-md bg-[#15140F] px-3.5 py-2.5 text-[13px] leading-snug text-[#F7F5EF] shadow-lg"
          >
            <span className="mb-0.5 block text-[11px] font-semibold uppercase tracking-wide text-[#E2B659]">
              {name}
            </span>
            {say}
          </div>
        )}
        <button
          ref={button}
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="coach-panel"
          aria-label={`${name}: ${open ? "close" : "open"} your coach panel`}
          className="pointer-events-auto block w-full cursor-pointer select-none rounded-2xl"
        >
          <GurujiClip
            who={who}
            mood={act.mood}
            loop={act.loop}
            nonce={act.n}
            onEnd={onEnd}
            play={shown}
          />
        </button>
      </div>
      {open && (
        <div id="coach-panel">
          <CoachPanel who={who} snap={snap} brief={brief} onClose={close} />
        </div>
      )}
    </>
  );
};

export default CoachDock;
