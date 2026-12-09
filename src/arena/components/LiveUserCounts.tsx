import { Users } from "lucide-react";
import { useEffect, useState } from "react";
import { API_ENDPOINTS } from "@/arena/lib/api";

interface LiveUserCountsProps {
  mode: "friendly" | "challenge";
  difficulty: "easy" | "medium" | "hard";
}

export const LiveUserCounts = ({ mode, difficulty }: LiveUserCountsProps) => {
  const [userCount, setUserCount] = useState<number | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchCount() {
      try {
        const res = await fetch(
          `${API_ENDPOINTS.QUEUE_COUNT}?mode=${mode}&difficulty=${difficulty}`,
        );
        const data = await res.json();
        if (isMounted && typeof data.count === "number") {
          setUserCount(data.count);
        }
      } catch {
        if (isMounted) setUserCount(null);
      }
    }
    fetchCount();
    const interval = setInterval(fetchCount, 10000); // Poll every 10s
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [mode, difficulty]);

  return (
    <div
      className="mx-auto flex max-w-md items-center justify-center gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--panel)] px-4 py-2.5"
      role="status"
      aria-live="polite"
    >
      <Users className="w-4 h-4 text-[var(--teal-bright)]" />
      <span className="text-sm text-[var(--fg-dim)]">
        {userCount === null ? (
          "Checking this queue…"
        ) : userCount === 0 ? (
          "No one waiting yet — you can be first."
        ) : (
          <>
            <span className="font-semibold tabular-nums text-[var(--fg)]">{userCount}</span>{" "}
            {userCount === 1 ? "player" : "players"} waiting in {mode} · {difficulty}
          </>
        )}
      </span>
    </div>
  );
};
