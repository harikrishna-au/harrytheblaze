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

    const paint = useCallback((src: CanvasImageSource) => {
        if (!canvas.current) return;
        try { paintKeyed(canvas.current, src); } catch { setFailed(true); }
    }, []);

    useEffect(() => {
        setFailed(false);
        // A slide clip starts off screen, so showing its still first would flash him standing there.
        if (wide && running) return;
        const img = new Image();
        img.onload = () => paint(img);
        img.onerror = () => setFailed(true);
        img.src = gurujiSrc(mood, "jpg", who);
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
        const watchdog = loop ? 0 : window.setTimeout(done, 4500);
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
                width={wide ? 600 : 400}
                height={400}
                role="img"
                aria-label={`${COACH_NAME[who]}, your coach`}
                className="pointer-events-none absolute left-0 top-0 block h-full"
                style={{ width: wide ? "150%" : "100%" }}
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
