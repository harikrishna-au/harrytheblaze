import { useEffect, useRef, useState } from "react";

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
};

/**
 * A muted mascot clip that only plays while it is on screen, and shows its still poster for
 * visitors who prefer reduced motion. No card or border: the clip blends into the page.
 */
const MascotVideo = ({ name, label, mode = "once", className = "", fade = false }: Props) => {
    const ref = useRef<HTMLVideoElement>(null);
    const [still, setStill] = useState(false);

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

    // The clips are graded so their background is pure white; multiply makes white vanish into whatever
    // colour the section behind is, so the mascot appears to stand directly on the page.
    const frame = `mix-blend-multiply ${fade ? "[mask-image:linear-gradient(to_bottom,#000_86%,transparent)]" : ""} ${className}`;

    if (still) {
        return (
            <div className={frame}>
                <img src={`/media/${name}.jpg`} alt={label} className="block h-auto w-full" loading="lazy" />
            </div>
        );
    }

    return (
        <div className={frame}>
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
                onError={() => setStill(true)}
            />
        </div>
    );
};

export default MascotVideo;
