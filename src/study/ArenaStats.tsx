import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { API_ENDPOINTS } from "@/arena/lib/api";
import { arenaFetch } from "@/arena/lib/arenaFetch";
import { SessionAuthProvider } from "@/arena/context/SessionAuthContext";
import { Icon3d } from "./Icon3d";

interface Stats {
  totalSessions: number;
  totalProblemsSolved: number;
  winLossRecord: { wins: number; losses: number };
  currentStreak: number;
  rating: number;
  peakRating: number;
  tier: string;
}
interface Match {
  id: string;
  problem?: { title?: string; difficulty?: string };
  date: string;
  result?: { solved?: boolean };
  partner?: { name?: string } | null;
}

function Stats() {
  const { user } = useUser();
  const id = user?.id;
  const [state, setState] = useState<"loading" | "failed" | { stats: Stats; matches: Match[] }>(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!id) return;
    let on = true;
    setState("loading");
    const get = async (url: string) => {
      const res = await arenaFetch(url);
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    };
    Promise.all([
      get(`${API_ENDPOINTS.USER_STATS}/${id}`),
      get(`${API_ENDPOINTS.USER_HISTORY}/${id}?limit=5`),
    ])
      .then(([a, b]) => on && setState({ stats: a.stats, matches: b.history ?? [] }))
      .catch(() => on && setState("failed"));
    return () => {
      on = false;
    };
  }, [id, attempt]);

  if (state === "loading") return <p className="st-small">Getting your matches</p>;
  if (state === "failed" || !state.stats)
    return (
      <p className="st-small" role="status">
        Your matches could not be loaded.{" "}
        <button type="button" className="st-link" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </button>
      </p>
    );
  const { stats, matches } = state;
  if (!stats.totalSessions)
    return (
      <div className="ar-none">
        <Icon3d name="arena" size={76} />
        <div>
          <p>No matches yet. Solve one problem live against a friend.</p>
          <Link to="/arena" className="st-action-link">
            Open the arena
          </Link>
        </div>
      </div>
    );
  const { wins, losses } = stats.winLossRecord;
  return (
    <>
      <dl className="cd-nums four">
        {[
          ["Rating", stats.rating],
          ["Best rating", stats.peakRating],
          ["Won and lost", `${wins} – ${losses}`],
          ["Solved", stats.totalProblemsSolved],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {matches.length > 0 && (
        <ul className="st-list">
          {matches.map((m) => (
            <li key={m.id} className="st-row">
              <span className="st-row-main">
                <span className="st-row-t">{m.problem?.title ?? "Practice match"}</span>
                <span className="st-small">
                  {[
                    m.partner?.name && `With ${m.partner.name}`,
                    new Date(m.date).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className="st-row-end">{m.result?.solved ? "Solved" : "Not solved"}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Matches in the code arena. Loaded on its own, since it brings the arena's sign-in with it. */
export default function ArenaStats() {
  return (
    <SessionAuthProvider>
      <Stats />
    </SessionAuthProvider>
  );
}
