import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { SessionAuthProvider } from "@/arena/context/SessionAuthContext";
import { AuthProvider } from "@/arena/context/AuthContext";
import { SocketProvider } from "@/arena/context/SocketContext";
import { MatchmakingProvider } from "@/arena/context/MatchmakingContext";
import "@/arena/arena.css";
import BuntyClip from "@/components/BuntyClip";
import { Link } from "react-router-dom";

/** True when the arena server address is set (or when running locally, where it defaults to localhost). */
const CONFIGURED = Boolean(import.meta.env.VITE_ARENA_URL) || !import.meta.env.PROD;

/**
 * Everything under /arena. The live connection (socket), matchmaking and token refresh only exist while a
 * visitor is inside the arena, so the rest of the site never opens a socket.
 */
const ArenaLayout = () => {
    // Dialogs and toasts render outside this tree, so the ink theme is also put on the page while we are here.
    useEffect(() => {
        document.body.classList.add("arena");
        return () => document.body.classList.remove("arena");
    }, []);

    if (!CONFIGURED) {
        return (
            <div className="arena flex min-h-screen flex-col items-center justify-center px-4 text-center">
                <div className="w-44 rounded-[32px] border-2 border-[var(--fg)] bg-[#F0EDE6] p-2" style={{ boxShadow: "5px 5px 0 var(--coral)" }}>
                    <BuntyClip mood="sleep-loop" loop className="w-full" label="Bunty is asleep" />
                </div>
                <h1 className="mt-4 text-5xl text-[var(--fg)]">Arena opens soon</h1>
                <p className="mt-3 max-w-md text-[var(--fg-dim)]">Live duels are not switched on yet. Bunty will wake up when they are.</p>
                <Link to="/dashboard" className="mt-6 border-2 border-[var(--fg)] px-6 py-3 font-bold text-[var(--fg)]" style={{ boxShadow: "4px 4px 0 var(--fg)", borderRadius: 10 }}>Back to practice</Link>
            </div>
        );
    }

    return (
        <AuthProvider>
            <SessionAuthProvider>
                <SocketProvider>
                    <MatchmakingProvider>
                        <div className="arena min-h-screen">
                            <Outlet />
                        </div>
                    </MatchmakingProvider>
                </SocketProvider>
            </SessionAuthProvider>
        </AuthProvider>
    );
};

export default ArenaLayout;
