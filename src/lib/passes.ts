import { useEffect, useState } from "react";
import { PROMO_ACTIVE, PROMO_PRICE, REGULAR_PRICE } from "@/lib/promo";

/**
 * Passes: Drive Pass (one drive, 60 days), Season Pass (6 months) and Infy Pass (Infosys only, 60 days). The server's `pricing`
 * function is the source of truth. Until it answers (not deployed yet, or offline) the site
 * keeps the old one-time checkout, so a page never asks for a price the server would refuse.
 */
export type PassId = "drive" | "season" | "infy";
export interface Pass {
  id: PassId;
  name: string;
  price: number;
  days: number;
  coupons: boolean;
}

/** The old price, shown crossed out next to a pass while it is on offer. */
export const PASS_WAS_PRICE: Partial<Record<PassId, number>> = { drive: 499 };
/** The crossed-out price for a pass, only when it is higher than what we charge. */
export const wasPrice = (p: Pass): number | null => {
  const w = PASS_WAS_PRICE[p.id];
  return w && w > p.price ? w : null;
};

export const PASS_COPY: Record<PassId, { tagline: string; points: string[] }> = {
  drive: {
    tagline: "For the drive coming up",
    points: [
      "Full access for 60 days",
      "Plan to drive day, mocks and every round",
      "Coupons work here",
    ],
  },
  season: {
    tagline: "For a whole placement season",
    points: [
      "Full access for 6 months",
      "Every company, every tool",
      "Best if you face several drives",
    ],
  },
  infy: {
    tagline: "For Infosys only",
    points: ["SE Playbook and timed mock", "Every coding question", "The HackWithInfy guides"],
  },
};

const URL_ = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/pricing`;
const CACHE = "ys_pricing_v3";

type Pricing = { live: boolean; plans: Pass[] };
const legacy: Pricing = { live: false, plans: [] };
let inflight: Promise<Pricing> | null = null;

function cached(): Pricing | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(CACHE) || "null");
    return v && Array.isArray(v.plans) && v.plans.length ? { live: true, plans: v.plans } : null;
  } catch {
    return null;
  }
}

function isPass(p: unknown): p is Pass {
  const x = p as Pass;
  return (
    !!x &&
    (x.id === "drive" || x.id === "season" || x.id === "infy") &&
    Number.isInteger(x.price) &&
    x.price > 0 &&
    Number.isInteger(x.days)
  );
}

export function loadPricing(): Promise<Pricing> {
  const hit = cached();
  if (hit) return Promise.resolve(hit);
  inflight ??= fetch(URL_, {
    headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "" },
    signal: AbortSignal.timeout(6000),
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((body) => {
      const plans = Array.isArray(body?.plans) ? body.plans.filter(isPass) : [];
      if (body?.version !== 2 || plans.length < 2) return legacy;
      try {
        sessionStorage.setItem(CACHE, JSON.stringify({ plans }));
      } catch {
        /* ignore */
      }
      return { live: true, plans };
    })
    .catch(() => legacy)
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Passes when the server sells them. Without an answer, orders are still a 60-day Drive Pass. */
export function usePricing() {
  const [state, setState] = useState<Pricing & { loading: boolean }>(() => {
    const hit = cached();
    return hit ? { ...hit, loading: false } : { ...legacy, loading: true };
  });
  useEffect(() => {
    if (!state.loading) return;
    let on = true;
    loadPricing().then((p) => on && setState({ ...p, loading: false }));
    return () => {
      on = false;
    };
  }, [state.loading]);

  const drive = state.plans.find((p) => p.id === "drive");
  const season = state.plans.find((p) => p.id === "season");
  /** Missing until the server sells it, and then no page offers it. */
  const infy = state.plans.find((p) => p.id === "infy");
  const oneTime = PROMO_ACTIVE ? PROMO_PRICE : REGULAR_PRICE;
  return {
    ...state,
    drive,
    season,
    infy,
    /** The lowest price to show in a nudge or a card. */
    fromPrice: state.live && drive ? drive.price : oneTime,
    /** Short words next to that price. */
    priceNote: "Drive Pass, 60 days",
    /** e.g. "from ₹299". */
    priceLabel: state.live && drive ? `from ₹${drive.price}` : `from ₹${oneTime}`,
  };
}
