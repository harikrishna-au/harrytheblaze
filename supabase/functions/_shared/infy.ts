// Infy Pass: Infosys preparation only. Access lives in infy_passes, never in profiles.is_premium, which
// opens the whole site. Its coupons are in pass-coupons.ts.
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
