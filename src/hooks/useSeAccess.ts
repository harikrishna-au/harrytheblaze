import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import { PREMIUM_CHANGED } from "@/hooks/usePremiumStatus";
import { seCall } from "@/lib/sePremium";

/**
 * Does this signed-in user own the Infosys SE pack, and are they on an Infy Pass (`infyUntil`)?
 * The answer comes from the server (paid purchase, or an existing lifetime Premium
 * account). It only decides which buttons to show: the paid content itself is
 * served by the edge function, which checks again.
 */
// A buyer's last known answer, so the page shows "Open your guide" at once instead of flashing the price.
const KEY = (id: string) => `ys_se_access_${id}`;
const remembered = (id: string | null | undefined) => {
  try {
    return !!id && localStorage.getItem(KEY(id)) === "1";
  } catch {
    return false;
  }
};

const INFY_KEY = (id: string) => `ys_infy_until_${id}`;
const running = (until: unknown): string | null =>
  typeof until === "string" && Date.parse(until) > Date.now() ? until : null;
const rememberedInfy = (id: string | null | undefined) => {
  try {
    return id ? running(localStorage.getItem(INFY_KEY(id))) : null;
  } catch {
    return null;
  }
};

export function useSeAccess() {
  const { isLoaded, isSignedIn, getToken, userId } = useAuth();
  const [state, setState] = useState(() => {
    const known = remembered(userId);
    return { access: known, infyUntil: rememberedInfy(userId), loading: !known };
  });

  const refresh = useCallback(async () => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setState({ access: false, infyUntil: null, loading: false });
      return;
    }
    try {
      const r = await seCall<{ access?: boolean; infyUntil?: string | null }>("status", getToken);
      const infyUntil = r.ok ? running(r.data.infyUntil) : rememberedInfy(userId);
      const access = r.ok && !!r.data.access;
      try {
        if (userId) {
          if (access) localStorage.setItem(KEY(userId), "1");
          else if (r.ok) localStorage.removeItem(KEY(userId));
          if (infyUntil) localStorage.setItem(INFY_KEY(userId), infyUntil);
          else if (r.ok) localStorage.removeItem(INFY_KEY(userId));
        }
      } catch {
        /* storage blocked: fine, we just lose the head start */
      }
      setState({ access, infyUntil, loading: false });
    } catch {
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, [isLoaded, isSignedIn, getToken, userId]);

  useEffect(() => {
    void refresh();
    const recheck = () => void refresh();
    window.addEventListener(PREMIUM_CHANGED, recheck);
    return () => window.removeEventListener(PREMIUM_CHANGED, recheck);
  }, [refresh]);

  return { ...state, refresh };
}
