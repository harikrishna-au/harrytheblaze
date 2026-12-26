// Coupon usage and Infy Pass coupons for /admin → Payments. With an `action` it changes an Infy coupon:
//   infy_save { code, price }     adds a code, or changes its price
//   infy_active { code, active }  switches a code on or off
// Without one it only reads. coupon_usages used to be publicly readable,
// which exposed coupon names; this reads it with the service role behind the admin password.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireAdmin } from "../_shared/guard.ts";
import { normalizeCoupon, tallyCoupons, type CouponRow } from "../_shared/coupon.ts";
import { checkInfyCoupon } from "../_shared/infy.ts";
import { couponPrice, passes } from "../_shared/plans.ts";
import { tallySeSales, type SePurchaseRow } from "../_shared/se-stats.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-admin-key, x-client-info",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const PAGE = 1000;
const MAX_PAGES = 50; // up to 50,000 redemptions

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const denied = requireAdmin(req, corsHeaders, { scope: "admin-coupons", max: 60 });
  if (denied) return denied;

  try {
    const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
    const body = await req.json().catch(() => ({}));
    const p = passes();
    if (body.action === "infy_save") {
      const c = checkInfyCoupon(
        p.infy,
        body,
        (code) => couponPrice(p.drive, code) !== null || couponPrice(p.season, code) !== null,
      );
      if ("error" in c) return json({ error: c.error }, 400);
      const { error } = await db
        .from("infy_coupons")
        .upsert({ ...c, active: true, updated_at: new Date().toISOString() }, { onConflict: "code" });
      if (error) return json({ error: error.message }, 500);
    } else if (body.action === "infy_active") {
      const { data, error } = await db
        .from("infy_coupons")
        .update({ active: body.active === true, updated_at: new Date().toISOString() })
        .eq("code", normalizeCoupon(body.code))
        .select("code");
      if (error) return json({ error: error.message }, 500);
      if (!data?.length) return json({ error: "That code was not found." }, 404);
    } else if (body.action !== undefined) {
      return json({ error: "Unknown action" }, 400);
    }

    const rows: CouponRow[] = [];
    let truncated = false;
    for (let page = 0; page < MAX_PAGES; page++) {
      const { data, error } = await db
        .from("coupon_usages")
        .select("coupon_code,created_at")
        .order("created_at", { ascending: true })
        .range(page * PAGE, page * PAGE + PAGE - 1);
      if (error) return json({ error: error.message }, 500);
      rows.push(...(data as CouponRow[]));
      if (!data || data.length < PAGE) break;
      if (page === MAX_PAGES - 1) truncated = true;
    }
    const coupons = tallyCoupons(rows);

    // Infosys SE pack sales. se_purchases is locked to the server, so the admin page reads it here.
    // If the table is missing (migration not run) the rest of the page still works.
    let se = null;
    const { data: seRows, error: seError } = await db
      .from("se_purchases")
      .select("amount,paid_at,email_sent_at")
      .eq("status", "paid")
      .limit(50000);
    if (!seError) se = tallySeSales((seRows ?? []) as SePurchaseRow[]);
    else if (seError.code !== "42P01") console.error("[admin-coupons] se_purchases read failed", seError);

    // The Infy Pass: its codes and its sales. Null until its migration has run.
    let infy = null;
    const { data: codes, error: codesError } = await db
      .from("infy_coupons")
      .select("code,price,active,created_at")
      .order("created_at", { ascending: false });
    if (codesError) console.error("[admin-coupons] infy_coupons read failed", codesError);
    else {
      const { data: sold, error: soldError } = await db
        .from("payment_transactions")
        .select("amount")
        .eq("plan", "infy")
        .eq("status", "success")
        .limit(50000);
      if (soldError) console.error("[admin-coupons] Infy sales read failed", soldError);
      infy = {
        price: p.infy.price,
        codes: codes ?? [],
        sales: soldError ? null : { count: sold.length, revenue: sold.reduce((n: number, r: { amount: number }) => n + Number(r.amount), 0) },
      };
    }

    return json({ ok: true, infy, truncated, rows: rows.length, totalRedemptions: coupons.reduce((n, c) => n + c.count, 0), coupons, se });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "Unexpected error" }, 500);
  }
});
