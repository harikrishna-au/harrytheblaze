// Agent harness, the parts that touch the network and the database. The decisions live in
// agent-core.ts (and are tested there); this file only does the I/O.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { costInr, DEFAULT_RATES, type Rates } from "./agent-core.ts";

export const serviceDb = () =>
  createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");

type Db = ReturnType<typeof serviceDb>;

const num = (name: string, fallback: number) => {
  const n = Number(Deno.env.get(name));
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/** All knobs in one place. Every one has a safe default; none is required. */
export function agentConfig() {
  const rates: Rates = { ...DEFAULT_RATES, usdInr: num("AGENT_USD_INR", DEFAULT_RATES.usdInr) };
  return {
    model: Deno.env.get("AGENT_MODEL") || "gpt-4o-mini",
    /** Total rupees all agents may spend in any rolling 24 hours. After that, everyone gets the rules answer. */
    dailyBudgetInr: num("AGENT_DAILY_BUDGET_INR", 50),
    /** Fresh (non-cached) model answers per student per 24 hours. */
    userFreshRuns: num("AGENT_USER_RUNS_PER_DAY", 3),
    rates,
  };
}

export async function spend24h(db: Db): Promise<number> {
  const { data, error } = await db.rpc("agent_spend_24h");
  if (error) throw new Error(`spend lookup failed: ${error.message}`);
  return Number(data ?? 0);
}

export async function userFreshRuns24h(db: Db, userId: string, agent: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error } = await db
    .from("agent_runs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("agent", agent)
    .eq("status", "ok")
    .gte("created_at", since);
  if (error) throw new Error(`user runs lookup failed: ${error.message}`);
  return count ?? 0;
}

export async function cachedOutput(db: Db, cacheKey: string): Promise<unknown | null> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data } = await db
    .from("agent_runs")
    .select("output")
    .eq("cache_key", cacheKey)
    .eq("status", "ok")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1);
  return data?.[0]?.output ?? null;
}

/** Atomically checks both caps and reserves the estimated cost. Throws on any database problem (never spend blind). */
export async function reserveRun(
  db: Db, userId: string, agent: string, cacheKey: string, cfg: ReturnType<typeof agentConfig>, estInr: number,
): Promise<{ decision: "allow" | "user_cap" | "global_cap"; runId: string | null }> {
  const { data, error } = await db.rpc("agent_reserve", {
    p_user: userId, p_agent: agent, p_key: cacheKey,
    p_user_limit: cfg.userFreshRuns, p_budget: cfg.dailyBudgetInr, p_est: estInr,
  });
  if (error) throw new Error(`reserve failed: ${error.message}`);
  const row = Array.isArray(data) ? data[0] : data;
  return { decision: row?.decision, runId: row?.run_id ?? null };
}

/** Replaces the reservation with the real outcome and cost. */
export async function finishRun(db: Db, runId: string, patch: Partial<RunLog>): Promise<void> {
  const { error } = await db.from("agent_runs").update({ ...patch, error: patch.error?.slice(0, 300) }).eq("id", runId);
  if (error) console.error("[agent] could not finish run:", error.message);
}

export interface RunLog {
  user_id: string | null;
  agent: string;
  cache_key: string;
  output?: unknown;
  model?: string;
  prompt_tokens?: number;
  completion_tokens?: number;
  cost_inr?: number;
  status: "ok" | "cached" | "rules" | "error";
  error?: string;
}

/** Logging must never break the student's answer, so failures are only printed. */
export async function logRun(db: Db, row: RunLog): Promise<void> {
  const { error } = await db.from("agent_runs").insert({ ...row, error: row.error?.slice(0, 300) });
  if (error) console.error("[agent] could not log run:", error.message);
}

export interface ModelReply {
  content: string;
  promptTokens: number;
  completionTokens: number;
  costInr: number;
}

/** One small JSON-mode call. Throws on any problem; the caller falls back to the rules answer. */
export async function callModel(
  messages: Array<{ role: string; content: string }>,
  cfg: ReturnType<typeof agentConfig>,
): Promise<ModelReply> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) throw new Error("OPENAI_API_KEY not set");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.3,
      max_tokens: 400,
      response_format: { type: "json_object" },
      messages,
    }),
  });
  if (!res.ok) throw new Error(`model returned ${res.status}`); // body not logged: it can echo the prompt

  const j = await res.json();
  const promptTokens = Number(j.usage?.prompt_tokens ?? 0);
  const completionTokens = Number(j.usage?.completion_tokens ?? 0);
  return {
    content: String(j.choices?.[0]?.message?.content ?? ""),
    promptTokens,
    completionTokens,
    costInr: costInr(promptTokens, completionTokens, cfg.rates),
  };
}
