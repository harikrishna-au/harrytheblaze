// Records what a signed-in student did (a plan day ticked, a game finished, a drive attended).
// The coaches read these rows later. Nothing here is free text: every field is checked
// against a fixed list or pattern, and anything that does not fit is dropped, not stored.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { requireUser } from "../_shared/guard.ts";
import { serviceDb } from "../_shared/agent.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Keep in step with the CHECK constraint in the agent_harness migration.
const KINDS = new Set(["plan_day_done", "game_done", "practice_done", "mock_done", "drive_attended", "drive_result"]);
const COMPANY_RE = /^[a-z0-9-]{1,30}$/;
const TOPIC_RE = /^[a-z0-9 _-]{1,40}$/;
const MAX_PER_CALL = 10;

const score = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100_000 ? v : null;

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const auth = await requireUser(req, cors, { scope: "student-events", max: 200 });
  if (auth instanceof Response) return auth;
  const userId = auth;

  const body = await req.json().catch(() => null) as { events?: unknown } | null;
  if (!body || !Array.isArray(body.events)) return json({ error: "No events." }, 400);

  const rows = [];
  for (const e of body.events.slice(0, MAX_PER_CALL)) {
    if (!e || typeof e !== "object") continue;
    const ev = e as Record<string, unknown>;
    if (typeof ev.kind !== "string" || !KINDS.has(ev.kind)) continue;

    let meta: Record<string, unknown> = {};
    if (ev.meta && typeof ev.meta === "object" && !Array.isArray(ev.meta) && JSON.stringify(ev.meta).length <= 1024) {
      meta = ev.meta as Record<string, unknown>;
    }
    rows.push({
      user_id: userId,
      kind: ev.kind,
      company: typeof ev.company === "string" && COMPANY_RE.test(ev.company) ? ev.company : null,
      topic: typeof ev.topic === "string" && TOPIC_RE.test(ev.topic) ? ev.topic : null,
      score: score(ev.score),
      max_score: score(ev.max_score),
      meta,
    });
  }
  if (rows.length === 0) return json({ saved: 0 });

  const { error } = await serviceDb().from("student_events").insert(rows);
  if (error) {
    console.error("[student-events]", error.message);
    return json({ error: "Could not save." }, 500);
  }
  return json({ saved: rows.length });
});
