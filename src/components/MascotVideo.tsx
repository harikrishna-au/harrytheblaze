import { useCallback, useEffect, useRef, useState } from "react";
import { useInRouterContext, useNavigate } from "react-router-dom";

/** A clickable area on the clip, in the clip's own 960 x 540 pixel space. */
export type Hotspot = { label: string; to: string; cx: number; cy: number; rx: number; ry: number };

type Props = {
    /** Name of the clip in /public/media (without extension). Has a matching .mp4 and .jpg poster. */
    name: string;
    /** Describes the clip for screen readers. */
    label: string;
    /** "loop" repeats while on screen. "once" plays when it scrolls into view, then holds the last frame. */
    mode?: "loop" | "once";
    className?: string;
    /** Softly fades the bottom edge, for clips where the figures are cropped by the frame. */
    fade?: boolean;
    /** Parts of the clip that link somewhere. Shown once a "once" clip has finished, or always on a loop. */
    hotspots?: Hotspot[];
};

/** The red pen circles a hotspot on hover or keyboard focus, like circling a name on the list. */
const HotspotLayer = ({ hotspots }: { hotspots: Hotspot[] }) => {
    const navigate = useNavigate();
    return (
        <svg viewBox="0 0 960 540" className="pointer-events-none absolute inset-0 h-full w-full" aria-label="Links in the illustration">
            {hotspots.map((h) => {
                const w = Math.max(150, h.label.length * 13 + 36);
                const lx = Math.min(960 - w - 8, Math.max(8, h.cx - w / 2));
                const ly = Math.max(8, h.cy - h.ry - 46);
                return (
                    <a
                        key={h.to + h.label}
                        href={h.to}
                        aria-label={h.label}
                        onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                            e.preventDefault();
                            navigate(h.to);
                        }}
                        className="group pointer-events-auto cursor-pointer outline-none"
                    >
                        <ellipse cx={h.cx} cy={h.cy} rx={h.rx} ry={h.ry} fill="transparent" />
                        <ellipse
                            cx={h.cx}
                            cy={h.cy}
                            rx={h.rx + 6}
                            ry={h.ry + 6}
                            fill="none"
                            stroke="#E5432D"
                            strokeWidth={6}
                            strokeLinecap="round"
                            pathLength={1}
                            strokeDasharray={1}
                            transform={`rotate(-8 ${h.cx} ${h.cy})`}
                            className="[stroke-dashoffset:1] transition-[stroke-dashoffset] duration-500 ease-out group-hover:[stroke-dashoffset:0.04] group-focus-visible:[stroke-dashoffset:0.04]"
                        />
                        <g className="opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                            <rect x={lx} y={ly} width={w} height={36} rx={18} fill="#15140F" />
                            <text x={lx + w / 2} y={ly + 24} textAnchor="middle" fontSize={17} fontWeight={600} fill="#F7F5EF" fontFamily="Inter, system-ui, sans-serif">
                                {h.label}
                            </text>
                        </g>
                    </a>
                );
            })}
        </svg>
    );
};

/**
 * Turns a frame that was drawn on pure white into one with a real alpha channel: the more white a pixel
 * is, the more transparent it becomes, and colours are un-mixed from the white so edges stay clean.
 * Unlike CSS multiply blending this works inside any animated or transformed parent.
 */
const keyOutWhite = (d: Uint8ClampedArray) => {
    for (let i = 0; i < d.length; i += 4) {
        // How far the pixel is from white, boosted so solid shapes (skin, clothes) become fully opaque
        // while only the near-white background and soft shadows stay see-through.
        const alpha = Math.min(1, ((255 - Math.min(d[i], d[i + 1], d[i + 2])) / 255) * 2.2);
        if (alpha < 0.02) {
            d[i + 3] = 0;
            continue;
        }
        // Colour that, drawn at this alpha over white, gives back the original pixel.
        d[i] = 255 - (255 - d[i]) / alpha;
        d[i + 1] = 255 - (255 - d[i + 1]) / alpha;
        d[i + 2] = 255 - (255 - d[i + 2]) / alpha;
        d[i + 3] = alpha * 255;
    }
};

/**
 * A muted mascot clip that only plays while it is on screen, and shows its still poster for
 * visitors who prefer reduced motion. The clip is drawn to a canvas with its white background keyed
 * out, so the mascot stands directly on the page with no card or box. Clicking a "once" clip plays it again.
 */
const MascotVideo = ({ name, label, mode = "once", className = "", fade = false, hotspots }: Props) => {
    const video = useRef<HTMLVideoElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [still, setStill] = useState(false);
    const [ended, setEnded] = useState(false);
    const [failed, setFailed] = useState(false);
    const inRouter = useInRouterContext();

    // Draw a frame (or the poster) onto the canvas with the white keyed out.
    const paint = useCallback((src: CanvasImageSource) => {
        const c = canvas.current;
        if (!c) return;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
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

    // Size the canvas for the screen it is on (sharp on retina, light on phones), then paint the poster.
    useEffect(() => {
        const c = canvas.current;
        if (!c) return;
        const w = Math.round(Math.min(960, Math.max(480, c.clientWidth * (window.devicePixelRatio || 1))));
        c.width = w;
        c.height = Math.round((w * 9) / 16);
        const img = new Image();
        img.onload = () => paint(img);
        img.onerror = () => setFailed(true);
        img.src = `/media/${name}.jpg`;
    }, [name, paint]);

    // Play only while on screen; paint every frame while playing.
    useEffect(() => {
        const v = video.current;
        if (!v) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setStill(true);
            return;
        }
        let handle = 0;
        let useRvfc = false;
        const stop = () => {
            if (!handle) return;
            if (useRvfc) (v as any).cancelVideoFrameCallback(handle);
            else cancelAnimationFrame(handle);
            handle = 0;
        };
        const tick = () => {
            paint(v);
            handle = useRvfc ? (v as any).requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
        };
        const start = () => {
            stop();
            useRvfc = "requestVideoFrameCallback" in v;
            tick();
        };
        const onEnd = () => {
            stop();
            paint(v);
            setEnded(true);
        };
        v.addEventListener("playing", start);
        v.addEventListener("pause", stop);
        v.addEventListener("ended", onEnd);
        const io = new IntersectionObserver(
            ([e]) => {
                if (e.isIntersecting) {
                    if (mode === "once" && v.ended) return;
                    void v.play().catch(() => setStill(true));
                } else {
                    v.pause();
                }
            },
            { threshold: 0.35 },
        );
        io.observe(v);
        return () => {
            io.disconnect();
            stop();
            v.removeEventListener("playing", start);
            v.removeEventListener("pause", stop);
            v.removeEventListener("ended", onEnd);
        };
    }, [mode, paint]);

    const replay = useCallback(() => {
        const v = video.current;
        if (!v || mode !== "once" || still) return;
        setEnded(false);
        v.currentTime = 0;
        void v.play().catch(() => setStill(true));
    }, [mode, still]);

    const fadeClass = fade ? "[mask-image:linear-gradient(to_bottom,#000_86%,transparent)]" : "";
    const showLinks = !!hotspots?.length && inRouter && (still || mode === "loop" || ended);

    return (
        <div className={`relative ${className}`}>
            {failed ? (
                <img src={`/media/${name}.jpg`} alt={label} className="block h-auto w-full mix-blend-multiply" loading="lazy" />
            ) : (
                <canvas
                    ref={canvas}
                    role="img"
                    aria-label={label}
                    onClick={replay}
                    className={`block h-auto w-full ${fadeClass}`}
                    style={{ aspectRatio: "16 / 9" }}
                />
            )}
            {!still && !failed && (
                <video
                    ref={video}
                    src={`/media/${name}.mp4`}
                    muted
                    playsInline
                    loop={mode === "loop"}
                    preload="none"
                    aria-hidden
                    tabIndex={-1}
                    className="pointer-events-none absolute left-0 top-0 h-px w-px opacity-0"
                    onError={() => setFailed(true)}
                />
            )}
            {showLinks && <HotspotLayer hotspots={hotspots!} />}
        </div>
    );
};

export default MascotVideo;
