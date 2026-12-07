import { useCallback, useEffect, useRef, useState } from "react";
import GurujiClip from "@/components/GurujiClip";
import { COACH_NAME, buntyIsGone, greeting, type CoachId, type GurujiBeat, type GurujiMood } from "@/lib/guruji";

const WELCOME: Record<CoachId, string> = {
    guruji: "Namaste. Tell me your company and drive date and I will pick today's work.",
    buddy: "Hey. A hard drive is one drive, not you. Log it and let us look.",
    captain: "Rate yourself honestly and I will show where to aim first.",
};
const CHEER: Record<CoachId, string[]> = {
    guruji: ["Twenty minutes today beats two hours once a week.", "Start with your weakest skill. It pays back most."],
    buddy: ["Rough day? It counts for something. Log it.", "You are still in this."],
    captain: ["Pick one target and walk toward it.", "A close fit is a good place to start."],
};

type Act = { mood: GurujiMood; loop: boolean; n: number };

/**
 * A coach's own page header: a big animated coach who walks in after Bunty has left, greets you, reacts to what
 * the coach below finds (gurujiReact), cheers when tapped, sleeps if you go quiet and stands up when you return.
 */
const CoachHero = ({ who }: { who: CoachId }) => {
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [shown, setShown] = useState(false);
    const [act, setAct] = useState<Act>({ mood: "idle", loop: true, n: 0 });
    const [say, setSay] = useState(WELCOME[who]);
    const moodRef = useRef<GurujiMood>("idle");
    moodRef.current = act.mood;
    const lastActive = useRef(Date.now());
    const cheer = useRef(0);

    const play = useCallback((mood: GurujiMood, text?: string) => {
        setAct((a) => ({ mood, loop: mood === "idle" || mood === "sleep", n: a.n + 1 }));
        if (text) setSay(text);
    }, []);

    // Walk in the moment Bunty has left, or straight away if Bunty was not on screen.
    useEffect(() => {
        let done = false;
        const enter = () => {
            if (done) return;
            done = true;
            setShown(true);
            play(greeting(who), WELCOME[who]);
        };
        let t = 0;
        if (reduced || buntyIsGone()) t = window.setTimeout(enter, 80);
        else {
            window.addEventListener("bunty:gone", enter, { once: true });
            t = window.setTimeout(enter, 3600);
        }
        return () => { done = true; window.clearTimeout(t); window.removeEventListener("bunty:gone", enter); };
    }, [who, reduced, play]);

    const onEnd = useCallback(() => {
        const m = moodRef.current;
        if (m !== "idle" && m !== "sleep") play("idle");
    }, [play]);

    // What the coach below finds.
    useEffect(() => {
        const on = (e: Event) => {
            const b = (e as CustomEvent<GurujiBeat>).detail;
            if (b && (b.who ?? "guruji") === who) { lastActive.current = Date.now(); play(b.mood, b.say); }
        };
        window.addEventListener("guruji:react", on);
        return () => window.removeEventListener("guruji:react", on);
    }, [who, play]);

    // Sleeps when you go quiet, stands up when you come back.
    useEffect(() => {
        if (reduced) return;
        const touch = () => {
            lastActive.current = Date.now();
            if (moodRef.current === "sleep") play("getup", "Back already? Good.");
        };
        const check = window.setInterval(() => {
            if (Date.now() - lastActive.current > 60000 && moodRef.current === "idle") play("sleep");
        }, 5000);
        const ev = ["pointermove", "keydown", "scroll", "pointerdown"] as const;
        ev.forEach((n) => window.addEventListener(n, touch, { passive: true }));
        return () => { window.clearInterval(check); ev.forEach((n) => window.removeEventListener(n, touch)); };
    }, [reduced, play]);

    const tap = () => {
        lastActive.current = Date.now();
        const lines = CHEER[who];
        play("happy", lines[cheer.current++ % lines.length]);
    };

    return (
        <div className={`coach-hero${shown ? " is-in" : ""}`}>
            <button type="button" className="coach-hero-face" onClick={tap} aria-label={`Say hi to ${COACH_NAME[who]}`}>
                <GurujiClip who={who} mood={act.mood} loop={act.loop} nonce={act.n} onEnd={onEnd} play={shown} />
            </button>
            <p className="coach-hero-say" role="status" aria-live="polite">
                <span className="coach-hero-name">{COACH_NAME[who]}</span>
                {say}
            </p>
        </div>
    );
};

export default CoachHero;
