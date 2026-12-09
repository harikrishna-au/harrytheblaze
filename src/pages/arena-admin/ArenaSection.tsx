import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, Swords } from "lucide-react";
import { toast } from "sonner";
import { getAdminSecret } from "@/lib/admin-auth";

const ARENA = ((import.meta.env.VITE_ARENA_URL as string | undefined) ?? "").replace(/\/$/, "");

interface Room {
  room_id: string;
  participant1_id: string | null;
  participant2_id: string | null;
  difficulty: string | null;
  mode: string | null;
  created_at: string;
}
interface Stats {
  queues: Record<string, number>;
  waitingInDb: number;
}

/** Same admin login as the rest of the panel: the arena server checks the admin key with the same function. */
async function arena<T = any>(path: string, method = "GET"): Promise<T> {
  const res = await fetch(`${ARENA}/api${path}`, {
    method,
    headers: { "x-admin-key": getAdminSecret() },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.message || body?.error || `Arena server said ${res.status}`);
  return body as T;
}

/** A button that needs a second click, so nothing destructive happens by accident. */
function ConfirmButton({
  label,
  onConfirm,
  busy,
}: {
  label: string;
  onConfirm: () => void;
  busy: boolean;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      disabled={busy}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
      className={`rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition-colors disabled:opacity-50 ${armed ? "border-red-600 bg-red-600 text-white" : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"}`}
    >
      {armed ? "Click again to confirm" : label}
    </button>
  );
}

export default function ArenaSection() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!ARENA) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [s, r] = await Promise.all([
        arena<Stats>("/queue/stats"),
        arena<{ data: Room[] }>("/rooms"),
      ]);
      setStats(s);
      setRooms(r.data ?? []);
    } catch (e: any) {
      toast.error(e.message || "Could not reach the arena server");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const act = async (path: string, ok: string) => {
    setBusy(true);
    try {
      await arena(path, "POST");
      toast.success(ok);
      await load();
    } catch (e: any) {
      toast.error(e.message || "That did not work");
    } finally {
      setBusy(false);
    }
  };

  if (!ARENA) {
    return (
      <p className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-600">
        Set <code>VITE_ARENA_URL</code> in Vercel to your arena server address, then redeploy. This
        tab controls the code arena.
      </p>
    );
  }

  const waiting = stats ? Object.values(stats.queues).reduce((a, b) => a + b, 0) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-head text-lg font-bold text-stone-900">
          <Swords className="h-5 w-5" /> Code arena
        </h2>
        <button
          onClick={load}
          className="flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-stone-700 hover:bg-stone-50"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}{" "}
          Refresh
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Waiting in queues", waiting],
          ["Matches running", rooms.length],
          ["Waiting (database)", stats?.waitingInDb ?? 0],
        ].map(([k, v]) => (
          <div key={k as string} className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">{k}</p>
            <p className="mt-1 font-head text-2xl font-black text-stone-900">{v}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <ConfirmButton
          busy={busy}
          label="Clear all queues"
          onConfirm={() => act("/queue/clear", "Queues cleared")}
        />
        <ConfirmButton
          busy={busy}
          label="End all running matches"
          onConfirm={() => act("/rooms/terminate-all", "All matches ended")}
        />
        <ConfirmButton
          busy={busy}
          label="Reset every user to idle"
          onConfirm={() => act("/users/reset", "All users reset")}
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <div className="border-b border-stone-200 px-4 py-2.5 text-[12px] font-semibold text-stone-500">
          Running matches
        </div>
        {rooms.length === 0 ? (
          <p className="px-4 py-6 text-sm text-stone-400">No matches running.</p>
        ) : (
          rooms.map((r) => (
            <div
              key={r.room_id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-4 py-3 last:border-0"
            >
              <div className="text-[13px] text-stone-700">
                <span className="font-semibold">{r.mode ?? "match"}</span> · {r.difficulty ?? "?"} ·
                started{" "}
                {new Date(r.created_at).toLocaleTimeString("en-IN", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
                <span className="ml-2 font-mono text-[11px] text-stone-400">
                  {r.room_id.slice(0, 8)}
                </span>
              </div>
              <ConfirmButton
                busy={busy}
                label="End match"
                onConfirm={() => act(`/rooms/${r.room_id}/terminate`, "Match ended")}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
