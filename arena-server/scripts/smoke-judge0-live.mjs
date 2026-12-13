// Run with disposable Clerk accounts. This creates one real EIC-01 submission.
import assert from "node:assert/strict";

const origin = process.env.TEST_ARENA_URL?.replace(/\/$/, "");
const token = process.env.TEST_CLERK_TOKEN;
const secondToken = process.env.TEST_CLERK_TOKEN_SECOND_DEVICE;
const friendToken = process.env.TEST_FRIEND_TOKEN;
if (!origin || !token || !secondToken || !friendToken) {
  console.error(
    "Set TEST_ARENA_URL, TEST_CLERK_TOKEN, TEST_CLERK_TOKEN_SECOND_DEVICE and TEST_FRIEND_TOKEN.",
  );
  process.exit(2);
}
const hostname = new URL(origin).hostname;
const staging =
  hostname.includes("staging") || hostname === "localhost" || hostname === "127.0.0.1";
if (!staging && process.env.TEST_ALLOW_PRODUCTION !== "yes") {
  console.error("Production requires TEST_ALLOW_PRODUCTION=yes and three disposable sessions.");
  process.exit(2);
}

const marker = `campus-smoke-${Date.now()}`;
const code = `// ${marker}\nfunction solve01(prices, amount) {
  const seen = new Map();
  for (let i = 0; i < prices.length; i++) {
    const match = seen.get(amount - prices[i]);
    if (match !== undefined) return [match, i];
    seen.set(prices[i], i);
  }
}`;
const solutions = {
  javascript: code,
  python:
    "def solve01(prices, amount):\n    for i in range(len(prices)):\n        for j in range(i + 1, len(prices)):\n            if prices[i] + prices[j] == amount: return [i, j]\n    return []",
  java: "class Solution { public int[] solve01(int[] prices, int amount) { for (int i=0; i<prices.length; i++) for (int j=i+1; j<prices.length; j++) if (prices[i]+prices[j]==amount) return new int[]{i,j}; return new int[]{}; } }",
  cpp: "class Solution { public: vector<int> solve01(vector<int> prices, int amount) { for (int i=0; i<prices.size(); i++) for (int j=i+1; j<prices.size(); j++) if (prices[i]+prices[j]==amount) return {i,j}; return {}; } };",
};

async function get(path, sessionToken) {
  const response = await fetch(`${origin}/api${path}`, {
    headers: { Authorization: `Bearer ${sessionToken}` },
    signal: AbortSignal.timeout(45_000),
  });
  const payload = await response.json();
  assert.equal(response.status, 200, `${path}: ${JSON.stringify(payload)}`);
  return payload;
}

const [creator, secondDevice, friend] = await Promise.all([
  get("/auth/validate-session", token),
  get("/auth/validate-session", secondToken),
  get("/auth/validate-session", friendToken),
]);
const creatorId = creator.data.user.userId;
assert(creatorId?.startsWith("user_"));
assert.equal(secondDevice.data.user.userId, creatorId, "Second token must be the same account");
assert.notEqual(friend.data.user.userId, creatorId, "Friend token must be a different account");
if (!staging) {
  assert.equal(
    process.env.TEST_DISPOSABLE_ACCOUNT_ID,
    creatorId,
    "Confirm the disposable production account ID before writing a submission",
  );
}

const catalog = await get("/practice", token);
assert.equal(catalog.questions.length, 50);
const question = await get("/practice/EIC-01", token);
assert.equal(question.question.id, "EIC-01");

async function execute(language, visibleOnly) {
  const response = await fetch(`${origin}/api/practice/EIC-01/execute`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ code: solutions[language], language, visibleOnly }),
    signal: AbortSignal.timeout(75_000),
  });
  const payload = await response.json();
  assert.equal(
    response.status,
    200,
    `Judge0 ${language} ${visibleOnly ? "run" : "submit"} failed: ${JSON.stringify(payload)}`,
  );
  assert.equal(payload.results.compilationError, null);
  assert.equal(payload.results.passed, payload.results.totalTests);
  return payload;
}

for (const language of Object.keys(solutions)) {
  const run = await execute(language, true);
  assert(run.results.totalTests > 0);
}
const submit = await execute("javascript", false);
assert.equal(submit.results.totalTests, 50);
assert.equal(submit.progress?.solved, true);
const [freshQuestion, freshCatalog, history, friendHistory] = await Promise.all([
  get("/practice/EIC-01", secondToken),
  get("/practice", secondToken),
  get("/practice/EIC-01/submissions", secondToken),
  get("/practice/EIC-01/submissions", friendToken),
]);
assert.equal(freshQuestion.progress?.solved, true);
assert(freshCatalog.progress.some((row) => row.question_id === "EIC-01" && row.solved));
assert(history.submissions.some((row) => row.source_code?.includes(marker)));
assert(!friendHistory.submissions.some((row) => row.source_code?.includes(marker)));
console.log(
  "Judge0 smoke passed: 50 cases, saved history, fresh-session progress, account isolation.",
);
