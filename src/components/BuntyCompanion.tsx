import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import BuntyClip from "@/components/BuntyClip";
import type { BuntyMood } from "@/lib/bunty";
import { openSupport } from "@/lib/support";
import { coachIsOnScreen, setBuntyGone } from "@/lib/guruji";
import { buntyStepsAside, isQuietPath } from "@/lib/coachTerritory";
import { preloadBunty } from "@/lib/buntyAssets";

type Beat = { mood: BuntyMood; say?: string };
type Act = { mood: BuntyMood; loop: boolean; n?: number };
type Pos = { right: number; bottom: number };

const IDLE: Act = { mood: "idle-breathe", loop: true };
const isLook = (m: BuntyMood) => m.startsWith("look-");
const isResting = (m: BuntyMood) => m === "idle-breathe" || isLook(m);
const isAsleep = (m: BuntyMood) => m === "fall-asleep" || m === "sleep-loop";

/** What Bunty does when you arrive somewhere, once per visit to that page. */
const ARRIVALS: Array<[test: (p: string) => boolean, beat: Beat]> = [
    [(p) => p === "/ai-interview", { mood: "nervous", say: "Interview nerves are normal. Pick one and begin." }],
    [(p) => p.startsWith("/coding-questions"), { mood: "think", say: "Stuck on one? Try another topic, then come back." }],
    [(p) => p === "/games" || p === "/dashboard", { mood: "stopwatch", say: "Timed rounds. Speed counts, so warm up first." }],
    [(p) => p === "/plan", { mood: "thumbs", say: "Tell me your drive date and I will shape your days." }],
    [(p) => p.startsWith("/connect"), { mood: "wave", say: "Talk to someone who just got placed. It helps." }],
    [(p) => p.startsWith("/blog"), { mood: "read", say: "Good reads from people who got placed." }],
];

const FIDGET: BuntyMood[] = ["smirk", "think", "bounce", "wave", "relief"];
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

/** Bunty is not shown while you are mid-game or mid-interview, where a creature would only distract. */
const quietPath = (p: string) => isQuietPath(p) || buntyStepsAside(p);

const STORE = "bunty_pos";
const readPos = (): Pos | null => {
    try {
        const p = JSON.parse(localStorage.getItem(STORE) || "null");
        return p && typeof p.right === "number" && typeof p.bottom === "number" ? p : null;
    } catch {
        return null;
    }
};

/**
 * The little creature that lives in the corner. It breathes, blinks and watches your cursor; wiggles when you
 * hover, laughs if you tickle it, can be picked up and dropped anywhere, falls asleep when you go quiet and wakes
 * when you come back. It reacts to the page you land on, to wins and errors (buntyReact), points at the main
 * action, slides in when you arrive and out when you start a game. Tap it and the support panel opens.
 */
const BuntyCompanion = () => {
    const { pathname } = useLocation();
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const quiet = quietPath(pathname);

    const [act, setAct] = useState<Act>(() =>
        !reduced && !sessionStorage.getItem("bunty_peeked") ? { mood: "peek-in", loop: false } : IDLE,
    );
    const [say, setSay] = useState<string | null>(null);
    const [pos, setPos] = useState<Pos | null>(readPos);
    const [leaving, setLeaving] = useState(false);
    const [tabHidden, setTabHidden] = useState(false);

    const box = useRef<HTMLDivElement>(null);
    const moodRef = useRef(act.mood);
    moodRef.current = act.mood;
    const sayTimer = useRef<number>();
    const lookTimer = useRef<number>();
    const lastActive = useRef(Date.now());
    const lastWiggle = useRef(0);
    const jiggle = useRef({ n: 0, t: 0 });
    const drag = useRef<{ sx: number; sy: number; r: number; b: number; w: number; h: number; moved: boolean } | null>(null);
    const suppressClick = useRef(false);

    const settle = useCallback(() => setAct((a) => ({ ...IDLE, n: (a.n ?? 0) + 1 })), []);
    const playOnce = useCallback((mood: BuntyMood) => setAct((a) => ({ mood, loop: false, n: (a.n ?? 0) + 1 })), []);

    const show = useCallback((beat: Beat) => {
        if (!reduced) playOnce(beat.mood);
        if (beat.say) {
            setSay(beat.say);
            window.clearTimeout(sayTimer.current);
            sayTimer.current = window.setTimeout(() => setSay(null), 6500);
        }
    }, [reduced, playOnce]);

    // A clip finished: decide what comes next.
    const onEnd = useCallback(() => {
        const m = moodRef.current;
        if (m === "fall-asleep") return setAct({ mood: "sleep-loop", loop: true });
        if (m === "peek-out") { setLeaving(false); setBuntyGone(true); return; }
        if (m === "peek-in") {
            sessionStorage.setItem("bunty_peeked", "1");
            if (!localStorage.getItem("bunty_met")) {
                localStorage.setItem("bunty_met", "1");
                show({ mood: "wave", say: "Hi, I am Bunty. Tap me any time you need help." });
                return;
            }
        }
        window.setTimeout(settle, 150);
    }, [show, settle]);

    // Fetch every clip in the background so none of them waits on the network when it is needed.
    useEffect(() => { preloadBunty(); }, []);

    // Slide out when a game, interview or Guruji starts, slide back to rest when it ends.
    // Going to Guruji: Bunty says when it has left. Coming back from Guruji: Bunty waits for Guruji to slide away.
    const wasQuiet = useRef(quiet);
    const [held, setHeld] = useState(false);
    useEffect(() => {
        if (!wasQuiet.current && quiet && !reduced) {
            setBuntyGone(false);
            setLeaving(true);
            playOnce("peek-out");
            const failsafe = window.setTimeout(() => { setLeaving(false); setBuntyGone(true); }, 3200);
            wasQuiet.current = quiet;
            return () => window.clearTimeout(failsafe);
        }
        if (!wasQuiet.current && quiet) setBuntyGone(true);
        if (wasQuiet.current && !quiet) {
            if (reduced) settle();
            else {
                setHeld(true);
                // Bunty only comes back once the coach has really gone (a slide-out clip takes a few seconds).
                let back = 0;
                let fallback = 0;
                let fired = false;
                const come = () => {
                    if (fired) return;
                    fired = true;
                    window.clearTimeout(fallback);
                    back = window.setTimeout(() => { setHeld(false); playOnce("peek-in"); }, 650);
                };
                if (coachIsOnScreen()) {
                    window.addEventListener("coach:gone", come, { once: true });
                    fallback = window.setTimeout(come, 5000);
                } else come();
                wasQuiet.current = quiet;
                return () => { window.clearTimeout(back); window.clearTimeout(fallback); window.removeEventListener("coach:gone", come); setHeld(false); };
            }
        }
        wasQuiet.current = quiet;
    }, [quiet, reduced, playOnce, settle]);

    // Arriving on a page.
    useEffect(() => {
        if (quiet || !localStorage.getItem("bunty_met")) return;
        const hit = ARRIVALS.find(([test]) => test(pathname));
        if (!hit) return;
        const key = `bunty_seen_${pathname}`;
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
        const t = window.setTimeout(() => { if (isResting(moodRef.current)) show(hit[1]); }, 1800);
        return () => window.clearTimeout(t);
    }, [pathname, quiet, show]);

    // Home page: after a while, point at the main action up in the corner.
    useEffect(() => {
        if (quiet || reduced || pathname !== "/" || sessionStorage.getItem("bunty_pointed")) return;
        const t = window.setTimeout(() => {
            if (!isResting(moodRef.current) || !localStorage.getItem("bunty_met")) return;
            sessionStorage.setItem("bunty_pointed", "1");
            show({ mood: "point-up", say: "Start with a free plan, up there." });
        }, 22000);
        return () => window.clearTimeout(t);
    }, [pathname, quiet, reduced, show]);

    // A small fidget every so often, only while the tab is in front and Bunty is just standing there.
    useEffect(() => {
        if (quiet || reduced) return;
        let t = 0;
        const next = () => {
            t = window.setTimeout(() => {
                if (moodRef.current === "idle-breathe" && document.visibilityState === "visible" && document.hasFocus()) playOnce(pick(FIDGET));
                next();
            }, 16000 + Math.random() * 14000);
        };
        next();
        return () => window.clearTimeout(t);
    }, [quiet, reduced, playOnce]);

    // Watches the cursor, wakes up when you come back, falls asleep when you go quiet.
    useEffect(() => {
        if (reduced) return;
        const touch = () => {
            lastActive.current = Date.now();
            if (isAsleep(moodRef.current)) playOnce("wake-up");
        };
        const onMove = (e: PointerEvent) => {
            touch();
            if (drag.current || !isResting(moodRef.current) || !box.current) return;
            const r = box.current.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2);
            const dy = e.clientY - (r.top + r.height * 0.4);
            if (Math.hypot(dx, dy) < 70) {
                if (moodRef.current !== "look-center") setAct({ mood: "look-center", loop: false });
            } else {
                const dir: BuntyMood = Math.abs(dy) > Math.abs(dx) * 1.1 ? (dy < 0 ? "look-up" : "look-down") : dx < 0 ? "look-left" : "look-right";
                if (moodRef.current !== dir) setAct({ mood: dir, loop: false });
            }
            window.clearTimeout(lookTimer.current);
            lookTimer.current = window.setTimeout(() => { if (isLook(moodRef.current)) settle(); }, 1800);
        };
        const sleepCheck = window.setInterval(() => {
            if (Date.now() - lastActive.current > 70000 && moodRef.current === "idle-breathe") playOnce("fall-asleep");
        }, 5000);
        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("keydown", touch);
        window.addEventListener("scroll", touch, { passive: true });
        window.addEventListener("pointerdown", touch);
        return () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("keydown", touch);
            window.removeEventListener("scroll", touch);
            window.removeEventListener("pointerdown", touch);
            window.clearInterval(sleepCheck);
            window.clearTimeout(lookTimer.current);
        };
    }, [reduced, playOnce, settle]);

    // Other parts of the site ask Bunty to react.
    useEffect(() => {
        const on = (e: Event) => show((e as CustomEvent<Beat>).detail);
        window.addEventListener("bunty:react", on);
        return () => window.removeEventListener("bunty:react", on);
    }, [show]);

    // Do not animate in a tab nobody is looking at.
    useEffect(() => {
        const on = () => setTabHidden(document.visibilityState === "hidden");
        document.addEventListener("visibilitychange", on);
        return () => document.removeEventListener("visibilitychange", on);
    }, []);

    // Keep a dragged Bunty on screen if the window shrinks.
    useEffect(() => {
        const on = () => setPos((p) => (p ? clamp(p, box.current?.offsetWidth ?? 136, box.current?.offsetHeight ?? 100) : p));
        window.addEventListener("resize", on);
        return () => window.removeEventListener("resize", on);
    }, []);

    useEffect(() => () => window.clearTimeout(sayTimer.current), []);

    if ((quiet && !leaving) || held) return null;

    const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0 || !box.current) return;
        const r = box.current.getBoundingClientRect();
        drag.current = {
            sx: e.clientX, sy: e.clientY,
            r: window.innerWidth - r.right, b: window.innerHeight - r.bottom,
            w: r.width, h: r.height, moved: false,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
        const d = drag.current;
        if (d) {
            if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) {
                d.moved = true;
                setSay(null);
                if (!reduced) setAct({ mood: "picked-up", loop: true });
            }
            if (d.moved) setPos(clamp({ right: d.r - (e.clientX - d.sx), bottom: d.b - (e.clientY - d.sy) }, d.w, d.h));
            return;
        }
        // Rapid wiggling of the cursor over Bunty tickles it.
        const j = jiggle.current;
        const now = Date.now();
        if (now - j.t > 900) j.n = 0;
        j.t = now;
        if (++j.n > 18 && isResting(moodRef.current) && !reduced) { j.n = 0; playOnce("tickled"); }
    };
    const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
        const d = drag.current;
        drag.current = null;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
        if (!d?.moved) return;
        suppressClick.current = true;
        setPos((p) => { if (p) localStorage.setItem(STORE, JSON.stringify(p)); return p; });
        if (!reduced) playOnce("dropped");
    };
    const onEnter = () => {
        if (reduced || drag.current || !isResting(moodRef.current) || Date.now() - lastWiggle.current < 5000) return;
        lastWiggle.current = Date.now();
        playOnce("hover-wiggle");
    };
    const onClick = () => {
        if (suppressClick.current) { suppressClick.current = false; return; }
        show({ mood: "wave", say: "Hi! What do you need?" });
        openSupport();
    };

    const bubbleOnLeft = !!pos && typeof window !== "undefined" && pos.right > window.innerWidth / 2;

    return (
        <div
            ref={box}
            className="bunty-companion pointer-events-none fixed bottom-5 right-3 z-[150] w-[108px] sm:right-5 sm:w-[136px]"
            style={pos ? { right: pos.right, bottom: pos.bottom } : undefined}
        >
            {say && (
                <div
                    role="status"
                    aria-live="polite"
                    className={`pointer-events-auto absolute bottom-full mb-1 w-[200px] rounded-2xl bg-[#15140F] px-3.5 py-2.5 text-[13px] leading-snug text-[#F7F5EF] shadow-lg ${bubbleOnLeft ? "left-0 rounded-bl-md" : "right-0 rounded-br-md"}`}
                >
                    {say}
                </div>
            )}
            <button
                type="button"
                aria-label="Get help from Bunty"
                title="Need help? Ask Bunty. You can also drag me."
                data-support-bunty
                onClick={onClick}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onPointerEnter={onEnter}
                className="pointer-events-auto block w-full cursor-grab touch-none select-none active:cursor-grabbing"
            >
                <BuntyClip mood={act.mood} loop={act.loop} play={!tabHidden} onEnd={onEnd} nonce={act.n} label="Bunty" />
            </button>
        </div>
    );
};

const clamp = (p: Pos, w: number, h: number): Pos => ({
    right: Math.min(Math.max(0, p.right), Math.max(0, window.innerWidth - w)),
    bottom: Math.min(Math.max(0, p.bottom), Math.max(0, window.innerHeight - h)),
});

export default BuntyCompanion;
