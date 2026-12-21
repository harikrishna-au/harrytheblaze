import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import { seCall } from "@/lib/sePremium";

/**
 * Does this signed-in user own the Infosys SE pack?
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

export function useSeAccess() {
  const { isLoaded, isSignedIn, getToken, userId } = useAuth();
  const [state, setState] = useState(() => {
    const known = remembered(userId);
    return { access: known, loading: !known };
  });

  const refresh = useCallback(async () => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setState({ access: false, loading: false });
      return;
    }
    try {
      const r = await seCall<{ access?: boolean }>("status", getToken);
      const access = r.ok && !!r.data.access;
      try {
        if (userId) {
          if (access) localStorage.setItem(KEY(userId), "1");
          else if (r.ok) localStorage.removeItem(KEY(userId));
        }
      } catch {
        /* storage blocked: fine, we just lose the head start */
      }
      setState({ access, loading: false });
    } catch {
      setState((prev) => ({ access: prev.access, loading: false }));
    }
  }, [isLoaded, isSignedIn, getToken, userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { ...state, refresh };
}
