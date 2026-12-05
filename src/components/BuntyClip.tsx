import { useCallback, useEffect, useRef, useState } from "react";
import { keyOutWhite } from "@/lib/keyOutWhite";
import type { BuntyMood } from "@/lib/bunty";

type Props = {
    mood: BuntyMood;
    /** Keep playing the clip over and over. Otherwise it plays once and holds the last frame. */
    loop?: boolean;
    /** False shows the still frame and does not load the video. */
    play?: boolean;
    onEnd?: () => void;
    label?: string;
    className?: string;
};

const W = 400;
const H = 374;

/**
 * One of Bunty's clips, drawn on a canvas with the white background keyed out so the creature stands
 * straight on the page. Shows the still until it is told to play, and never plays for visitors who
 * prefer reduced motion.
 */
const BuntyClip = ({ mood, loop = false, play = true, onEnd, label = "Bunty, the youre-selected creature", className = "" }: Props) => {
    const video = useRef<HTMLVideoElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [reduced] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const [failed, setFailed] = useState(false);
    const running = play && !reduced && !failed;

    const paint = useCallback((src: CanvasImageSource) => {
        const c = canvas.current;
        const ctx = c?.getContext("2d", { willReadFrequently: true });
        if (!c || !ctx) return;
        try {
            ctx.clearRect(0, 0, W, H);
            ctx.drawImage(src, 0, 0, W, H);
            const frame = ctx.getImageData(0, 0, W, H);
            keyOutWhite(frame.data);
            ctx.putImageData(frame, 0, 0);
        } catch {
            setFailed(true);
        }
    }, []);

    // The still first, so there is never an empty gap while the clip loads.
    useEffect(() => {
        const img = new Image();
        img.onload = () => paint(img);
        img.onerror = () => setFailed(true);
        img.src = `/bunty/${mood}.jpg`;
    }, [mood, paint]);

    useEffect(() => {
        const v = video.current;
        if (!v || !running) return;
        let handle = 0;
        let rvfc = false;
        const stop = () => {
            if (!handle) return;
            if (rvfc) (v as any).cancelVideoFrameCallback(handle);
            else cancelAnimationFrame(handle);
            handle = 0;
        };
        const tick = () => {
            paint(v);
            handle = rvfc ? (v as any).requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
        };
        const start = () => { stop(); rvfc = "requestVideoFrameCallback" in v; tick(); };
        const done = () => { stop(); paint(v); onEnd?.(); };
        v.addEventListener("playing", start);
        v.addEventListener("pause", stop);
        v.addEventListener("ended", done);
        v.currentTime = 0;
        void v.play().catch(() => setFailed(true));
        return () => {
            stop();
            v.pause();
            v.removeEventListener("playing", start);
            v.removeEventListener("pause", stop);
            v.removeEventListener("ended", done);
        };
        // onEnd is read from the latest render on purpose; restarting on every render would replay the clip.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mood, running, paint]);

    if (failed) {
        return <img src={`/bunty/${mood}.jpg`} alt={label} className={`block h-auto ${className}`} loading="lazy" />;
    }

    return (
        <div className={`relative ${className}`}>
            <canvas ref={canvas} width={W} height={H} role="img" aria-label={label} className="block h-auto w-full" />
            {running && (
                <video
                    ref={video}
                    key={mood}
                    src={`/bunty/${mood}.mp4`}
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

export default BuntyClip;
