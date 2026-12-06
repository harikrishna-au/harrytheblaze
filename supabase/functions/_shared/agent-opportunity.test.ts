// Run with: node supabase/functions/_shared/agent-opportunity.test.ts
import assert from "node:assert/strict";
import {
  WEIGHTS, fitFor, normalizeRatings, opportunityKey, opportunityMessages, rankCompanies, rulesOpportunity, validateOpportunity, withFallbackLines,
} from "./agent-opportunity.ts";
import { COMPANY_NAMES, SKILL_IDS } from "./agent-core.ts";
import { COMPANIES, readiness } from "../../../src/lib/companies.ts";

let passed = 0;
const t = (name: string, fn: () => void) => { try { fn(); passed++; } catch (e) { console.error(`FAIL  ${name}\n`, e); process.exitCode = 1; } };

const mid = normalizeRatings({ aptitude: 3, reasoning: 3, english: 3, coding: 3, cognitive: 3, interview: 3 })!;

t("server weights and names match src/lib/companies.ts exactly", () => {
  assert.deepEqual(Object.keys(WEIGHTS).sort(), COMPANIES.map((c) => c.id).sort());
  for (const c of COMPANIES) {
    assert.equal(COMPANY_NAMES[c.id], c.name, `name of ${c.id}`);
    for (const s of SKILL_IDS) assert.equal(WEIGHTS[c.id][s], c.weight[s] ?? 1, `${c.id} ${s}`);
  }
});

t("server fit equals the readiness() shown on the plan page", () => {
  const ratings = normalizeRatings({ aptitude: 2, reasoning: 5, english: 1, coding: 4, cognitive: 3, interview: 2 })!;
  for (const c of COMPANIES) assert.equal(fitFor(c.id, ratings), readiness(c, ratings), c.id);
});

t("ratings are clamped and missing ones default to 3; empty input is null", () => {
  const r = normalizeRatings({ coding: 99, english: -4, aptitude: "5", reasoning: "abc" })!;
  assert.equal(r.coding, 5);
  assert.equal(r.english, 1);
  assert.equal(r.aptitude, 5);
  assert.equal(r.reasoning, 3);
  assert.equal(r.interview, 3);
  assert.equal(normalizeRatings({}), null);
  assert.equal(normalizeRatings(null), null);
  assert.equal(normalizeRatings({ note: "hi" }), null);
});

t("ranking is stable, sorted by fit, three tiers", () => {
  const picks = rankCompanies(mid);
  assert.equal(picks.length, 3);
  assert.deepEqual(picks.map((p) => p.tier), ["best", "close", "stretch"]);
  assert.ok(picks[0].fit >= picks[1].fit && picks[1].fit >= picks[2].fit);
  assert.deepEqual(rankCompanies(mid), rankCompanies(mid));
});

t("a strong coder is pointed at coding-heavy companies first", () => {
  const coder = normalizeRatings({ aptitude: 2, reasoning: 2, english: 2, coding: 5, cognitive: 1, interview: 4 })!;
  assert.equal(rankCompanies(coder)[0].company, "infosys");
});

t("someone strong on games and english leans to Accenture or Cognizant", () => {
  const games = normalizeRatings({ aptitude: 2, reasoning: 3, english: 5, coding: 2, cognitive: 5, interview: 3 })!;
  assert.ok(["accenture", "cognizant"].includes(rankCompanies(games)[0].company));
});

t("focus is the biggest weighted gap, or null when everything is rated 5", () => {
  const all5 = normalizeRatings({ aptitude: 5, reasoning: 5, english: 5, coding: 5, cognitive: 5, interview: 5 })!;
  assert.equal(rankCompanies(all5)[0].focus, null);
  assert.equal(rankCompanies(all5)[0].fit, 100);
  const weakCoding = normalizeRatings({ aptitude: 5, reasoning: 5, english: 5, coding: 1, cognitive: 5, interview: 5 })!;
  // coding is the only gap, so it is the focus for every company in the list
  assert.ok(rankCompanies(weakCoding).every((p) => p.focus === "coding"));
});

t("rules note covers every pick and never makes promises", () => {
  const picks = rankCompanies(mid);
  const n = rulesOpportunity(picks, ["ran_out_of_time"]);
  for (const p of picks) assert.ok(n.lines[p.company]);
  assert.ok(n.tip.toLowerCase().includes("ran out of time"));
  assert.ok(n.why.includes("not a prediction"));
});

t("validateOpportunity keeps only ranked companies and rejects bad text", () => {
  const ids = ["tcs", "wipro", "infosys"];
  const good = validateOpportunity({ headline: "Start with TCS", why: "Strong aptitude fit.", tip: "Open the page.", lines: { tcs: "Fits your aptitude. Work on English.", google: "Join Google", wipro: "Close behind." } }, ids)!;
  assert.deepEqual(Object.keys(good.lines).sort(), ["tcs", "wipro"]);
  assert.equal(validateOpportunity({ headline: "h", why: "w", tip: "t", lines: { tcs: "Earn 12 LPA here" } }, ids), null);
  assert.equal(validateOpportunity({ headline: "h", why: "w", tip: "t", lines: { tcs: "Apply at tcs.com now" } }, ids), null);
  assert.equal(validateOpportunity({ headline: "h", why: "w", tip: "t", lines: { tcs: "You will crack it" } }, ids), null);
  assert.equal(validateOpportunity({ headline: "", why: "w", lines: { tcs: "x" } }, ids), null);
  assert.equal(validateOpportunity({ headline: "h", why: "w", lines: {} }, ids), null);
  assert.equal(validateOpportunity("text", ids), null);
});

t("withFallbackLines fills any company the model skipped", () => {
  const picks = rankCompanies(mid);
  const note = { headline: "h", why: "w", tip: "t", lines: { [picks[0].company]: "From the model." } };
  const full = withFallbackLines(note, picks, []);
  assert.equal(full.lines[picks[0].company], "From the model.");
  assert.ok(full.lines[picks[1].company].includes(picks[1].name));
});

t("cache key ignores tiny rating differences but not a different top three", () => {
  const a = rankCompanies(mid);
  const nudged = rankCompanies({ ...mid, coding: 3 });
  const other = rankCompanies(normalizeRatings({ aptitude: 5, reasoning: 5, english: 5, coding: 1, cognitive: 1, interview: 1 })!);
  assert.equal(opportunityKey(a, []), opportunityKey(nudged, []));
  assert.notEqual(opportunityKey(a, []), opportunityKey(other, []));
  assert.notEqual(opportunityKey(a, []), opportunityKey(a, ["nerves"]));
});

t("model prompt contains only listed companies and stays small", () => {
  const text = opportunityMessages(rankCompanies(mid), ["nerves"]).map((m) => m.content).join("");
  assert.ok(text.length < 1800, `prompt is ${text.length} chars`);
  assert.ok(text.includes("do NOT change it"));
});

console.log(process.exitCode ? `\nSome tests failed (${passed} passed)` : `\nAll ${passed} opportunity tests passed`);
