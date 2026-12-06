// Opportunity coach: "which companies should I aim at first?".
// Plain code ranks the companies from the student's self-ratings. The model only writes a one-line reason for
// each, and any line it writes for a company the code did not pick is thrown away.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { requireUser } from "../_shared/guard.ts";
import { sha256Hex } from "../_shared/agent-core.ts";
import { summarizeDrives } from "../_shared/agent-recovery.ts";
import {
  normalizeRatings, opportunityKey, opportunityMessages, rankCompanies, rulesOpportunity, validateOpportunity, withFallbackLines,
} from "../_shared/agent-opportunity.ts";
import { runAgent } from "../_shared/agent-run.ts";
import { serviceDb } from "../_shared/agent.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const auth = await requireUser(req, cors, { scope: "agent-opportunity", max: 30 });
  if (auth instanceof Response) return auth;

  const body = await req.json().catch(() => null) as { ratings?: unknown } | null;
  const ratings = normalizeRatings(body?.ratings);
  if (!ratings) return json({ error: "Rate your skills first." }, 400);

  const db = serviceDb();

  // The student's own drive logs add context. If they cannot be read, the ranking still works.
  let topBlockers: string[] = [];
  const { data } = await db
    .from("student_events").select("company, meta, created_at")
    .eq("user_id", auth).eq("kind", "drive_result").order("created_at", { ascending: false }).limit(20);
  if (data) topBlockers = summarizeDrives(data, Date.now()).topBlockers.slice(0, 2).map((b) => b.id);

  const picks = rankCompanies(ratings);
  const allowed = picks.map((p) => p.company);

  const out = await runAgent({
    db,
    userId: auth,
    agent: "opportunity",
    cacheKey: await sha256Hex(opportunityKey(picks, topBlockers)),
    messages: opportunityMessages(picks, topBlockers),
    validate: (raw) => validateOpportunity(raw, allowed),
    rules: () => rulesOpportunity(picks, topBlockers),
  });

  const note = withFallbackLines(out.value, picks, topBlockers);
  return json({
    headline: note.headline,
    why: note.why,
    tip: note.tip,
    picks: picks.map((p) => ({ company: p.company, name: p.name, fit: p.fit, focus: p.focus, tier: p.tier, line: note.lines[p.company] })),
    source: out.source,
    reason: out.reason,
  });
});
