import { useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { supabase } from "@/integrations/supabase/client";

type PremiumState = {
    userId: string | null;
    isPremium: boolean;
    loading: boolean;
};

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
    });

    useEffect(() => {
        if (!isLoaded) return;
        let active = true;
        if (!user || !userId) {
            setStatus({ userId: null, isPremium: false, loading: false });
            return;
        }

        setStatus({ userId, isPremium: false, loading: true });
        async function checkPremium() {
            let isPremium = false;
            try {
                try { await user!.reload(); } catch { /* use cached metadata */ }
                const meta = user!.publicMetadata as { isPremium?: boolean; premiumExpiry?: string | null };
                const metadataPremium = meta?.isPremium === true && isCurrent(meta.premiumExpiry);
                const { data, error } = await supabase
                    .from("profiles")
                    .select("is_premium,premium_expires_at")
                    .eq("user_id", userId)
                    .maybeSingle();
                // A database row is authoritative, including an expired or revoked row.
                isPremium = error ? false : data
                    ? data.is_premium === true && isCurrent(data.premium_expires_at)
                    : metadataPremium;
                if (isPremium && !metadataPremium && data?.is_premium) {
                    // The server validates the purchase before updating Clerk metadata.
                    getToken().then((token) => token && supabase.functions.invoke("sync-premium-to-clerk", {
                        headers: { Authorization: `Bearer ${token}` },
                    })).catch(() => {});
                }
            } catch {
                isPremium = false;
            } finally {
                if (active) setStatus({ userId, isPremium, loading: false });
            }
        }
        void checkPremium();
        return () => { active = false; };
    }, [user, userId, isLoaded, getToken]);

    const matchesUser = isLoaded && status.userId === userId;
    return {
        isPremium: matchesUser && status.isPremium,
        loading: !matchesUser || status.loading,
    };
}
