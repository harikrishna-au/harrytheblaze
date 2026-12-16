// Passes sold on the site. One place for prices, lengths and the coupon rule, used by
// pricing (what the site shows), create-razorpay-order (what it charges) and
// verify-razorpay-payment / razorpay-webhook (what access a paid order grants).
//
// Prices can be changed without a deploy through the DRIVE_PASS_PRICE and
// SEASON_PASS_PRICE secrets (whole rupees).

export type PassId = "drive" | "season";

export interface Pass {
  id: PassId;
  name: string;
  price: number;
  days: number;
  /** Coupons (COUPON_CODES_JSON) only ever lower the Drive Pass. */
  coupons: boolean;
}

const priceFrom = (name: string, fallback: number) => {
  const n = Number(Deno.env.get(name));
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

export function passes(): Record<PassId, Pass> {
  return {
    drive: { id: "drive", name: "Drive Pass", price: priceFrom("DRIVE_PASS_PRICE", 499), days: 60, coupons: true },
    season: { id: "season", name: "Season Pass", price: priceFrom("SEASON_PASS_PRICE", 1199), days: 180, coupons: false },
  };
}

export const isPassId = (v: unknown): v is PassId => v === "drive" || v === "season";

/** Price of a coupon, or null when the code is unknown. */
export function couponPrice(code: string): number | null {
  if (!code) return null;
  let codes: Record<string, number> = {};
  try {
    codes = JSON.parse(Deno.env.get("COUPON_CODES_JSON") ?? "{}");
  } catch {
    return null;
  }
  const price = codes[code];
  return typeof price === "number" && Number.isInteger(price) && price > 0 ? price : null;
}

/**
 * What the buyer pays for a pass. A coupon counts only on a pass that accepts coupons,
 * and only when it lowers the price. Returns the coupon that was used, if any.
 */
export function quote(pass: Pass, code: string): { amount: number; coupon: string | null } {
  const c = pass.coupons ? couponPrice(code) : null;
  return c !== null && c < pass.price ? { amount: c, coupon: code } : { amount: pass.price, coupon: null };
}

const RANK: Record<string, number> = { none: 0, monthly: 1, drive: 1, season: 2, lifetime: 3 };

export interface ProfileAccess {
  is_premium: boolean | null;
  plan_type: string | null;
  premium_expires_at: string | null;
}

/**
 * The profile fields a paid pass grants. Safe to run twice for the same order (verify and
 * the webhook both call it): the end date is counted from when the order was created, not
 * from now, and an active end date is never moved earlier. An account that never expires
 * (early lifetime buyers) is never given an end date.
 */
export function grant(current: ProfileAccess | null, pass: Pass, orderCreatedAt: Date) {
  const now = Date.now();
  const currentEnd = current?.premium_expires_at ? Date.parse(current.premium_expires_at) : NaN;
  const active = current?.is_premium === true && (current.premium_expires_at == null || currentEnd > now);
  if (active && current?.premium_expires_at == null) {
    return { is_premium: true, plan_type: current?.plan_type === "lifetime" ? "season" : (current?.plan_type ?? "season"), premium_expires_at: null };
  }
  const end = orderCreatedAt.getTime() + pass.days * 86_400_000;
  const keepEnd = active && currentEnd > end;
  const plan = active && (RANK[current?.plan_type ?? "none"] ?? 0) > RANK[pass.id] ? current!.plan_type! : pass.id;
  return {
    is_premium: true,
    plan_type: plan,
    premium_expires_at: new Date(keepEnd ? currentEnd : end).toISOString(),
  };
}

/** The pass an order was created for, from the order kept in payment_transactions.raw_response. */
export function orderPass(rawResponse: unknown): { pass: Pass; createdAt: Date } | null {
  const order = rawResponse as { notes?: { plan?: unknown }; created_at?: unknown } | null;
  const plan = order?.notes?.plan;
  if (!isPassId(plan)) return null;
  const created = typeof order?.created_at === "number" ? new Date(order.created_at * 1000) : new Date();
  return { pass: passes()[plan], createdAt: created };
}
