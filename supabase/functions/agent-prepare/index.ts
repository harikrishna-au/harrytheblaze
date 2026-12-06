// Prepare coach: "what should I do today for my drive?".
// Plain code checks the request and falls back to rules; the shared runner handles cache, budget and the model.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { requireUser } from "../_shared/guard.ts";
import { buildMessages, normalizePrepareInput, rulesCoach, sha256Hex, situationKey, validateCoach } from "../_shared/agent-core.ts";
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

  const auth = await requireUser(req, cors, { scope: "agent-prepare", max: 30 });
  if (auth instanceof Response) return auth;

  const facts = normalizePrepareInput(await req.json().catch(() => null));
  if (!facts) return json({ error: "Set your company and a drive date in the plan first." }, 400);

  const out = await runAgent({
    db: serviceDb(),
    userId: auth,
    agent: "prepare",
    cacheKey: await sha256Hex(situationKey(facts)),
    messages: buildMessages(facts),
    validate: validateCoach,
    rules: () => rulesCoach(facts),
  });
  return json({ coach: out.value, source: out.source, reason: out.reason });
});
