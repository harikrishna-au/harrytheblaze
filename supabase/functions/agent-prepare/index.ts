// Prepare coach: "what should I do today for my drive?".
//
// Order of work, cheapest first:
//   1. check the request (fixed company list, clamped numbers; no free text ever reaches the model)
//   2. reuse an answer another student in the same situation already got (free)
//   3. check the budget (per student and global); over budget means the rules answer
//   4. one small model call, whose output is validated before anyone sees it
//   5. on any failure, the rules answer. A student always gets something useful.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { requireUser } from "../_shared/guard.ts";
import {
  buildMessages, costInr, normalizePrepareInput, rulesCoach, sha256Hex, situationKey, validateCoach,
} from "../_shared/agent-core.ts";
import { agentConfig, cachedOutput, callModel, finishRun, logRun, reserveRun, serviceDb } from "../_shared/agent.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const AGENT = "prepare";

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const auth = await requireUser(req, cors, { scope: "agent-prepare", max: 30 });
  if (auth instanceof Response) return auth;
  const userId = auth;

  const facts = normalizePrepareInput(await req.json().catch(() => null));
  if (!facts) return json({ error: "Set your company and a drive date in the plan first." }, 400);

  const db = serviceDb();
  const cfg = agentConfig();
  const cacheKey = await sha256Hex(situationKey(facts));
  const rules = () => rulesCoach(facts);

  try {
    // 2. Someone in the same situation already got an answer today.
    const hit = validateCoach(await cachedOutput(db, cacheKey));
    if (hit) {
      await logRun(db, { user_id: userId, agent: AGENT, cache_key: cacheKey, status: "cached" });
      return json({ coach: hit, source: "cache" });
    }

    // 3. Reserve budget atomically (both caps checked and the estimated cost booked in one step).
    //    A failed reservation throws, which lands in the catch below: never spend blind.
    const est = costInr(1500, 400, cfg.rates);
    const { decision, runId } = await reserveRun(db, userId, AGENT, cacheKey, cfg, est);
    if (decision !== "allow" || !runId) {
      await logRun(db, { user_id: userId, agent: AGENT, cache_key: cacheKey, status: "rules", error: decision });
      return json({ coach: rules(), source: "rules", reason: decision });
    }

    // 4. One small model call, then validate whatever comes back.
    let reply;
    try {
      reply = await callModel(buildMessages(facts), cfg);
    } catch (e) {
      // The call failed before billing as far as we know; keep the reservation as the cost so it errs safe.
      await finishRun(db, runId, { status: "error", error: e instanceof Error ? e.message : "model call failed", model: cfg.model });
      throw e;
    }
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(reply.content.replace(/^```json\s*|\s*```$/g, ""));
    } catch { /* handled below */ }
    const coach = validateCoach(parsed);
    const usage = { model: cfg.model, prompt_tokens: reply.promptTokens, completion_tokens: reply.completionTokens, cost_inr: reply.costInr };

    if (!coach) {
      await finishRun(db, runId, { ...usage, status: "error", error: "unusable model output" });
      return json({ coach: rules(), source: "rules", reason: "error" });
    }

    await finishRun(db, runId, { ...usage, status: "ok", output: coach });
    return json({ coach, source: "ai" });
  } catch (e) {
    console.error("[agent-prepare]", e instanceof Error ? e.message : e);
    await logRun(db, { user_id: userId, agent: AGENT, cache_key: cacheKey, status: "error", error: e instanceof Error ? e.message : "unknown" });
    return json({ coach: rules(), source: "rules", reason: "error" });
  }
});
