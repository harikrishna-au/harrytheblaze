// One pipeline for every agent, so the cost controls cannot differ between them:
//   1. reuse a stored answer for the same situation (free)
//   2. reserve budget atomically (per-student and global caps, checked and booked in one step)
//   3. one small model call, then validate whatever came back
//   4. any problem at all: hand back the rules answer. A student always gets something useful.
import { costInr } from "./agent-core.ts";
import { agentConfig, cachedOutput, callModel, finishRun, logRun, reserveRun, serviceDb } from "./agent.ts";

export interface AgentOutcome<V> {
  value: V;
  /** "ai" = fresh model answer, "cache" = shared answer for the same situation, "rules" = no model used. */
  source: "ai" | "cache" | "rules";
  reason?: "user_cap" | "global_cap" | "error";
}

export async function runAgent<V>(o: {
  db: ReturnType<typeof serviceDb>;
  userId: string;
  agent: string;
  cacheKey: string;
  messages: Array<{ role: string; content: string }>;
  /** Checks a model answer (or a stored one). Returns a safe value, or null if unusable. */
  validate: (raw: unknown) => V | null;
  /** The answer with no model at all. */
  rules: () => V;
  /** Fresh answers per student per day, when this agent needs its own number. */
  userLimit?: number;
}): Promise<AgentOutcome<V>> {
  const { db, userId, agent, cacheKey } = o;
  const cfg = { ...agentConfig(), ...(o.userLimit ? { userFreshRuns: o.userLimit } : {}) };
  let runId: string | null = null;

  try {
    const hit = o.validate(await cachedOutput(db, cacheKey));
    if (hit) {
      await logRun(db, { user_id: userId, agent, cache_key: cacheKey, status: "cached" });
      return { value: hit, source: "cache" };
    }

    // A failed reservation throws and lands in the catch below: never spend blind.
    const reserved = await reserveRun(db, userId, agent, cacheKey, cfg, costInr(1500, 400, cfg.rates));
    if (reserved.decision !== "allow" || !reserved.runId) {
      await logRun(db, { user_id: userId, agent, cache_key: cacheKey, status: "rules", error: reserved.decision });
      return { value: o.rules(), source: "rules", reason: reserved.decision === "user_cap" ? "user_cap" : "global_cap" };
    }
    runId = reserved.runId;

    const reply = await callModel(o.messages, cfg);
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(reply.content.replace(/^```json\s*|\s*```$/g, ""));
    } catch { /* handled below */ }
    const value = o.validate(parsed);
    const usage = { model: cfg.model, prompt_tokens: reply.promptTokens, completion_tokens: reply.completionTokens, cost_inr: reply.costInr };

    if (!value) {
      await finishRun(db, runId, { ...usage, status: "error", error: "unusable model output" });
      return { value: o.rules(), source: "rules", reason: "error" };
    }
    // Store the validated value (never the raw model text). A cache hit runs it through validate() again.
    await finishRun(db, runId, { ...usage, status: "ok", output: value as never });
    return { value, source: "ai" };
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown";
    console.error(`[agent-${agent}]`, message);
    // The reservation stays booked as the cost, which errs on the safe side.
    if (runId) await finishRun(db, runId, { status: "error", error: message });
    else await logRun(db, { user_id: userId, agent, cache_key: cacheKey, status: "error", error: message });
    return { value: o.rules(), source: "rules", reason: "error" };
  }
}
