import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import GurujiClip from "@/components/GurujiClip";
import { COACH_NAME, buntyIsGone, isGurujiPath, type CoachId, type GurujiBeat, type GurujiMood } from "@/lib/guruji";

type Act = { mood: GurujiMood; loop: boolean; n: number };
const IDLE = (n: number): Act => ({ mood: "idle", loop: true, n });

/**
 * Guruji takes over from Bunty on the coaches page: after Bunty has slid out, Guruji walks in with a namaste,
 * says what he does, then rests, reacts to what the coaches find, falls asleep when you go quiet and stands up
 * again when you return. Leaving the page, he slides out and Bunty comes back.
 */
const GurujiCompanion = () => {
    const { pathname } = useLocation();
    const here = isGurujiPath(pathname);
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const [mounted, setMounted] = useState(false);
    const [shown, setShown] = useState(false);
    const [act, setAct] = useState<Act>(IDLE(0));
    const [say, setSay] = useState<string | null>(null);
    const [who, setWho] = useState<CoachId>("guruji");
    const whoRef = useRef<CoachId>("guruji");
    whoRef.current = who;
    const moodRef = useRef<GurujiMood>("idle");
    moodRef.current = act.mood;
    const sayTimer = useRef<number>();
    const lastActive = useRef(Date.now());

    const play = useCallback((mood: GurujiMood, text?: string, coach?: CoachId) => {
        if (coach && coach !== whoRef.current) { whoRef.current = coach; setWho(coach); }
        setAct((a) => ({ mood, loop: mood === "idle" || mood === "sleep", n: a.n + 1 }));
        if (text) {
            setSay(text);
            window.clearTimeout(sayTimer.current);
            sayTimer.current = window.setTimeout(() => setSay(null), 7000);
        }
    }, []);

    // Enter after Bunty has gone; leave when the page changes.
    useEffect(() => {
        if (here) {
            setMounted(true);
            lastActive.current = Date.now();
            let done = false;
            const enter = () => {
                if (done) return;
                done = true;
                setShown(true);
                whoRef.current = "guruji"; setWho("guruji");
                play("namaste", "Namaste. I am Guruji, your placement coach.");
            };
            // Walk in the moment Bunty has left (or straight away if Bunty was not on screen).
            let t = 0;
            if (reduced || buntyIsGone()) t = window.setTimeout(enter, 80);
            else {
                window.addEventListener("bunty:gone", enter, { once: true });
                t = window.setTimeout(enter, 3600); // never wait forever
            }
            return () => { done = true; window.clearTimeout(t); window.removeEventListener("bunty:gone", enter); };
        }
        setShown(false);
        setSay(null);
        const t = window.setTimeout(() => setMounted(false), 600);
        return () => window.clearTimeout(t);
    }, [here, reduced, play]);

    // A clip finished: namaste leads into the introduction, everything else goes back to rest.
    const onEnd = useCallback(() => {
        const m = moodRef.current;
        if (m === "salute" || m === "wave") return play("idle");
        if (m === "namaste") return play("point", "I do three jobs: shape your plan, help you bounce back, and pick where to aim.");
        if (m === "idle" || m === "sleep") return;
        play("idle");
    }, [play]);

    // Other parts of the page ask Guruji to react.
    useEffect(() => {
        if (!here) return;
        const on = (e: Event) => {
            const b = (e as CustomEvent<GurujiBeat>).detail;
            if (b) { lastActive.current = Date.now(); play(b.mood, b.say, b.who); }
        };
        window.addEventListener("guruji:react", on);
        return () => window.removeEventListener("guruji:react", on);
    }, [here, play]);

    // Sleeps when you go quiet, stands up when you come back.
    useEffect(() => {
        if (!here || reduced) return;
        const touch = () => {
            lastActive.current = Date.now();
            if (moodRef.current === "sleep") play("getup", "Back already? Good.");
        };
        const check = window.setInterval(() => {
            if (Date.now() - lastActive.current > 60000 && moodRef.current === "idle") play("sleep");
        }, 5000);
        window.addEventListener("pointermove", touch, { passive: true });
        window.addEventListener("keydown", touch);
        window.addEventListener("scroll", touch, { passive: true });
        window.addEventListener("pointerdown", touch);
        return () => {
            window.clearInterval(check);
            window.removeEventListener("pointermove", touch);
            window.removeEventListener("keydown", touch);
            window.removeEventListener("scroll", touch);
            window.removeEventListener("pointerdown", touch);
        };
    }, [here, reduced, play]);

    useEffect(() => () => window.clearTimeout(sayTimer.current), []);

    if (!mounted) return null;

    return (
        <div className={`guruji-companion pointer-events-none fixed bottom-5 right-3 z-[150] w-[106px] sm:right-5 sm:w-[140px]${shown ? " is-in" : ""}`}>
            {say && (
                <div
                    role="status"
                    aria-live="polite"
                    className="guruji-say pointer-events-auto absolute bottom-full right-0 mb-1 w-[220px] rounded-2xl rounded-br-md bg-[#15140F] px-3.5 py-2.5 text-[13px] leading-snug text-[#F7F5EF] shadow-lg"
                >
                    <span className="mb-0.5 block text-[11px] font-semibold uppercase tracking-wide text-[#E2B659]">{COACH_NAME[who]}</span>
                    {say}
                </div>
            )}
            <GurujiClip who={who} mood={act.mood} loop={act.loop} nonce={act.n} onEnd={onEnd} play={shown} />
        </div>
    );
};

export default GurujiCompanion;
