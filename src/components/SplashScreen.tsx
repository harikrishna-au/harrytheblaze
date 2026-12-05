import { useEffect, useState } from 'react';

// Same cream as the video's own background, so the video blends into the page with no visible edge.
const GROUND = '#F1EDE2';

const SplashScreen = ({ onFinish }: { onFinish: () => void }) => {
    const [phase, setPhase] = useState<'in' | 'out'>('in');
    const [videoFailed, setVideoFailed] = useState(false);

    useEffect(() => {
        // The mascot clip runs 4 s, played at 1.5x so it finishes in about 2.7 s (long enough to see him
        // blink and give the thumbs-up, short enough for ad visitors). If the video cannot play,
        // show the static logo briefly.
        const outAt = videoFailed ? 1000 : 2900;
        const holdTimer = setTimeout(() => setPhase('out'), outAt);
        const doneTimer = setTimeout(() => onFinish(), outAt + 600);
        return () => {
            clearTimeout(holdTimer);
            clearTimeout(doneTimer);
        };
    }, [onFinish, videoFailed]);

    const skip = () => {
        setPhase('out');
        setTimeout(onFinish, 400);
    };

    return (
        <div
            role="img"
            aria-label="youreselected, you're selected"
            // The landing page starts its entrance when the splash begins to fade.
            data-splash=""
            data-leaving={phase === 'out' ? '' : undefined}
            onClick={skip}
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden transition-opacity duration-500 ease-in-out"
            style={{
                background: GROUND,
                opacity: phase === 'out' ? 0 : 1,
                pointerEvents: phase === 'out' ? 'none' : 'auto',
            }}
        >
            {videoFailed ? (
                <img src="/logo.svg" alt="" className="w-72 md:w-96" />
            ) : (
                <video
                    src="/logo-intro.mp4"
                    autoPlay
                    muted
                    playsInline
                    preload="auto"
                    poster="/logo-intro-poster.jpg"
                    onError={() => setVideoFailed(true)}
                    onLoadedMetadata={(e) => { e.currentTarget.playbackRate = 1.5; }}
                    // The 16:9 clip has the mascot centred on cream, so it is contained and blends into GROUND.
                    // On phones (portrait) it is scaled up so the mascot is a readable size.
                    className="block h-full w-full object-contain portrait:h-auto portrait:w-[170vw] portrait:max-w-none"
                />
            )}
            <button
                type="button"
                onClick={(e) => { e.stopPropagation(); skip(); }}
                className="absolute bottom-6 right-5 rounded-full border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold text-[#15140f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15140f]"
            >
                Skip
            </button>
        </div>
    );
};

export default SplashScreen;
