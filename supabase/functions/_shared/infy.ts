// Infy Pass: Infosys preparation only. Access lives in infy_passes, never in profiles.is_premium, which
// opens the whole site. Its coupons live in infy_coupons and work on nothing else.
//
// No remote imports on purpose: the Supabase client is passed in, so this can be tested without Deno.
import type { Pass } from "./plans.ts";

// deno-lint-ignore no-explicit-any
type Db = any;

/** When this student's Infy Pass ends, or null when they have none that is still running. */
export async function infyUntil(db: Db, userId: string): Promise<string | null> {
  const { data, error } = await db.from("infy_passes").select("expires_at").eq("user_id", userId).maybeSingle();
  if (error) {
    // Closed, not open, when the table cannot be read.
    console.error("[infy] could not read the pass", error);
    return null;
  }
  return data && Date.parse(data.expires_at) > Date.now() ? data.expires_at : null;
}

/**
 * Opens a paid Infy Pass. Safe to run twice for one order (verify and the webhook both do): the end is
 * counted from when the order was made, and an end date is never moved earlier.
 */
export async function grantInfy(db: Db, userId: string, orderId: string, pass: Pass, orderedAt: Date): Promise<string> {
  const { data, error } = await db.from("infy_passes").select("expires_at").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  const end = new Date(orderedAt.getTime() + pass.days * 86_400_000).toISOString();
  if (data && Date.parse(data.expires_at) >= Date.parse(end)) return data.expires_at;
  const { error: saveError } = await db
    .from("infy_passes")
    .upsert({ user_id: userId, order_id: orderId, expires_at: end, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (saveError) throw saveError;
  return end;
}

/** What an Infy coupon (trimmed, upper case) makes the pass cost, or null when it does not work. */
export async function infyCouponPrice(db: Db, pass: Pass, code: string): Promise<number | null> {
  if (!code) return null;
  const { data, error } = await db.from("infy_coupons").select("price").eq("code", code).eq("active", true).maybeSingle();
  if (error) {
    console.error("[infy] could not read the coupon", error);
    return null;
  }
  const price = data?.price;
  return Number.isInteger(price) && price > 0 && price < pass.price ? price : null;
}

/** Checks a coupon typed in admin. Returns what to save, or why it cannot be saved. */
export function checkInfyCoupon(
  pass: Pass,
  raw: { code?: unknown; price?: unknown },
  usedElsewhere: (code: string) => boolean,
): { code: string; price: number } | { error: string } {
  const code = typeof raw.code === "string" ? raw.code.trim().toUpperCase() : "";
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
    return { error: "Use 3 to 30 letters, numbers, dashes or underscores for the code." };
  }
  if (usedElsewhere(code)) return { error: `${code} is already a coupon for another pass. Pick a different code.` };
  const price = raw.price;
  if (typeof price !== "number" || !Number.isInteger(price) || price < 1 || price >= pass.price) {
    return { error: `The price must be a whole number from ₹1 to ₹${pass.price - 1}.` };
  }
  return { code, price };
}
