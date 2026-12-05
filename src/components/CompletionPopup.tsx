import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { X, Coffee } from "lucide-react";
import qrCode from "@/lib/qr-code.png";
import MascotVideo from "@/components/MascotVideo";

const CompletionPopup = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [scores, setScores] = useState({ matrix: "0", maze: "0", balloon: "0" });

    useEffect(() => {
        const checkCompletion = () => {
            const matrix = localStorage.getItem("completed_matrix");
            const maze = localStorage.getItem("completed_maze");
            const balloon = localStorage.getItem("completed_balloon");

            if (matrix && maze && balloon) {
                setScores({
                    matrix: localStorage.getItem("score_matrix") || "0",
                    maze: localStorage.getItem("score_maze") || "0",
                    balloon: localStorage.getItem("score_balloon") || "0"
                });
                setIsOpen(true);
            }
        };

        // Check on mount
        checkCompletion();

        // Listen for storage events
        window.addEventListener("storage", checkCompletion);
        return () => window.removeEventListener("storage", checkCompletion);
    }, []);

    if (!isOpen) return null;

    return (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full relative animate-in fade-in zoom-in duration-300">
                <button
                    onClick={() => setIsOpen(false)}
                    className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-900 transition-colors"
                >
                    <X className="w-6 h-6" />
                </button>

                <div className="text-center space-y-6">
                    <MascotVideo name="confetti" mode="once" label="The mascot jumps with confetti" className="mx-auto w-full max-w-xs" />

                    <h2 className="text-3xl font-black text-neutral-900">Amazing Job!</h2>
                    <p className="text-lg text-neutral-600">
                        You've successfully completed all 3 assessment games.
                    </p>

                    <div className="grid grid-cols-3 gap-2 text-sm">
                        <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                            <div className="font-bold text-neutral-900">Matrix</div>
                            <div className="text-neutral-500">{scores.matrix}s left</div>
                        </div>
                        <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                            <div className="font-bold text-neutral-900">Maze</div>
                            <div className="text-neutral-500">{scores.maze}s left</div>
                        </div>
                        <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                            <div className="font-bold text-neutral-900">Balloon</div>
                            <div className="text-neutral-500">{scores.balloon}/25</div>
                        </div>
                    </div>

                    <div className="bg-neutral-50 p-6 rounded-2xl border border-neutral-100">
                        <p className="text-sm font-medium text-neutral-500 mb-4">Support my work</p>
                        <a
                            href="https://razorpay.me/@nallanaharikrishna"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-yellow-600 font-bold hover:underline"
                        >
                            <Coffee className="w-4 h-4" />
                            Buy me a chai
                        </a>
                    </div>

                    <Button
                        onClick={() => setIsOpen(false)}
                        className="w-full h-12 bg-neutral-900 text-white rounded-xl hover:bg-neutral-800"
                    >
                        Close
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default CompletionPopup;
