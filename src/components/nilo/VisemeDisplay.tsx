import { useState, useEffect, useRef } from "react";
import * as sdk from "microsoft-cognitiveservices-speech-sdk";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Bunty: one mouth-less picture, one blink picture, and 22 mouths (Azure viseme ids 0 to 21), all drawn on the same
// 1024 x 1024 frame so a mouth only has to be swapped, never moved.
const BASE = "/bunty/talk/base.webp";
const BLINK = "/bunty/talk/blink.webp";
const MOUTH_IDS = Array.from({ length: 22 }, (_, i) => i);

// Which mouths suit how loud and how bright the voice is right now. There are no word timings, so the shape is
// chosen from the sound itself: quiet means barely open, loud means wide open, hissy means teeth together.
const QUIET = [12, 1, 4, 13];
const MID = [4, 5, 8, 10, 6, 14, 7, 16];
const LOUD = [2, 3, 9, 11];
const HISS = [15, 6, 16];

interface VisemeDisplayProps {
    text?: string;
    audioSrc?: string | null;
    onAudioEnd?: () => void;
}

export const VisemeDisplay = ({ text, audioSrc, onAudioEnd }: VisemeDisplayProps) => {
    const [imageIndex, setImageIndex] = useState(0);
    const [shouldBlink, setShouldBlink] = useState(false);
    const [showManualPlay, setShowManualPlay] = useState(false);

    // Refs
    const synthesizerRef = useRef<sdk.SpeechSynthesizer | null>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const lastUpdateTimeRef = useRef<number>(0);
    const visemeStepRef = useRef(0);
    const blinkTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // 1. Blinking Logic
    useEffect(() => {
        const triggerBlink = () => {
            setShouldBlink(true);
            setTimeout(() => setShouldBlink(false), 200);
        };
        const startRegularBlinking = () => {
            blinkTimeoutRef.current = setInterval(() => {
                triggerBlink();
            }, 4000 + Math.random() * 2000);
        };
        startRegularBlinking();
        return () => {
            if (blinkTimeoutRef.current) clearInterval(blinkTimeoutRef.current);
        };
    }, []);

    // 2. Main Effect: Play Audio & Try Visemes
    useEffect(() => {
        if (!audioSrc) return;

        setImageIndex(0);
        setShowManualPlay(false);

        // A. Setup Audio Element (Primary Audio Source)
        if (audioRef.current) {
            audioRef.current.src = `data:audio/mp3;base64,${audioSrc}`;
            try {
                const playPromise = audioRef.current.play();
                if (playPromise !== undefined) {
                    playPromise
                        .then(() => {
                            // Init Analyzer for "Volume-Based" movement (Fallback Visuals)
                            initAudioContext();
                            animateVolume();

                            // B. Try Azure for "Better Visuals" (Parallel)
                            // If Azure works, it will override the volume-based animation
                            if (text) startAzureVisemesOnly(text);
                        })
                        .catch(e => {
                            console.warn("VisemeDisplay: Autoplay blocked.", e);
                            setShowManualPlay(true);
                        });
                }
            } catch (e) {
                console.error("Audio Play Error:", e);
                setShowManualPlay(true);
            }
        }
    }, [audioSrc, text]);


    // --- Azure Logic (Visuals ONLY) ---
    // We do NOT use Azure for audio output anymore. We only ask for "Visemes" (lip shapes).
    // This removes the dependency on Azure for hearing sound.
    const startAzureVisemesOnly = (textToSpeak: string) => {
        const speechKey = import.meta.env.VITE_AZURE_SPEECH_KEY;
        const speechRegion = import.meta.env.VITE_AZURE_SPEECH_REGION;

        if (!speechKey || !speechRegion) return;

        try {
            const speechConfig = sdk.SpeechConfig.fromSubscription(speechKey, speechRegion);
            // MUTE Azure Audio (Simulated by null output or synthesized to stream)
            // Ideally we just want the events. 
            // Setting output to null isn't officially supported to "mute", but we can ignore the audio.
            // Using a "PullStream" to capture audio prevents it from playing on speakers.
            const audioConfig = sdk.AudioConfig.fromStreamOutput(sdk.AudioOutputStream.createPullStream());

            if (synthesizerRef.current) {
                try { synthesizerRef.current.close(); } catch (e) { }
            }

            const synthesizer = new sdk.SpeechSynthesizer(speechConfig, audioConfig);
            synthesizerRef.current = synthesizer;

            synthesizer.visemeReceived = (s, e) => {
                if (e.visemeId > 0) {
                    // Override volume animation with precise viseme
                    // However, timing might be off relative to our MP3 playback.
                    // A safer bet for "Hybrid" is: If Azure is connected, we use it.
                    // But syncing two independent streams (MP3 vs Azure TTS) is hard.
                    // 
                    // STRATEGY CHANGE: 
                    // Since Azure is failing/hanging for you, let's stick to 100% Volume Analysis for now.
                    // It is robust. The code below is disabled to ensure STABILITY.
                    // Uncomment to try Azure mixing again later.
                    // setImageIndex(e.visemeId); 
                }
            };

            // Intentionally NOT calling speakTextAsync to avoid network hang risk unless trusted.
            // For now, we rely on the MP3 playback we know works.
        } catch (e) {
            console.warn("Azure Init Error:", e);
        }
    };


    // --- Volume Analysis Implementation ---
    const initAudioContext = () => {
        if (!audioRef.current) return;

        if (!audioContextRef.current) {
            const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
            audioContextRef.current = new AudioContextClass();
            analyserRef.current = audioContextRef.current!.createAnalyser();
            analyserRef.current.fftSize = 256;
        }

        if (!sourceRef.current && audioContextRef.current && analyserRef.current) {
            try {
                sourceRef.current = audioContextRef.current.createMediaElementSource(audioRef.current);
                sourceRef.current.connect(analyserRef.current);
                analyserRef.current.connect(audioContextRef.current.destination);
            } catch (e) {
                console.warn("Source attach error:", e);
            }
        }

        // Resume if suspended
        if (audioContextRef.current?.state === 'suspended') {
            audioContextRef.current.resume();
        }
    };

    const animateVolume = () => {
        if (!analyserRef.current || !audioRef.current || audioRef.current.paused) {
            if (audioRef.current?.paused) setImageIndex(0);
            return;
        }

        const currentTime = Date.now();
        if (currentTime - lastUpdateTimeRef.current >= 50) {
            const bufferLength = analyserRef.current.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);
            analyserRef.current.getByteFrequencyData(dataArray);

            let sum = 0;
            for (let i = 0; i < bufferLength; i++) sum += dataArray[i];
            const average = sum / bufferLength;

            if (average > 10) {
                // Where the energy sits in the spectrum: low numbers are vowels, high numbers are s, sh, f.
                let weighted = 0;
                for (let i = 0; i < bufferLength; i++) weighted += i * dataArray[i];
                const centroid = sum > 0 ? weighted / sum / bufferLength : 0;
                const pool = centroid > 0.3 && average < 70 ? HISS : average > 62 ? LOUD : average > 32 ? MID : QUIET;
                const next = pool[(visemeStepRef.current++ + Math.floor(Math.random() * pool.length)) % pool.length];
                // Never repeat the same mouth twice in a row: that reads as a freeze.
                setImageIndex((prev) => (next === prev ? pool[(pool.indexOf(next) + 1) % pool.length] : next));
            } else {
                setImageIndex(0);
            }
            lastUpdateTimeRef.current = currentTime;
        }

        animationFrameRef.current = requestAnimationFrame(animateVolume);
    };

    const handleManualPlay = () => {
        if (audioContextRef.current?.state === 'suspended') {
            audioContextRef.current.resume();
        }
        if (audioRef.current) {
            audioRef.current.play()
                .then(() => {
                    setShowManualPlay(false);
                    initAudioContext();
                    animateVolume();
                })
                .catch(e => console.error("Manual play failed:", e));
        }
    };

    return (
        <div className="w-full h-full flex items-center justify-center p-4">
            <audio
                ref={audioRef}
                className="hidden"
                crossOrigin="anonymous"
                onEnded={() => {
                    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
                    setImageIndex(0);
                    onAudioEnd?.();
                }}
                onPause={() => setImageIndex(0)}
                onPlay={() => {
                    initAudioContext();
                    animateVolume();
                }}
            />

            <div className="relative w-full max-w-[600px] aspect-square overflow-hidden bg-transparent">
                <style>{`
                    @keyframes bunty-breathe { 0%,100% { transform: scale(1.55) translateY(0); } 50% { transform: scale(1.55, 1.57) translateY(-0.6%); } }
                    @keyframes bunty-talk { 0%,100% { transform: scale(1.55) translateY(0); } 50% { transform: scale(1.55, 1.54) translateY(0.5%); } }
                    @media (prefers-reduced-motion: reduce) { .bunty-stack { animation: none !important; transform: scale(1.55) !important; } }
                `}</style>
                {/* Bunty fills the frame; everything inside is on the same 1024 grid, so the layers stay lined up. */}
                <div
                    className="bunty-stack absolute inset-0"
                    style={{
                        transformOrigin: "50% 54%",
                        animation: `${imageIndex > 0 ? "bunty-talk 0.32s" : "bunty-breathe 3.6s"} ease-in-out infinite`,
                    }}
                >
                    <img src={BASE} alt="Bunty" className="absolute inset-0 h-full w-full object-contain" draggable={false} />

                    {/* Blink */}
                    <img
                        src={BLINK}
                        alt=""
                        aria-hidden
                        className={cn(
                            "absolute inset-0 h-full w-full object-contain transition-opacity duration-75",
                            shouldBlink ? "opacity-100" : "opacity-0"
                        )}
                        draggable={false}
                    />

                    {/* Mouths: all 22 stay loaded and stacked; only the current one shows, so a swap never waits on the network. */}
                    {MOUTH_IDS.map((id) => (
                        <img
                            key={id}
                            src={`/bunty/talk/v${id}.webp`}
                            alt=""
                            aria-hidden
                            draggable={false}
                            className="pointer-events-none absolute"
                            style={{
                                left: "42.27%",
                                top: "57.47%",
                                width: "15.47%",
                                opacity: imageIndex === id || (id === 0 && !MOUTH_IDS.includes(imageIndex)) ? 1 : 0,
                            }}
                        />
                    ))}
                </div>

                    {/* Manual Play Button */}
                    {showManualPlay && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-[1px] rounded-full">
                            <button
                                onClick={handleManualPlay}
                                className="flex items-center gap-2 px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-full font-bold shadow-lg animate-bounce transition-transform transform hover:scale-105"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Tap to Speak
                            </button>
                        </div>
                    )}
            </div>
        </div>
    );
};
