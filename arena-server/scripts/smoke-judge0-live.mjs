// Run only against a disposable staging service and Clerk account with a real Judge0 key.
import assert from "node:assert/strict";

const origin = process.env.TEST_ARENA_URL?.replace(/\/$/, "");
const token = process.env.TEST_CLERK_TOKEN;
if (!origin || !token) {
  console.error("Set TEST_ARENA_URL and TEST_CLERK_TOKEN for staging.");
  process.exit(2);
}
const hostname = new URL(origin).hostname;
if (!hostname.includes("staging") && hostname !== "localhost" && hostname !== "127.0.0.1") {
  console.error("Judge0 smoke tests must use a disposable staging service and account.");
  process.exit(2);
}

const code = `function solve01(prices, amount) {
  const seen = new Map();
  for (let i = 0; i < prices.length; i++) {
    const match = seen.get(amount - prices[i]);
    if (match !== undefined) return [match, i];
    seen.set(prices[i], i);
  }
}`;

async function execute(visibleOnly) {
  const response = await fetch(`${origin}/api/practice/EIC-01/execute`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ code, language: "javascript", visibleOnly }),
  });
  const payload = await response.json();
  assert.equal(
    response.status,
    200,
    `Judge0 ${visibleOnly ? "run" : "submit"} failed: ${JSON.stringify(payload)}`,
  );
  assert.equal(payload.results.compilationError, null);
  assert.equal(payload.results.passed, payload.results.totalTests);
  return payload;
}

const run = await execute(true);
assert(run.results.totalTests > 0);
const submit = await execute(false);
assert.equal(submit.results.totalTests, 50);
assert.equal(submit.progress?.solved, true);
console.log("Judge0 staging smoke passed: visible run and all 50 hidden/visible tests.");
