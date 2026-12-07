import { useCallback, useEffect, useRef, useState } from "react";
import { paintKeyed } from "@/lib/keyOutWhite";
import { COACH_NAME, gurujiSrc, isSlide, type CoachId, type GurujiMood } from "@/lib/guruji";

type FrameVideo = HTMLVideoElement & {
    requestVideoFrameCallback: (cb: () => void) => number;
    cancelVideoFrameCallback: (h: number) => void;
};

type Props = {
    mood: GurujiMood;
    who?: CoachId;
    loop?: boolean;
    play?: boolean;
    nonce?: number;
    onEnd?: () => void;
    className?: string;
};

/** One Guruji clip on a canvas with the white keyed out. Shows the still first; never plays for reduced motion. */
const GurujiClip = ({ who = "guruji", mood, loop = false, play = true, nonce = 0, onEnd, className = "" }: Props) => {
    const video = useRef<HTMLVideoElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const onEndRef = useRef(onEnd);
    onEndRef.current = onEnd;
    const [reduced] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const [failed, setFailed] = useState(false);
    const running = play && !reduced && !failed;
    const wide = isSlide(mood);

    // One fixed 600x400 canvas for every clip. A normal clip fills its left 400x400 part, a slide clip all of it.
    // Resizing a canvas clears it, which showed as a blank flash when a slide clip handed over to a normal one,
    // so the size never changes and the last frame stays until the next clip draws its own.
    const off = useRef<HTMLCanvasElement | null>(null);
    const wideRef = useRef(wide);
    wideRef.current = wide;
    const paint = useCallback((src: CanvasImageSource) => {
        const main = canvas.current;
        if (!main) return;
        try {
            if (!off.current) off.current = document.createElement("canvas");
            const o = off.current;
            const w = wideRef.current ? 600 : 400;
            if (o.width !== w || o.height !== 400) { o.width = w; o.height = 400; }
            if (!paintKeyed(o, src)) return;
            const ctx = main.getContext("2d");
            if (!ctx) return;
            ctx.clearRect(0, 0, main.width, main.height);
            ctx.drawImage(o, 0, 0);
        } catch { setFailed(true); }
    }, []);

    // The still is only for the very first paint, and for visitors who asked for less motion. While clips are
    // playing, the canvas keeps the last frame until the next clip draws its own, so nothing flashes in between
    // (the old still of the next mood is a different pose and read as a blink).
    const painted = useRef(false);
    useEffect(() => { painted.current = false; }, [who]);
    useEffect(() => {
        setFailed(false);
        if (running && (wide || painted.current)) return;
        const m: GurujiMood = running ? "idle" : mood;
        const img = new Image();
        img.onload = () => { paint(img); painted.current = true; };
        img.onerror = () => setFailed(true);
        img.src = gurujiSrc(m, "jpg", who);
    }, [who, mood, wide, running, paint]);

    useEffect(() => {
        const v = video.current;
        if (!v || !running) return;
        let handle = 0;
        let rvfc = false;
        const stop = () => {
            if (!handle) return;
            if (rvfc) (v as FrameVideo).cancelVideoFrameCallback(handle); else cancelAnimationFrame(handle);
            handle = 0;
        };
        const tick = () => {
            if (v.readyState >= 2) paint(v);
            handle = rvfc ? (v as FrameVideo).requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
        };
        const start = () => { stop(); rvfc = "requestVideoFrameCallback" in v; tick(); };
        let finished = false;
        const done = () => {
            if (finished) return;
            finished = true;
            window.clearTimeout(watchdog);
            stop();
            paint(v);
            onEndRef.current?.();
        };
        const watchdog = loop ? 0 : window.setTimeout(done, 9000);
        v.addEventListener("playing", start);
        v.addEventListener("pause", stop);
        v.addEventListener("ended", done);
        v.currentTime = 0;
        void v.play().catch(() => done());
        return () => {
            window.clearTimeout(watchdog);
            stop();
            v.pause();
            v.removeEventListener("playing", start);
            v.removeEventListener("pause", stop);
            v.removeEventListener("ended", done);
        };
    }, [who, mood, nonce, loop, running, paint]);

    if (failed) return <img src={gurujiSrc(mood, "jpg", who)} alt={COACH_NAME[who]} className={`block h-auto w-full ${className}`} />;

    return (
        <div className={`relative ${className}`} style={{ aspectRatio: "1 / 1" }}>
            <canvas
                ref={canvas}
                width={600}
                height={400}
                role="img"
                aria-label={`${COACH_NAME[who]}, your coach`}
                className="pointer-events-none absolute left-0 top-0 block h-full"
                style={{ width: "150%" }}
            />
            {running && (
                <video
                    ref={video}
                    key={`${who}-${mood}-${nonce}`}
                    src={gurujiSrc(mood, "mp4", who)}
                    muted
                    playsInline
                    loop={loop}
                    preload="auto"
                    aria-hidden
                    tabIndex={-1}
                    className="pointer-events-none absolute left-0 top-0 h-px w-px opacity-0"
                    onError={() => setFailed(true)}
                />
            )}
        </div>
    );
};

export default GurujiClip;
