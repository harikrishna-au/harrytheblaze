/**
 * validate-coupon
 * Server-side coupon validation for premium subscription.
 *
 * Accepts: { coupon_code: string, plan?: "drive" | "season" | "infy" }
 * The answer is for that pass only. Each pass has its own codes in pass_coupons, managed in /admin.
 * Older Drive codes in COUPON_CODES_JSON and Season codes in _shared/plans.ts work until replaced there.
 * Returns: { valid: true, amount: number } | { valid: false }
 *
 * Older codes (set in Supabase Dashboard → Edge Functions → Secrets):
 *   COUPON_CODES_JSON — JSON string mapping code → discounted price in INR
 *   Example: {"HARRY20": 79, "BLAZE10": 99, "LAUNCH50": 59}
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { passCouponPrice } from "../_shared/pass-coupons.ts";
import { isPassId, passes } from "../_shared/plans.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { coupon_code, plan } = await req.json();
    if (!coupon_code || typeof coupon_code !== "string") {
      return new Response(JSON.stringify({ valid: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const code = coupon_code.trim().toUpperCase();
    if (code.length === 0 || code.length > 50) {
      return new Response(JSON.stringify({ valid: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // No plan: a page opened before passes went live, which buys a Drive Pass.
    const amount = await passCouponPrice(
      createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""),
      passes()[isPassId(plan) ? plan : "drive"],
      code,
    );

    if (amount !== null) {
      return new Response(JSON.stringify({ valid: true, amount }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ valid: false }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("[validate-coupon]", err);
    return new Response(JSON.stringify({ valid: false }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
