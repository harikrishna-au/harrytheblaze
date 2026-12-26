import { supabase } from "@/integrations/supabase/client";
import { normalizeCoupon } from "@/lib/coupon";
import type { PassId } from "@/lib/passes";

async function validateCouponServer(code: string, plan?: PassId): Promise<number | null> {
  try {
    const { data, error } = await supabase.functions.invoke("validate-coupon", {
      body: { coupon_code: code, ...(plan ? { plan } : {}) },
    });
    if (error) return null;
    return data?.valid ? data.amount : null;
  } catch {
    return null;
  }
}

/** A coupon and what it makes each pass cost. A price for one pass is never used for another. */
export interface AppliedCoupon {
  code: string;
  prices: Partial<Record<PassId, number>>;
}

/** Checks a code against every pass on sale. Null when it works on none of them. */
export async function checkCoupon(
  raw: string,
  live: boolean,
  infy = false,
): Promise<AppliedCoupon | null> {
  const code = normalizeCoupon(raw);
  const plans: PassId[] = live ? ["drive", "season"] : ["drive"];
  if (infy) plans.push("infy");
  const amounts = await Promise.all(
    plans.map((id) => validateCouponServer(code, live ? id : undefined)),
  );
  const prices: AppliedCoupon["prices"] = {};
  plans.forEach((id, i) => {
    const amount = amounts[i];
    if (amount !== null) prices[id] = amount;
  });
  return Object.keys(prices).length ? { code, prices } : null;
}
