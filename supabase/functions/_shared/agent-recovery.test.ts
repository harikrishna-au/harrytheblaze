// Run with: node supabase/functions/_shared/agent-recovery.test.ts
import assert from "node:assert/strict";
import { BLOCKERS, BLOCKER_IDS, driveMeta, normalizeDriveLog, recoveryKey, recoveryMessages, rulesRecovery, summarizeDrives } from "./agent-recovery.ts";
import { validateCoach, COMPANY_NAMES } from "./agent-core.ts";
import { ROUNDS as UI_ROUNDS, OUTCOMES as UI_OUTCOMES, BLOCKERS as UI_BLOCKERS } from "../../../src/lib/coaches.ts";
import { ROUNDS, OUTCOMES } from "./agent-recovery.ts";
import { COMPANIES } from "../../../src/lib/companies.ts";

let passed = 0;
const t = (name: string, fn: () => void) => { try { fn(); passed++; } catch (e) { console.error(`FAIL  ${name}\n`, e); process.exitCode = 1; } };

const NOW = Date.parse("2026-12-07T10:00:00Z");
const row = (company: string, round: string, outcome: string, blockers: string[], daysAgo = 1) => ({
  company, meta: { round, outcome, blockers }, created_at: new Date(NOW - daysAgo * 86400000).toISOString(),
});

t("accepts a normal drive log and keeps only known blockers", () => {
  const d = normalizeDriveLog({ company: "tcs", meta: { round: "online_test", outcome: "not_cleared", blockers: ["ran_out_of_time", "ran_out_of_time", "made_up", "nerves"] } })!;
  assert.deepEqual(d.blockers, ["ran_out_of_time", "nerves"]);
  assert.deepEqual(driveMeta(d), { round: "online_test", outcome: "not_cleared", blockers: ["ran_out_of_time", "nerves"] });
});

t("rejects unknown company, round or outcome, and prototype keys", () => {
  const ok = { round: "coding", outcome: "cleared", blockers: [] };
  assert.equal(normalizeDriveLog({ company: "google", meta: ok }), null);
  assert.equal(normalizeDriveLog({ company: "constructor", meta: ok }), null);
  assert.equal(normalizeDriveLog({ company: "tcs", meta: { ...ok, round: "__proto__" } }), null);
  assert.equal(normalizeDriveLog({ company: "tcs", meta: { ...ok, outcome: "toString" } }), null);
  assert.equal(normalizeDriveLog(null), null);
});

t("caps blockers at four and ignores free text fields", () => {
  const d = normalizeDriveLog({ company: "wipro", note: "they were rude", meta: { round: "hr", outcome: "not_cleared", blockers: BLOCKER_IDS, note: "x" } })!;
  assert.equal(d.blockers.length, 4);
  assert.ok(!JSON.stringify(driveMeta(d)).includes("rude"));
});

t("summary counts outcomes, ranks blockers and finds the weakest round", () => {
  const f = summarizeDrives([
    row("tcs", "online_test", "not_cleared", ["ran_out_of_time", "accuracy"], 2),
    row("wipro", "online_test", "not_cleared", ["ran_out_of_time"], 10),
    row("infosys", "technical", "not_cleared", ["nerves"], 20),
    row("accenture", "coding", "cleared", [], 30),
  ], NOW);
  assert.equal(f.drives, 4);
  assert.equal(f.notCleared, 3);
  assert.equal(f.cleared, 1);
  assert.deepEqual(f.topBlockers[0], { id: "ran_out_of_time", count: 2 });
  assert.equal(f.weakestRound, "online_test");
  assert.equal(f.daysSinceLast, 2);
});

t("bad rows are skipped, empty input is safe", () => {
  const f = summarizeDrives([{ company: "nope", meta: {}, created_at: "x" }, row("tcs", "hr", "waiting", [])], NOW);
  assert.equal(f.drives, 1);
  const none = summarizeDrives([], NOW);
  assert.equal(none.drives, 0);
  assert.equal(none.weakestRound, null);
});

t("only the 20 most recent rows are used", () => {
  const rows = Array.from({ length: 50 }, (_, i) => row("tcs", "coding", "not_cleared", ["coding_stuck"], i));
  assert.equal(summarizeDrives(rows, NOW).drives, 20);
});

t("rules answer exists and is valid for every situation", () => {
  const cases = [
    summarizeDrives([], NOW),
    summarizeDrives([row("tcs", "hr", "cleared", [])], NOW),
    summarizeDrives([row("tcs", "hr", "not_cleared", [])], NOW),
    summarizeDrives([row("tcs", "hr", "not_cleared", ["nerves", "communication", "tech_issue"], 40)], NOW),
  ];
  for (const f of cases) {
    const c = rulesRecovery(f);
    assert.ok(validateCoach(c), `rules answer must pass the same checks as model output: ${c.headline}`);
  }
});

t("rules answer talks about the student's own logs, never a recruiter's reason", () => {
  const f = summarizeDrives([row("tcs", "online_test", "not_cleared", ["ran_out_of_time"])], NOW);
  const c = rulesRecovery(f);
  const text = JSON.stringify(c).toLowerCase();
  assert.ok(text.includes("your own logs"));
  assert.ok(!/recruiter|rejected you because/.test(text));
});

t("every blocker has a label and a step short enough to display", () => {
  for (const id of BLOCKER_IDS) {
    assert.ok(BLOCKERS[id].label.length > 3);
    assert.ok(BLOCKERS[id].step.length <= 150, `${id} step is ${BLOCKERS[id].step.length} chars`);
  }
});

t("model prompt holds labels and counts only, and stays small", () => {
  const f = summarizeDrives([row("tcs", "online_test", "not_cleared", ["ran_out_of_time"])], NOW);
  const text = recoveryMessages(f).map((m) => m.content).join("");
  assert.ok(text.includes("Ran out of time"));
  assert.ok(text.includes("Quantitative aptitude"), "the skill to practise must reach the model");
  assert.ok(text.length < 1800, `prompt is ${text.length} chars`);
});

t("validateCoach now refuses promises and recruiter-reason claims", () => {
  const base = { headline: "Go", why: "ok", tip: "t", tasks: [{ text: "a" }] };
  assert.equal(validateCoach({ ...base, why: "The recruiter rejected you because of nerves" }), null);
  assert.equal(validateCoach({ ...base, tip: "We guarantee you will improve" }), null);
  assert.equal(validateCoach({ ...base, why: "You will crack the interview" }), null);
  assert.ok(validateCoach({ ...base, why: "You marked nerves in two drives" }));
});

t("cache key is coarse: same pattern shares, different pattern does not", () => {
  const a = summarizeDrives([row("tcs", "online_test", "not_cleared", ["ran_out_of_time"]), row("wipro", "online_test", "not_cleared", ["ran_out_of_time"])], NOW);
  const b = summarizeDrives([row("infosys", "online_test", "not_cleared", ["ran_out_of_time"]), row("cognizant", "online_test", "not_cleared", ["ran_out_of_time"], 9)], NOW);
  const c = summarizeDrives([row("tcs", "hr", "not_cleared", ["nerves"])], NOW);
  assert.equal(recoveryKey(a), recoveryKey(b));
  assert.notEqual(recoveryKey(a), recoveryKey(c));
});

t("form choices on the website match what the server accepts", () => {
  assert.deepEqual(UI_ROUNDS, ROUNDS);
  assert.deepEqual(UI_OUTCOMES, OUTCOMES);
  assert.deepEqual(Object.keys(UI_BLOCKERS), BLOCKER_IDS);
  for (const id of BLOCKER_IDS) assert.equal(UI_BLOCKERS[id as keyof typeof UI_BLOCKERS], BLOCKERS[id].label, id);
  assert.deepEqual(Object.keys(COMPANY_NAMES).sort(), COMPANIES.map((c) => c.id).sort());
});

console.log(process.exitCode ? `\nSome tests failed (${passed} passed)` : `\nAll ${passed} recovery tests passed`);
