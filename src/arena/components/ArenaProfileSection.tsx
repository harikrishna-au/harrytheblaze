import { AuthProvider } from "@/arena/context/AuthContext";
import { SessionAuthProvider } from "@/arena/context/SessionAuthContext";
import ProfilePage from "@/arena/pages/ProfilePage";
import "@/arena/arena.css";

const CONFIGURED = Boolean(import.meta.env.VITE_ARENA_URL) || !import.meta.env.PROD;

/** The code-arena part of the global profile: rating, win rate, solved by level, recent matches. */
export default function ArenaProfileSection() {
  if (!CONFIGURED)
    return (
      <p className="text-sm text-[var(--ink-3)]">
        Arena stats appear here once live duels are switched on.
      </p>
    );
  return (
    <AuthProvider>
      <SessionAuthProvider>
        <div className="arena arena-panel">
          <ProfilePage embedded />
        </div>
      </SessionAuthProvider>
    </AuthProvider>
  );
}
