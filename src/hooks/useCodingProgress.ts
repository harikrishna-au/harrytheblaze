import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import { toast } from "sonner";
import { API_ENDPOINTS, HAS_ARENA } from "@/arena/lib/api";

/** With no progress server (staging), ticks are kept on this device, one list per account. */
const LOCAL = (userId: string) => `htb_coding_local_v1:${userId}`;
const readLocal = (userId: string): string[] => {
  try {
    const ids = JSON.parse(localStorage.getItem(LOCAL(userId)) ?? "[]");
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};

/**
 * Ticked coding questions, stored in Supabase per signed-in user.
 * Signed-out visitors can tick items for the current visit only (nothing is kept).
 */
export function useCodingProgress() {
  const { userId, isLoaded, getToken } = useAuth();
  const [done, setDone] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const doneRef = useRef(done);
  doneRef.current = done;

  const request = useCallback(
    async (path: string, method = "GET", body?: unknown) => {
      if (!HAS_ARENA && userId) {
        const id = decodeURIComponent(path.split("/")[2] ?? "");
        const rest = readLocal(userId).filter((x) => x !== id);
        const ids =
          method === "PUT" ? [...rest, id] : method === "DELETE" ? rest : readLocal(userId);
        if (method !== "GET") localStorage.setItem(LOCAL(userId), JSON.stringify(ids));
        return { ids };
      }
      const token = await getToken({ skipCache: true });
      if (!token) throw new Error("Session expired");
      const response = await fetch(`${API_ENDPOINTS.CANDIDATE}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!response.ok) throw new Error("Could not save coding progress");
      return response.json();
    },
    [getToken, userId],
  );

  useEffect(() => {
    if (!isLoaded) return;
    if (!userId) {
      setDone(new Set());
      setLoading(false);
      return;
    }
    setDone(new Set());
    setLoading(true);
    let cancelled = false;
    (async () => {
      let data: { ids: string[] };
      try {
        data = await request("/coding");
      } catch {
        if (!cancelled) {
          toast.error("Could not load your progress. Refresh to try again.");
          setLoading(false);
        }
        return;
      }
      if (cancelled) return;
      const ids = new Set<string>(data.ids ?? []);

      if (cancelled) return;
      // Keep anything ticked while a slow server was still answering.
      setDone((prev) => new Set([...ids, ...prev]));
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, userId, request]);

  const toggle = useCallback(
    async (id: string) => {
      const wasDone = doneRef.current.has(id);
      setDone((prev) => {
        const next = new Set(prev);
        if (wasDone) next.delete(id);
        else next.add(id);
        return next;
      });
      if (!userId) return; // signed out: visit-only

      try {
        await request(`/coding/${encodeURIComponent(id)}`, wasDone ? "DELETE" : "PUT");
      } catch {
        setDone((prev) => {
          const next = new Set(prev);
          if (wasDone) next.add(id);
          else next.delete(id);
          return next;
        });
        toast.error("Could not save that. Check your connection.");
      }
    },
    [userId, request],
  );

  const reset = useCallback(
    async (ids: string[]) => {
      const prev = doneRef.current;
      setDone(new Set([...prev].filter((id) => !ids.includes(id))));
      if (!userId) return;
      try {
        await Promise.all(ids.map((id) => request(`/coding/${encodeURIComponent(id)}`, "DELETE")));
      } catch {
        setDone(prev);
        toast.error("Could not reset. Check your connection.");
      }
    },
    [userId, request],
  );

  return { done, toggle, reset, loading, signedIn: !!userId };
}
