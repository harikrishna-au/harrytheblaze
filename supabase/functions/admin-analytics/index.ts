// Read-only analytics for the /admin → Analytics tab.
// analytics_events has no public read access; this function reads it with the service role
// and only answers callers who know the admin password (same x-admin-key as Connect Ops).
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireAdmin } from "../_shared/guard.ts";
import { computeStats, dayKey, type EventRow } from "../_shared/analytics-stats.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-admin-key, x-client-info",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const WINDOW_DAYS = 90; // how far back retention looks for a student's first visit
const PAGE = 1000; // PostgREST page size
const MAX_PAGES = 60; // hard cap: 60,000 events per read

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const denied = requireAdmin(req, corsHeaders, { scope: "admin-analytics", max: 60 });
  if (denied) return denied;

  try {
    const body = await req.json().catch(() => ({}));
    const days = [7, 30, 90].includes(body?.days) ? body.days : 30;

    const db = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );
    const now = new Date();
    const since = new Date(now.getTime() - WINDOW_DAYS * 86_400_000).toISOString();
    // First moment (Indian time) of the chosen range. Same day count as computeStats.
    const firstDay = dayKey(now.getTime() - (days - 1) * 86_400_000);
    const rangeStart = new Date(`${firstDay}T00:00:00+05:30`).toISOString();

    // Walk backwards from the newest event. Offsets drift when new events arrive.
    const readBack = async (build: () => any) => {
      const found: any[] = [];
      for (let page = 0; page <= MAX_PAGES; page++) {
        let query = build().order("id", { ascending: false }).limit(PAGE);
        if (found.length) query = query.lt("id", found[found.length - 1].id);
        const { data, error } = await query;
        if (error) throw error;
        // One extra page is requested only to learn whether anything was left out.
        if (page === MAX_PAGES) return { found, more: !!data?.length };
        found.push(...(data ?? []));
        if (!data || data.length < PAGE) break;
      }
      return { found, more: false };
    };

    // Full detail for the chosen range. Before it, only signed-in page views: retention needs
    // them to tell a new student from a returning one.
    const [range, history] = await Promise.all([
      readBack(() =>
        db
          .from("analytics_events")
          .select(
            "id,created_at,event,anon_id,session_id,user_id,path,referrer,utm_source,utm_campaign,device,is_pwa,props",
          )
          .gte("created_at", rangeStart),
      ),
      readBack(() =>
        db
          .from("analytics_events")
          .select("id,created_at,event,anon_id,user_id")
          .eq("event", "page_view")
          .not("user_id", "is", null)
          .gte("created_at", since)
          .lt("created_at", rangeStart),
      ),
    ]);
    const rows = [...range.found, ...history.found] as EventRow[];
    const oldest = range.found[range.found.length - 1]?.created_at ?? null;

    // Verified orders, not browser events. If this read fails the page falls back to events.
    const { data: orders, error: ordersError } = await db
      .from("payment_transactions")
      .select("amount,created_at")
      .eq("status", "success")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(PAGE);
    if (ordersError) console.error("payment_transactions", ordersError.message);

    // First-touch attribution expects the oldest retained visit first.
    rows.reverse();
    return json({
      ok: true,
      generatedAt: new Date().toISOString(),
      rows: rows.length,
      truncated: range.more,
      historyTruncated: history.more,
      oldest,
      stats: computeStats(rows, days, now, ordersError ? null : orders),
    });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "Unexpected error" }, 500);
  }
});
