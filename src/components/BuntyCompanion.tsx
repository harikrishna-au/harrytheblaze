import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { X } from "lucide-react";
import BuntyClip from "@/components/BuntyClip";
import type { BuntyMood } from "@/lib/bunty";

type Beat = { mood: BuntyMood; say?: string };

/** What Bunty does when you arrive somewhere, once per visit to that page. */
const ARRIVALS: Array<[test: (p: string) => boolean, beat: Beat]> = [
    [(p) => p === "/ai-interview", { mood: "nervous", say: "Interview nerves are normal. Pick one and begin." }],
    [(p) => p.startsWith("/coding-questions"), { mood: "think", say: "Stuck on one? Try another topic, then come back." }],
    [(p) => p === "/games" || p === "/dashboard", { mood: "smirk", say: "Ready to beat your best score?" }],
    [(p) => p === "/plan", { mood: "thumbs", say: "Tell me your drive date and I will shape your days." }],
    [(p) => p.startsWith("/connect"), { mood: "wave", say: "Talk to someone who just got placed. It helps." }],
];

const IDLE: BuntyMood[] = ["smirk", "think", "bounce", "wave", "relief"];
const CLICK: Beat[] = [
    { mood: "laugh", say: "You are closer than you think." },
    { mood: "thumbs", say: "20 minutes a day beats 5 hours once." },
    { mood: "jump", say: "One round at a time. You have got this." },
    { mood: "amaze", say: "Circle what you know. Practise what you do not." },
    { mood: "relief", say: "Deep breath. Then the next question." },
];

const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

/** Bunty is not shown while you are mid-game or mid-interview, where a creature would only distract. */
const quietPath = (p: string) => p.startsWith("/game/") || /^\/ai-interview\/[^/]+/.test(p);

/**
 * The little creature that lives in the corner. It waves the first time you visit, reacts to the page you
 * land on, does a small idle thing now and then, and cheers or sulks when other parts of the site call
 * buntyReact(). Click it and it says something kind.
 */
const BuntyCompanion = () => {
    const { pathname } = useLocation();
    const [mood, setMood] = useState<BuntyMood | null>(null);
    const [say, setSay] = useState<string | null>(null);
    const [hidden, setHidden] = useState(() => sessionStorage.getItem("bunty_hidden") === "1");
    const sayTimer = useRef<number>();
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const quiet = quietPath(pathname) || hidden;

    const show = useCallback((beat: Beat) => {
        if (!reduced) setMood(beat.mood);
        if (beat.say) {
            setSay(beat.say);
            window.clearTimeout(sayTimer.current);
            sayTimer.current = window.setTimeout(() => setSay(null), 6500);
        }
    }, [reduced]);

    // First ever visit: wave and introduce.
    useEffect(() => {
        if (quiet || localStorage.getItem("bunty_met")) return;
        const t = window.setTimeout(() => {
            localStorage.setItem("bunty_met", "1");
            show({ mood: "wave", say: "Hi, I am Bunty. I will keep you company while you prep." });
        }, 2800);
        return () => window.clearTimeout(t);
    }, [quiet, show]);

    // Arriving on a page.
    useEffect(() => {
        if (quiet || !localStorage.getItem("bunty_met")) return;
        const hit = ARRIVALS.find(([test]) => test(pathname));
        if (!hit) return;
        const key = `bunty_seen_${pathname}`;
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
        const t = window.setTimeout(() => show(hit[1]), 1600);
        return () => window.clearTimeout(t);
    }, [pathname, quiet, show]);

    // A small idle moment every so often, only while the tab is in front.
    useEffect(() => {
        if (quiet || reduced) return;
        let t = 0;
        const next = () => {
            t = window.setTimeout(() => {
                if (document.visibilityState === "visible" && document.hasFocus()) setMood((m) => m ?? pick(IDLE));
                next();
            }, 14000 + Math.random() * 12000);
        };
        next();
        return () => window.clearTimeout(t);
    }, [quiet, reduced]);

    // Other parts of the site ask Bunty to react.
    useEffect(() => {
        const on = (e: Event) => show((e as CustomEvent<Beat>).detail);
        window.addEventListener("bunty:react", on);
        return () => window.removeEventListener("bunty:react", on);
    }, [show]);

    useEffect(() => () => window.clearTimeout(sayTimer.current), []);

    if (quiet) return null;

    return (
        <div className="bunty-companion pointer-events-none fixed bottom-[88px] right-3 z-[150] w-[84px] sm:right-5 sm:w-[104px]">
            {say && (
                <div
                    role="status"
                    aria-live="polite"
                    className="pointer-events-auto absolute bottom-full right-0 mb-1 w-[200px] rounded-2xl rounded-br-md bg-[#15140F] px-3.5 py-2.5 text-[13px] leading-snug text-[#F7F5EF] shadow-lg"
                >
                    {say}
                </div>
            )}
            <div className="group pointer-events-auto relative">
                <button
                    type="button"
                    aria-label="Hide Bunty for now"
                    onClick={() => { sessionStorage.setItem("bunty_hidden", "1"); setHidden(true); }}
                    className="absolute -left-1 -top-1 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#15140F] text-[#F7F5EF] opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
                >
                    <X className="h-3 w-3" aria-hidden />
                </button>
                <button
                    type="button"
                    aria-label="Say hi to Bunty"
                    onClick={() => show(pick(CLICK))}
                    className="block w-full cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 active:scale-95"
                >
                    <BuntyClip
                        mood={mood ?? "bounce"}
                        play={mood !== null}
                        onEnd={() => window.setTimeout(() => setMood(null), 500)}
                        label="Bunty"
                    />
                </button>
            </div>
        </div>
    );
};

export default BuntyCompanion;
