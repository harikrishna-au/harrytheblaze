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
 * A muted mascot clip that only plays while it is on screen, and shows its still poster for
 * visitors who prefer reduced motion. No card or border: the clip blends into the page.
 * Clicking a "once" clip plays it again.
 */
const MascotVideo = ({ name, label, mode = "once", className = "", fade = false, hotspots }: Props) => {
    const ref = useRef<HTMLVideoElement>(null);
    const [still, setStill] = useState(false);
    const [ended, setEnded] = useState(false);
    const inRouter = useInRouterContext();

    useEffect(() => {
        const v = ref.current;
        if (!v) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setStill(true);
            return;
        }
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
        return () => io.disconnect();
    }, [mode]);

    const replay = useCallback(() => {
        const v = ref.current;
        if (!v || mode !== "once") return;
        setEnded(false);
        v.currentTime = 0;
        void v.play().catch(() => setStill(true));
    }, [mode]);

    // The clip's own cream is graded to pure white; multiply makes white vanish into whatever colour the
    // section behind is, so the mascot appears to stand directly on the page.
    const blend = `mix-blend-multiply ${fade ? "[mask-image:linear-gradient(to_bottom,#000_86%,transparent)]" : ""}`;
    const showLinks = !!hotspots?.length && inRouter && (still || mode === "loop" || ended);

    return (
        <div className={`relative ${className}`}>
            <div className={blend}>
                {still ? (
                    <img src={`/media/${name}.jpg`} alt={label} className="block h-auto w-full" loading="lazy" />
                ) : (
                    <video
                        ref={ref}
                        src={`/media/${name}.mp4`}
                        poster={`/media/${name}.jpg`}
                        muted
                        playsInline
                        loop={mode === "loop"}
                        preload="none"
                        aria-label={label}
                        role="img"
                        className="block h-auto w-full"
                        onEnded={() => setEnded(true)}
                        onClick={replay}
                        onError={() => setStill(true)}
                    />
                )}
            </div>
            {showLinks && <HotspotLayer hotspots={hotspots!} />}
        </div>
    );
};

export default MascotVideo;
