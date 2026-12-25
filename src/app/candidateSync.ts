import { useEffect } from "react";
import { useAuth } from "@clerk/clerk-react";
import { API_ENDPOINTS, HAS_ARENA } from "@/arena/lib/api";
import { toast } from "sonner";

const PLAN = "htb_plan_v1";
const ACTIVITY = "htb_activity_v1";
const OWNER = "htb_candidate_owner";
/** Holds the account id while this device has progress the server has not confirmed. */
const UNSAVED = "htb_candidate_unsaved";
export const CANDIDATE_LOADED = "candidate-state-loaded";
/** The first load for this student has finished. `detail.ok` is false when the server could not be reached. */
export const CANDIDATE_SETTLED = "candidate-state-settled";
/** The progress server sleeps when idle and can take about a minute to wake. Past this it is not coming. */
const GIVE_UP_MS = 75_000;
const CANDIDATE_CHANGED = "candidate-state-changed";

// Career stage and last practice live only in this browser. They are put away under the account that
// made them, so the next person to sign in here never sees them and the owner gets them back.
const DEVICE_KEYS = ["htb_group_v1", "htb_last_practice_v1"];
const putAway = (owner: string) => {
  for (const key of DEVICE_KEYS) {
    const value = localStorage.getItem(key);
    if (value !== null) localStorage.setItem(`${key}:${owner}`, value);
    localStorage.removeItem(key);
  }
  window.dispatchEvent(new Event("htb-group"));
};
const bringBack = (owner: string) => {
  for (const key of DEVICE_KEYS) {
    const value = localStorage.getItem(`${key}:${owner}`);
    if (value !== null && localStorage.getItem(key) === null) localStorage.setItem(key, value);
    localStorage.removeItem(`${key}:${owner}`);
  }
  window.dispatchEvent(new Event("htb-group"));
};

const read = (key: string) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};

export function saveCandidatePart(key: "plan" | "activity", value: unknown) {
  const storageKey = key === "plan" ? PLAN : ACTIVITY;
  try {
    if (value === null) localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, JSON.stringify(value));
    const owner = localStorage.getItem(OWNER);
    if (owner) localStorage.setItem(UNSAVED, owner);
  } catch {
    /* the current visit still works */
  }
  window.dispatchEvent(new Event(CANDIDATE_CHANGED));
}

export function useCandidateSync() {
  const { userId, isLoaded, getToken } = useAuth();
  useEffect(() => {
    if (!isLoaded) return;
    if (!userId) {
      try {
        const previous = localStorage.getItem(OWNER);
        if (previous) {
          putAway(previous);
          localStorage.removeItem(PLAN);
          localStorage.removeItem(ACTIVITY);
          localStorage.removeItem(OWNER);
          localStorage.removeItem(UNSAVED);
          window.dispatchEvent(new Event(CANDIDATE_LOADED));
        }
      } catch {
        /* storage may be unavailable */
      }
      return;
    }
    let active = true;
    let loading = true;
    let loaded = false;
    let saving = false;
    let pending = false;
    let changedDuringLoad = false;
    let warned = false;
    const warn = () => {
      if (warned || !active) return;
      warned = true;
      toast.error("Your plan is on this device, but it could not sync. Try again when connected.");
    };
    try {
      const owner = localStorage.getItem(OWNER);
      if (owner && owner !== userId) {
        putAway(owner);
        localStorage.removeItem(UNSAVED);
        localStorage.removeItem(PLAN);
        localStorage.removeItem(ACTIVITY);
        window.dispatchEvent(new Event(CANDIDATE_LOADED));
      }
      if (owner !== userId) bringBack(userId);
      localStorage.setItem(OWNER, userId);
    } catch {
      /* storage may be unavailable */
    }

    if (!HAS_ARENA) {
      // After this render, so whoever waits for it is already listening.
      const t = setTimeout(() =>
        window.dispatchEvent(new CustomEvent(CANDIDATE_SETTLED, { detail: { ok: true } })),
      );
      return () => clearTimeout(t);
    }

    const authorizedFetch = async (method: string, body?: unknown) => {
      const token = await getToken({ skipCache: true });
      if (!token) throw new Error("Session expired");
      const response = await fetch(`${API_ENDPOINTS.CANDIDATE}/state`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(GIVE_UP_MS),
      });
      if (!response.ok) throw new Error("Could not sync candidate progress");
      return response.json();
    };
    const save = async () => {
      if (saving) {
        pending = true;
        return;
      }
      saving = true;
      try {
        do {
          pending = false;
          await authorizedFetch("PUT", { plan: read(PLAN), activity: read(ACTIVITY) || {} });
        } while (pending && active);
        if (!pending) localStorage.removeItem(UNSAVED);
      } catch {
        /* keep local data for a future visit */
        warn();
      } finally {
        saving = false;
      }
    };
    const onChange = () => {
      if (loading) changedDuringLoad = true;
      else void save();
    };
    window.addEventListener(CANDIDATE_CHANGED, onChange);
    const onStorage = (event: StorageEvent) => {
      if (event.key === PLAN || event.key === ACTIVITY) onChange();
    };
    window.addEventListener("storage", onStorage);
    // The last visit ended before its progress was saved (a closed tab, a slow server). That progress is newer
    // than the server's copy, so it is sent instead of being replaced.
    try {
      if (localStorage.getItem(UNSAVED) === userId && read(PLAN)) changedDuringLoad = true;
    } catch {
      /* storage may be unavailable */
    }
    void authorizedFetch("GET")
      .then(({ state }) => {
        if (!active) return;
        loaded = true;
        if (state && !changedDuringLoad) {
          try {
            if (state.plan === null) localStorage.removeItem(PLAN);
            else localStorage.setItem(PLAN, JSON.stringify(state.plan));
            localStorage.setItem(ACTIVITY, JSON.stringify(state.activity || {}));
            window.dispatchEvent(new Event(CANDIDATE_LOADED));
          } catch {
            /* current state remains available */
          }
        } else void save();
      })
      .catch(() => {
        /* local data remains available */
        warn();
      })
      .finally(() => {
        loading = false;
        if (active)
          window.dispatchEvent(new CustomEvent(CANDIDATE_SETTLED, { detail: { ok: loaded } }));
      });
    return () => {
      active = false;
      window.removeEventListener(CANDIDATE_CHANGED, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [userId, isLoaded, getToken]);
}
