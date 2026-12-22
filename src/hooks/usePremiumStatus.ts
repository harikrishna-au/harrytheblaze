import { useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Which kind of member this is. Each one sees a different badge and plan card.
 * founder: bought lifetime Premium before passes. Season Pass that never ends.
 * premium: paid access of another kind (old monthly plan, manual unlock).
 */
export type Tier = "free" | "drive" | "season" | "founder" | "premium";

/** Fired after a payment, so every badge and gate re-checks access without a page refresh. */
export const PREMIUM_CHANGED = "ys:premium-changed";

type PremiumState = {
  userId: string | null;
  isPremium: boolean;
  loading: boolean;
  tier: Tier;
  expiresAt: string | null;
};

export function tierOf(isPremium: boolean, planType: unknown, expiry: unknown): Tier {
  if (!isPremium) return "free";
  if (
    expiry == null &&
    (planType === "season" || planType === "lifetime" || planType == null || planType === "none")
  )
    return "founder";
  if (planType === "drive") return "drive";
  if (planType === "season") return "season";
  return "premium";
}

function isCurrent(expiry: unknown): boolean {
  if (expiry == null) return true;
  if (typeof expiry !== "string") return false;
  const expiresAt = Date.parse(expiry);
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
}

export function usePremiumStatus() {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const userId = user?.id ?? null;
  const [status, setStatus] = useState<PremiumState>({
    userId: null,
    isPremium: false,
    loading: true,
    tier: "free",
    expiresAt: null,
  });

  useEffect(() => {
    if (!isLoaded) return;
    let active = true;
    if (!user || !userId) {
      setStatus({ userId: null, isPremium: false, loading: false, tier: "free", expiresAt: null });
      return;
    }

    // Re-checking the same account keeps the last answer on screen. Going back to "loading" would
    // unmount an open payment popup, or the page a member is working on.
    setStatus((prev) =>
      prev.userId === userId && !prev.loading
        ? prev
        : { userId, isPremium: false, loading: true, tier: "free", expiresAt: null },
    );
    async function checkPremium() {
      let isPremium = false;
      let planType: unknown = null;
      let expiresAt: string | null = null;
      try {
        try {
          await user!.reload();
        } catch {
          /* use cached metadata */
        }
        const meta = user!.publicMetadata as {
          isPremium?: boolean;
          premiumExpiry?: string | null;
          planType?: string;
        };
        const metadataPremium = meta?.isPremium === true && isCurrent(meta.premiumExpiry);
        const { data, error } = await supabase
          .from("profiles")
          .select("is_premium,premium_expires_at,plan_type")
          .eq("user_id", userId)
          .maybeSingle();
        // A database row is authoritative, including an expired or revoked row.
        isPremium = error
          ? false
          : data
            ? data.is_premium === true && isCurrent(data.premium_expires_at)
            : metadataPremium;
        planType = data ? data.plan_type : meta?.planType;
        expiresAt = (data ? data.premium_expires_at : meta?.premiumExpiry) ?? null;
        if (isPremium && !metadataPremium && data?.is_premium) {
          // The server validates the purchase before updating Clerk metadata.
          getToken()
            .then(
              (token) =>
                token &&
                supabase.functions.invoke("sync-premium-to-clerk", {
                  headers: { Authorization: `Bearer ${token}` },
                }),
            )
            .catch(() => {});
        }
      } catch {
        isPremium = false;
      } finally {
        if (active)
          setStatus({
            userId,
            isPremium,
            loading: false,
            tier: tierOf(isPremium, planType, expiresAt),
            expiresAt: isPremium ? expiresAt : null,
          });
      }
    }
    void checkPremium();
    const recheck = () => void checkPremium();
    window.addEventListener(PREMIUM_CHANGED, recheck);
    return () => {
      active = false;
      window.removeEventListener(PREMIUM_CHANGED, recheck);
    };
  }, [user, userId, isLoaded, getToken]);

  const matchesUser = isLoaded && status.userId === userId;
  const expiresAt = matchesUser ? status.expiresAt : null;
  return {
    isPremium: matchesUser && status.isPremium,
    loading: !matchesUser || status.loading,
    tier: matchesUser ? status.tier : ("free" as Tier),
    expiresAt,
    /** Whole days of access left, or null when access never ends. */
    daysLeft: expiresAt
      ? Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 86_400_000))
      : null,
  };
}
