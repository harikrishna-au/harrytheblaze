import { useEffect } from "react";
import { useAuth } from "@clerk/clerk-react";
import { API_ENDPOINTS } from "@/arena/lib/api";
import { toast } from "sonner";

const PLAN = "htb_plan_v1";
const ACTIVITY = "htb_activity_v1";
const OWNER = "htb_candidate_owner";
export const CANDIDATE_LOADED = "candidate-state-loaded";
const CANDIDATE_CHANGED = "candidate-state-changed";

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
        if (localStorage.getItem(OWNER)) {
          localStorage.removeItem(PLAN);
          localStorage.removeItem(ACTIVITY);
          localStorage.removeItem(OWNER);
          window.dispatchEvent(new Event(CANDIDATE_LOADED));
        }
      } catch {
        /* storage may be unavailable */
      }
      return;
    }
    let active = true;
    let loading = true;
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
        localStorage.removeItem(PLAN);
        localStorage.removeItem(ACTIVITY);
        window.dispatchEvent(new Event(CANDIDATE_LOADED));
      }
      localStorage.setItem(OWNER, userId);
    } catch {
      /* storage may be unavailable */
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
    void authorizedFetch("GET")
      .then(({ state }) => {
        if (!active) return;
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
      });
    return () => {
      active = false;
      window.removeEventListener(CANDIDATE_CHANGED, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [userId, isLoaded, getToken]);
}
