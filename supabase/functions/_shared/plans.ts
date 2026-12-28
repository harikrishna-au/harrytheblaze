// Passes sold on the site. One place for prices, lengths and the coupon rule, used by
// pricing (what the site shows), create-razorpay-order (what it charges) and
// verify-razorpay-payment / razorpay-webhook (what access a paid order grants).
//
// Prices can be changed without a deploy through the DRIVE_PASS_PRICE, SEASON_PASS_PRICE and
// INFY_PASS_PRICE secrets (whole rupees).
//
// Drive and Season open the whole site. Infy opens Infosys preparation only, so its access is
// kept apart, in infy.ts. Coupons for all three are in pass-coupons.ts.

export type PassId = "drive" | "season" | "infy";

export interface Pass {
  id: PassId;
  name: string;
  price: number;
  days: number;
  /** Whether the general coupons (COUPON_CODES_JSON) lower this pass. See SEASON_COUPONS too. */
  coupons: boolean;
}

const priceFrom = (name: string, fallback: number) => {
  const n = Number(Deno.env.get(name));
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

export function passes(): Record<PassId, Pass> {
  return {
    drive: {
      id: "drive",
      name: "Drive Pass",
      price: priceFrom("DRIVE_PASS_PRICE", 299),
      days: 60,
      coupons: true,
    },
    season: {
      id: "season",
      name: "Season Pass",
      price: priceFrom("SEASON_PASS_PRICE", 699),
      days: 180,
      coupons: false,
    },
    infy: {
      id: "infy",
      name: "Infy Pass",
      price: priceFrom("INFY_PASS_PRICE", 199),
      days: 60,
      coupons: false,
    },
  };
}

export const isPassId = (v: unknown): v is PassId => v === "drive" || v === "season" || v === "infy";

/**
 * The only coupons that work on the Season Pass, with the exact price they give. Kept apart from
 * COUPON_CODES_JSON, whose prices are for the Drive Pass and must never reach the Season Pass.
 */
const SEASON_COUPONS = new Map<string, number>([
  ["NANDHU_INSIGHTS", 499],
  ["NANDU_INSIGHTS", 499],
]);

/** The codes a pass had before pass_coupons, with the price each gives. Admin can replace or stop them. */
export function builtInCoupons(pass: Pass): Record<string, number> {
  if (pass.id === "season") return Object.fromEntries(SEASON_COUPONS);
  if (!pass.coupons) return {};
  try {
    const codes = JSON.parse(Deno.env.get("COUPON_CODES_JSON") ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(codes).filter(
        (c): c is [string, number] => Number.isInteger(c[1]) && (c[1] as number) > 0,
      ),
    );
  } catch {
    return {};
  }
}

/** What a built-in coupon (trimmed, upper case) makes this pass cost, or null. See pass-coupons.ts. */
export function couponPrice(pass: Pass, code: string): number | null {
  const codes = builtInCoupons(pass);
  return code && Object.hasOwn(codes, code) ? codes[code] : null;
}

/**
 * What the buyer pays for a pass. A coupon counts only on a pass it applies to,
 * and only when it lowers the price. Returns the coupon that was used, if any.
 */
export function quote(
  pass: Pass,
  code: string,
  c = couponPrice(pass, code),
): { amount: number; coupon: string | null } {
  return c !== null && c < pass.price
    ? { amount: c, coupon: code }
    : { amount: pass.price, coupon: null };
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
  // This opens the whole site, which an Infy Pass must never do. grantInfy opens that one.
  if (pass.id === "infy") throw new Error("An Infy Pass does not open the whole site");
  const now = Date.now();
  const currentEnd = current?.premium_expires_at ? Date.parse(current.premium_expires_at) : NaN;
  const active =
    current?.is_premium === true && (current.premium_expires_at == null || currentEnd > now);
  if (active && current?.premium_expires_at == null) {
    return {
      is_premium: true,
      plan_type: current?.plan_type === "lifetime" ? "season" : (current?.plan_type ?? "season"),
      premium_expires_at: null,
    };
  }
  const end = orderCreatedAt.getTime() + pass.days * 86_400_000;
  const keepEnd = active && currentEnd > end;
  const plan =
    active && (RANK[current?.plan_type ?? "none"] ?? 0) > RANK[pass.id]
      ? current!.plan_type!
      : pass.id;
  return {
    is_premium: true,
    plan_type: plan,
    premium_expires_at: new Date(keepEnd ? currentEnd : end).toISOString(),
  };
}

/**
 * What a paid payment row grants. `plan` is its own column, written once by
 * create-razorpay-order and never overwritten (the webhook replaces raw_response with the
 * payment entity, so the plan must not live there). The row's created_at is the order time,
 * which keeps the grant the same however many times verify and the webhook run.
 *   'drive' | 'season' | 'infy' → that pass
 *   'legacy'           → lifetime: set by the migration on rows from before passes
 *   null or anything else → throws (fail closed: nothing is granted, support can unlock)
 */
export function txnPass(row: {
  plan?: unknown;
  created_at?: unknown;
}): "legacy" | { pass: Pass; createdAt: Date } {
  if (row.plan === "legacy") return "legacy";
  if (!isPassId(row.plan)) throw new Error(`Payment row has no valid plan: ${String(row.plan)}`);
  const t = typeof row.created_at === "string" ? Date.parse(row.created_at) : NaN;
  return { pass: passes()[row.plan], createdAt: new Date(Number.isFinite(t) ? t : Date.now()) };
}
