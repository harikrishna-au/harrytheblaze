import { useEffect, useMemo, useState } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { API_ENDPOINTS } from "@/arena/lib/api";

export type ActivityPlatform = "github" | "leetcode" | "codeforces" | "geeksforgeeks";
export const ACTIVITY_PLATFORMS: { id: ActivityPlatform; label: string }[] = [
  { id: "github", label: "GitHub" },
  { id: "leetcode", label: "LeetCode" },
  { id: "codeforces", label: "Codeforces" },
  { id: "geeksforgeeks", label: "GFG" },
];

type SourceState = {
  status: "loading" | "ok" | "error";
  days: Record<string, number>;
  error?: string;
};

/**
 * Daily activity on the coding sites saved in "Coding across platforms" (Clerk unsafeMetadata).
 * Fetched on each visit, when a handle changes, and when the student presses Sync.
 */
export function useExternalActivity() {
  const { user } = useUser();
  const { getToken } = useAuth();
  const saved = (
    user?.unsafeMetadata as { codingProfiles?: Partial<Record<ActivityPlatform, string>> }
  )?.codingProfiles;
  const handles = useMemo(
    () =>
      ACTIVITY_PLATFORMS.map(
        ({ id }) => [id, typeof saved?.[id] === "string" ? saved[id]!.trim() : ""] as const,
      ).filter(([, h]) => h),
    [saved],
  );
  const key = handles.map(([p, h]) => `${p}:${h}`).join("|");
  const [state, setState] = useState<Partial<Record<ActivityPlatform, SourceState>>>({});
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let on = true;
    if (!handles.length) {
      setState({});
      return;
    }
    setState(Object.fromEntries(handles.map(([p]) => [p, { status: "loading", days: {} }])));
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
    (async () => {
      const token = await getToken().catch(() => null);
      await Promise.all(
        handles.map(async ([platform, handle]) => {
          let next: SourceState;
          try {
            if (!token) throw new Error("Sign in again to sync.");
            const q = new URLSearchParams({ platform, handle, tz });
            const res = await fetch(`${API_ENDPOINTS.CANDIDATE}/external-activity?${q}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(body.message ?? "Could not sync right now.");
            next = {
              status: "ok",
              days: body.days && typeof body.days === "object" ? body.days : {},
            };
          } catch (e) {
            next = {
              status: "error",
              days: {},
              error: e instanceof Error ? e.message : "Could not sync.",
            };
          }
          if (on) setState((prev) => ({ ...prev, [platform]: next }));
        }),
      );
    })();
    return () => {
      on = false;
    };
    // handles is derived from key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, getToken, tick]);

  return {
    sources: state,
    connected: handles.map(([p]) => p),
    refresh: () => setTick((t) => t + 1),
  };
}
