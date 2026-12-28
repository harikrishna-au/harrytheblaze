// Coupon codes, one list per pass, in pass_coupons and managed in /admin → Payments.
// Codes from before that table (COUPON_CODES_JSON and SEASON_COUPONS in plans.ts) still work until
// admin saves the same code for that pass or turns it off: a row in the table always wins.
//
// No remote imports on purpose: the Supabase client is passed in, so this can be tested without Deno.
import { builtInCoupons, couponPrice, type Pass, type PassId } from "./plans.ts";

// deno-lint-ignore no-explicit-any
type Db = any;

/** What a coupon (trimmed, upper case) makes this pass cost, or null when it does not work on it. */
export async function passCouponPrice(db: Db, pass: Pass, code: string): Promise<number | null> {
  if (!code) return null;
  const { data, error } = await db
    .from("pass_coupons")
    .select("price,active")
    .eq("plan", pass.id)
    .eq("code", code)
    .maybeSingle();
  if (error) {
    // No discount, rather than one that admin may have turned off.
    console.error("[coupons] could not read the coupon", error);
    return null;
  }
  const price = data ? (data.active ? data.price : null) : couponPrice(pass, code);
  return Number.isInteger(price) && price > 0 && price < pass.price ? price : null;
}

/** Checks a coupon typed in admin. Returns what to save, or why it cannot be saved. */
export function checkPassCoupon(
  pass: Pass,
  raw: { code?: unknown; price?: unknown },
): { plan: PassId; code: string; price: number } | { error: string } {
  const code = typeof raw.code === "string" ? raw.code.trim().toUpperCase() : "";
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
    return { error: "Use 3 to 30 letters, numbers, dashes or underscores for the code." };
  }
  const price = raw.price;
  if (typeof price !== "number" || !Number.isInteger(price) || price < 1 || price >= pass.price) {
    return { error: `The price must be a whole number from ₹1 to ₹${pass.price - 1}.` };
  }
  return { plan: pass.id, code, price };
}

export interface PassCoupon {
  code: string;
  price: number;
  active: boolean;
}

/** Every code on a pass, saved ones first, then the older built-in ones nothing has replaced. */
export function listCoupons(pass: Pass, rows: (PassCoupon & { plan: string })[]): PassCoupon[] {
  const saved = rows
    .filter((r) => r.plan === pass.id)
    .map(({ code, price, active }) => ({ code, price, active }));
  const known = new Set(saved.map((r) => r.code));
  const older = Object.entries(builtInCoupons(pass))
    .filter(([code]) => !known.has(code))
    .map(([code, price]) => ({ code, price, active: true }));
  return [...saved, ...older];
}
