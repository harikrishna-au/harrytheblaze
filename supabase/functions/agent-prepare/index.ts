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
  buildMessages, decideBudget, normalizePrepareInput, rulesCoach, sha256Hex, situationKey, validateCoach,
} from "../_shared/agent-core.ts";
import { agentConfig, cachedOutput, callModel, logRun, serviceDb, spend24h, userFreshRuns24h } from "../_shared/agent.ts";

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

    // 3. Budget. A failed lookup counts as "no budget": never spend blind.
    const [spend, userRuns] = await Promise.all([spend24h(db), userFreshRuns24h(db, userId, AGENT)]);
    const decision = decideBudget({
      userFreshRuns24h: userRuns,
      userLimit: cfg.userFreshRuns,
      spend24hInr: spend,
      dailyBudgetInr: cfg.dailyBudgetInr,
    });
    if (decision !== "allow") {
      await logRun(db, { user_id: userId, agent: AGENT, cache_key: cacheKey, status: "rules", error: decision });
      return json({ coach: rules(), source: "rules", reason: decision });
    }

    // 4. One small model call, then validate whatever comes back.
    const reply = await callModel(buildMessages(facts), cfg);
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(reply.content.replace(/^```json\s*|\s*```$/g, ""));
    } catch { /* handled below */ }
    const coach = validateCoach(parsed);

    if (!coach) {
      // We paid for the call, so log the cost even though the answer was unusable.
      await logRun(db, {
        user_id: userId, agent: AGENT, cache_key: cacheKey, model: cfg.model, status: "error", error: "unusable model output",
        prompt_tokens: reply.promptTokens, completion_tokens: reply.completionTokens, cost_inr: reply.costInr,
      });
      return json({ coach: rules(), source: "rules", reason: "error" });
    }

    await logRun(db, {
      user_id: userId, agent: AGENT, cache_key: cacheKey, output: coach, model: cfg.model, status: "ok",
      prompt_tokens: reply.promptTokens, completion_tokens: reply.completionTokens, cost_inr: reply.costInr,
    });
    return json({ coach, source: "ai" });
  } catch (e) {
    console.error("[agent-prepare]", e instanceof Error ? e.message : e);
    await logRun(db, { user_id: userId, agent: AGENT, cache_key: cacheKey, status: "error", error: e instanceof Error ? e.message : "unknown" });
    return json({ coach: rules(), source: "rules", reason: "error" });
  }
});
