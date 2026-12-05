import { useCallback, useEffect, useRef, useState } from "react";
import { keyOutWhite } from "@/lib/keyOutWhite";
import { STILL_ONLY, stageFor, type BuntyMood } from "@/lib/bunty";
import { buntySrc } from "@/lib/buntyAssets";

type Props = {
    mood: BuntyMood;
    /** Keep playing the clip over and over. Otherwise it plays once and holds the last frame. */
    loop?: boolean;
    /** False shows the still frame and does not load the video. */
    play?: boolean;
    onEnd?: () => void;
    /** Change this to replay the same clip again from the start. */
    nonce?: number;
    label?: string;
    className?: string;
};

// Decoded stills are kept so the gaze poses can swap instantly as the cursor moves.
const stills = new Map<string, HTMLImageElement>();
const loadStill = (mood: string, done: (img: HTMLImageElement) => void, fail: () => void) => {
    const hit = stills.get(mood);
    if (hit?.complete && hit.naturalWidth) return done(hit);
    const img = new Image();
    img.onload = () => { stills.set(mood, img); done(img); };
    img.onerror = fail;
    img.src = buntySrc(mood, "jpg");
};

/**
 * One of Bunty's clips, drawn on a canvas with the white background keyed out so the creature stands
 * straight on the page. Shows the still until it is told to play, and never plays for visitors who
 * prefer reduced motion. Wide clips overflow the stage on purpose, at the same scale as the rest.
 */
const BuntyClip = ({ mood, loop = false, play = true, onEnd, nonce = 0, label = "Bunty, the you’re selected creature", className = "" }: Props) => {
    const video = useRef<HTMLVideoElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const onEndRef = useRef(onEnd);
    onEndRef.current = onEnd;
    const [reduced] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const [failed, setFailed] = useState(false);
    const stage = stageFor(mood);
    const running = play && !reduced && !failed && !STILL_ONLY.has(mood);

    const paint = useCallback((src: CanvasImageSource) => {
        const c = canvas.current;
        const ctx = c?.getContext("2d", { willReadFrequently: true });
        if (!c || !ctx) return;
        try {
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.drawImage(src, 0, 0, c.width, c.height);
            const frame = ctx.getImageData(0, 0, c.width, c.height);
            keyOutWhite(frame.data);
            ctx.putImageData(frame, 0, 0);
        } catch {
            setFailed(true);
        }
    }, []);

    // The still first, so there is never an empty gap while a clip loads.
    useEffect(() => {
        setFailed(false); // a problem with one clip must never leave Bunty stuck as a broken picture for every other clip
        loadStill(mood, paint, () => setFailed(true));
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
            if (v.readyState >= 2) paint(v);
            handle = rvfc ? (v as any).requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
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
        // If the clip never ends (slow network, blocked autoplay, a stalled decoder), move on instead of freezing.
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
      }, [mood, nonce, loop, running, paint]);

    if (failed) {
        return <img src={buntySrc(mood, "jpg")} alt={label} className={`block h-auto ${className}`} loading="lazy" />;
    }

    return (
        <div className={`relative ${className}`} style={{ aspectRatio: "400 / 374" }}>
            <canvas
                ref={canvas}
                width={stage.w}
                height={stage.h}
                role="img"
                aria-label={label}
                className="pointer-events-none absolute block h-auto"
                style={{ left: `${stage.left}%`, top: `${stage.top}%`, width: `${stage.widthPct}%` }}
            />
            {running && (
                <video
                    ref={video}
                    key={`${mood}-${nonce}`}
                    src={buntySrc(mood, "mp4")}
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
