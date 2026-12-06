// Recovery coach: "what pattern shows up across the drives I logged, and what do I fix first?".
// It reads the student's OWN logs from the database (never a list sent by the browser), summarises them with
// plain code, and only then asks the model to phrase the result.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { requireUser } from "../_shared/guard.ts";
import { sha256Hex, validateCoach } from "../_shared/agent-core.ts";
import { recoveryKey, recoveryMessages, rulesRecovery, summarizeDrives } from "../_shared/agent-recovery.ts";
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

  const auth = await requireUser(req, cors, { scope: "agent-recovery", max: 30 });
  if (auth instanceof Response) return auth;

  const db = serviceDb();
  const { data, error } = await db
    .from("student_events")
    .select("company, meta, created_at")
    .eq("user_id", auth)
    .eq("kind", "drive_result")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) {
    console.error("[agent-recovery] could not read logs:", error.message);
    return json({ error: "Could not load your drive logs." }, 500);
  }

  const facts = summarizeDrives(data ?? [], Date.now());
  // Nothing logged yet: no model, no cost, no database write.
  if (facts.drives === 0) return json({ coach: rulesRecovery(facts), source: "rules", facts });

  const out = await runAgent({
    db,
    userId: auth,
    agent: "recovery",
    cacheKey: await sha256Hex(recoveryKey(facts)),
    messages: recoveryMessages(facts),
    validate: validateCoach,
    rules: () => rulesRecovery(facts),
  });
  return json({ coach: out.value, source: out.source, reason: out.reason, facts });
});
