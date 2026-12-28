// Coupon usage and each pass's coupons for /admin → Payments. With an `action` it changes a coupon:
//   coupon_save { plan, code, price }     adds a code to a pass, or changes its price
//   coupon_active { plan, code, active }  switches a code on or off on that pass
// Without one it only reads. coupon_usages used to be publicly readable,
// which exposed coupon names; this reads it with the service role behind the admin password.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireAdmin } from "../_shared/guard.ts";
import { normalizeCoupon, tallyCoupons, type CouponRow } from "../_shared/coupon.ts";
import { checkPassCoupon, listCoupons } from "../_shared/pass-coupons.ts";
import { couponPrice, isPassId, passes } from "../_shared/plans.ts";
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
    if (body.action !== undefined) {
      if (body.action !== "coupon_save" && body.action !== "coupon_active") return json({ error: "Unknown action" }, 400);
      if (!isPassId(body.plan)) return json({ error: "Pick a pass." }, 400);
      const pass = p[body.plan];
      const code = normalizeCoupon(body.code);
      const updated_at = new Date().toISOString();
      if (body.action === "coupon_save") {
        const c = checkPassCoupon(pass, body);
        if ("error" in c) return json({ error: c.error }, 400);
        const { error } = await db
          .from("pass_coupons")
          .upsert({ ...c, active: true, updated_at }, { onConflict: "plan,code" });
        if (error) return json({ error: error.message }, 500);
      } else {
        const active = body.active === true;
        const { data, error } = await db
          .from("pass_coupons")
          .update({ active, updated_at })
          .eq("plan", pass.id)
          .eq("code", code)
          .select("code");
        if (error) return json({ error: error.message }, 500);
        if (!data?.length) {
          // An older built-in code gets its own row the first time it is switched.
          const price = couponPrice(pass, code);
          if (price === null) return json({ error: "That code was not found." }, 404);
          const { error: addError } = await db
            .from("pass_coupons")
            .upsert({ plan: pass.id, code, price, active, updated_at }, { onConflict: "plan,code" });
          if (addError) return json({ error: addError.message }, 500);
        }
      }
    }

    const rows: (CouponRow & { plan: string | null })[] = [];
    let truncated = false;
    for (let page = 0; page < MAX_PAGES; page++) {
      const { data, error } = await db
        .from("coupon_usages")
        .select("coupon_code,created_at,plan")
        .is("archived_at", null) // uses from before the last reset are kept but not counted
        .order("created_at", { ascending: true })
        .range(page * PAGE, page * PAGE + PAGE - 1);
      if (error) return json({ error: error.message }, 500);
      rows.push(...(data as typeof rows));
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

    // Each pass with its codes and how often each was used on it. Null when the table cannot be read.
    const { data: codes, error: codesError } = await db
      .from("pass_coupons")
      .select("plan,code,price,active")
      .order("created_at", { ascending: false });
    if (codesError) console.error("[admin-coupons] pass_coupons read failed", codesError);
    const couponPasses = codesError ? null : [p.drive, p.season, p.infy].map((pass) => {
      const used = new Map(tallyCoupons(rows.filter((r) => r.plan === pass.id)).map((c) => [c.code, c.count]));
      return {
        id: pass.id,
        name: pass.name,
        price: pass.price,
        codes: listCoupons(pass, codes ?? []).map((c) => ({ ...c, used: used.get(c.code) ?? 0 })),
      };
    });

    // Infy Pass sales.
    let infy = null;
    const { data: sold, error: soldError } = await db
      .from("payment_transactions")
      .select("amount")
      .eq("plan", "infy")
      .eq("status", "success")
      .limit(50000);
    if (soldError) console.error("[admin-coupons] Infy sales read failed", soldError);
    else infy = { count: sold.length, revenue: sold.reduce((n: number, r: { amount: number }) => n + Number(r.amount), 0) };

    return json({ ok: true, passes: couponPasses, infySales: infy, truncated, rows: rows.length, totalRedemptions: coupons.reduce((n, c) => n + c.count, 0), coupons, se });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "Unexpected error" }, 500);
  }
});
