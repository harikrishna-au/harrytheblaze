import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

async function loadTypeScript(path) {
  const result = await build({
    entryPoints: [path],
    bundle: true,
    platform: "node",
    format: "esm",
    write: false,
    logLevel: "silent",
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`
  );
}

test("sign-in return accepts a tagged same-site question and rejects external URLs", async () => {
  const { safeReturnPath, authReturnPath } = await loadTypeScript("src/lib/authReturn.ts");
  globalThis.localStorage = { getItem: () => null };
  const question = "/everyday-india-coding/EIC-01?utm_source=campus&utm_campaign=demo";
  assert.equal(safeReturnPath(question), question);
  assert.equal(authReturnPath(`?return_to=${encodeURIComponent(question)}`), question);
  for (const unsafe of [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/login",
    "/oauth/google/callback",
    "/\ninvalid",
  ]) {
    assert.equal(safeReturnPath(unsafe), null);
  }
  assert.equal(authReturnPath("?return_to=https%3A%2F%2Fevil.example"), "/today");
  // Referral and "buy" links still open the payment popup on the dashboard.
  globalThis.localStorage = {
    getItem: (key) => (key === "auto_open_payment" ? "true" : null),
  };
  assert.equal(authReturnPath(""), "/dashboard");
});

test("coding report counts ordered user progress and attributes campus solves", async () => {
  const { computeStats } = await loadTypeScript("supabase/functions/_shared/analytics-stats.ts");
  const at = (minute, event, user, anon, campaign = "college-demo") => ({
    created_at: `2026-12-13T10:${String(minute).padStart(2, "0")}:00Z`,
    event,
    anon_id: anon,
    session_id: anon,
    user_id: user,
    path: "/everyday-india-coding/EIC-01",
    referrer: null,
    utm_source: campaign ? "campus" : null,
    utm_campaign: campaign,
    device: "mobile",
    is_pwa: false,
    props: null,
  });
  const rows = [
    at(0, "signup", "one", "browser-one"),
    at(1, "coding_problem_loaded", "one", "browser-one"),
    at(2, "coding_run", "one", "browser-one"),
    at(3, "coding_submit", "one", "browser-one"),
    at(4, "question_done", "one", "browser-one"),
    at(5, "question_done", "one", "browser-one"),
    at(1, "coding_problem_loaded", "two", "browser-two"),
    at(2, "coding_submit", "two", "browser-two"),
    at(3, "question_done", "three", "browser-three", null),
  ];
  const stats = computeStats(rows, 7, new Date("2026-12-13T12:00:00Z"));
  assert.deepEqual(
    stats.codingFunnel.map(({ users }) => users),
    [2, 2, 2, 1],
  );
  assert.deepEqual(stats.campaigns, [
    { campaign: "campus / college-demo", visitors: 2, signups: 1, solvers: 1 },
  ]);
});
