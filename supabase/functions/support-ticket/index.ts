// User-facing support tickets. Signed-in users (Clerk token) can file any ticket and see their own;
// signed-out visitors can file non-payment tickets only (a payment claim needs an account to fix).
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { verifyClerkToken } from "../_shared/clerk.ts";
import { rateLimited } from "../_shared/guard.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const CATEGORIES = ["Payment issue", "Technical problem", "Feature request", "Account help", "Other"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    // The anon key is also sent as a Bearer token; it simply won't verify as a Clerk session.
    const userId = token ? await verifyClerkToken(token) : null;
    const body = await req.json().catch(() => ({}));
    const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");

    if (body.action === "mine") {
      if (!userId) return json({ error: "Please sign in." }, 401);
      const { data, error } = await db
        .from("support_tickets")
        .select("id, category, message, payment_ref, status, admin_note, created_at, resolved_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return json({ ok: true, tickets: data ?? [] });
    }

    // create
    const category = CATEGORIES.includes(body.category) ? body.category : "Other";
    const message = String(body.message ?? "").trim().slice(0, 2000);
    const email = String(body.email ?? "").trim().slice(0, 200);
    const name = String(body.name ?? "").trim().slice(0, 120) || null;
    const paymentRef = String(body.payment_ref ?? "").trim().slice(0, 100) || null;

    if (!message) return json({ error: "Please describe your issue." }, 400);
    if (!EMAIL_RE.test(email)) return json({ error: "Please enter a valid email." }, 400);
    if (category === "Payment issue" && !userId) {
      return json({ error: "Please sign in with the account you paid from, so we can fix it." }, 401);
    }
    if (rateLimited(`support:${userId ?? email.toLowerCase()}`, 5)) {
      return json({ error: "You've sent several requests already. We'll get to them soon." }, 429);
    }

    // One open payment ticket per user is enough; a second just buries the first.
    if (userId && category === "Payment issue") {
      const { data: existing } = await db
        .from("support_tickets").select("id").eq("user_id", userId).eq("category", "Payment issue").eq("status", "open").limit(1);
      if (existing?.length) return json({ ok: true, duplicate: true, id: existing[0].id });
    }

    const { data, error } = await db
      .from("support_tickets")
      .insert({ user_id: userId, email, name, category, message, payment_ref: paymentRef })
      .select("id")
      .single();
    if (error) throw error;
    return json({ ok: true, id: data.id });
  } catch (e) {
    console.error(e);
    return json({ error: "Could not send your request. Email support@harrytheblaze.site" }, 500);
  }
});
