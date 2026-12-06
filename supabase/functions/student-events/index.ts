// What a signed-in student did, kept so the coaches can learn from it.
//   { events: [...] }            record plan days, games, drive logs...
//   { action: "list_drives" }    the student's own drive logs, newest first
//   { action: "delete_drives" }  delete all of the student's drive logs (their data, their call)
// Nothing here is free text: every field is checked against a fixed list or pattern, and anything that
// does not fit is dropped, not stored.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { requireUser } from "../_shared/guard.ts";
import { serviceDb } from "../_shared/agent.ts";
import { driveMeta, normalizeDriveLog } from "../_shared/agent-recovery.ts";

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
const MAX_DRIVE_LOGS = 100;

const score = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100_000 ? v : null;

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const auth = await requireUser(req, cors, { scope: "student-events", max: 200 });
  if (auth instanceof Response) return auth;
  const userId = auth;
  const db = serviceDb();

  const body = await req.json().catch(() => null) as { events?: unknown; action?: unknown } | null;
  if (!body) return json({ error: "Bad request." }, 400);

  if (body.action === "list_drives") {
    const { data, error } = await db
      .from("student_events").select("id, company, meta, created_at")
      .eq("user_id", userId).eq("kind", "drive_result").order("created_at", { ascending: false }).limit(50);
    if (error) return json({ error: "Could not load." }, 500);
    const drives = (data ?? []).flatMap((r: { id: string; company: string | null; meta: unknown; created_at: string }) => {
      const log = normalizeDriveLog({ company: r.company, meta: r.meta });
      return log ? [{ id: r.id, created_at: r.created_at, ...log }] : [];
    });
    return json({ drives });
  }

  if (body.action === "delete_drives") {
    const { error } = await db.from("student_events").delete().eq("user_id", userId).eq("kind", "drive_result");
    if (error) return json({ error: "Could not delete." }, 500);
    return json({ deleted: true });
  }

  if (!Array.isArray(body.events)) return json({ error: "No events." }, 400);

  const rows = [];
  let driveLogs = 0;
  for (const e of body.events.slice(0, MAX_PER_CALL)) {
    if (!e || typeof e !== "object") continue;
    const ev = e as Record<string, unknown>;
    if (typeof ev.kind !== "string" || !KINDS.has(ev.kind)) continue;

    // Drive logs are strict: fixed company, round, outcome and blocker tags, nothing else is kept.
    if (ev.kind === "drive_result") {
      const log = normalizeDriveLog(ev);
      if (!log) continue;
      driveLogs++;
      rows.push({ user_id: userId, kind: "drive_result", company: log.company, topic: null, score: null, max_score: null, meta: driveMeta(log) });
      continue;
    }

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
  if (rows.length === 0) return json({ error: "Nothing valid to save." }, 400);

  if (driveLogs > 0) {
    const { count } = await db
      .from("student_events").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("kind", "drive_result");
    if ((count ?? 0) + driveLogs > MAX_DRIVE_LOGS) return json({ error: "You have logged a lot of drives. Delete some first." }, 400);
  }

  const { error } = await db.from("student_events").insert(rows);
  if (error) {
    console.error("[student-events]", error.message);
    return json({ error: "Could not save." }, 500);
  }
  return json({ saved: rows.length });
});
