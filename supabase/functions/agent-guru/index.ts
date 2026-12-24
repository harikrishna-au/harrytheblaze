// Guruji, for a question the site's own answers do not cover. Same pipeline and budget as the other coaches.
// When there is no AI answer it says so with an empty one, and the page keeps the answer it already had.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { requireUser } from "../_shared/guard.ts";
import { sha256Hex } from "../_shared/agent-core.ts";
import { guruKey, guruMessages, normalizeGuru, validateGuru } from "../_shared/agent-guru.ts";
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

  const auth = await requireUser(req, cors, { scope: "agent-guru", max: 30 });
  if (auth instanceof Response) return auth;

  const input = normalizeGuru(await req.json().catch(() => null));
  if (!input) return json({ error: "Ask a question first." }, 400);

  const out = await runAgent({
    db: serviceDb(),
    userId: auth,
    agent: "guru",
    userLimit: 10,
    cacheKey: await sha256Hex(guruKey(input)),
    messages: guruMessages(input),
    validate: validateGuru,
    rules: () => ({ answer: "", go: [] }),
  });
  return json({ ...out.value, source: out.source, reason: out.reason });
});
