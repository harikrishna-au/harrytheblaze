// Run against a disposable staging deployment with two Clerk test accounts.
// TEST_ARENA_URL=https://staging.example TEST_CLERK_TOKEN=... TEST_FRIEND_TOKEN=... node scripts/smoke-core.mjs
import assert from "node:assert/strict";

const origin = process.env.TEST_ARENA_URL?.replace(/\/$/, "");
const creatorToken = process.env.TEST_CLERK_TOKEN;
const friendToken = process.env.TEST_FRIEND_TOKEN;
if (!origin || !creatorToken || !friendToken) {
  console.error("Set TEST_ARENA_URL, TEST_CLERK_TOKEN and TEST_FRIEND_TOKEN for staging.");
  process.exit(2);
}
const hostname = new URL(origin).hostname;
if (!hostname.includes("staging") && hostname !== "localhost" && hostname !== "127.0.0.1") {
  console.error("Core smoke tests must run against a disposable staging service.");
  process.exit(2);
}

async function request(path, token, method = "GET", body) {
  const response = await fetch(`${origin}/api${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, data: await response.json() };
}

const marker = `smoke-${Date.now()}`;
let roomId;
let joined = false;
let oldState;
let loadedState = false;
try {
  assert.equal((await request("/candidate/state")).status, 401);
  assert.equal((await request("/candidate/coding", friendToken)).status, 200);
  const state = await request("/candidate/state", creatorToken);
  assert.equal(state.status, 200);
  oldState = state.data.state;
  loadedState = true;

  assert.equal((await request("/candidate/state", creatorToken, "PUT", {
    plan: { smoke_marker: marker }, activity: { [marker]: 1 },
  })).status, 200);
  const reloaded = await request("/candidate/state", creatorToken);
  assert.equal(reloaded.data.state.plan.smoke_marker, marker);
  const friendState = await request("/candidate/state", friendToken);
  assert.notEqual(friendState.data.state?.plan?.smoke_marker, marker);

  assert.equal((await request(`/candidate/coding/${marker}`, creatorToken, "PUT")).status, 200);
  assert((await request("/candidate/coding", creatorToken)).data.ids.includes(marker));
  assert(!(await request("/candidate/coding", friendToken)).data.ids.includes(marker));

  const availability = await request("/questions/availability", creatorToken);
  assert.equal(availability.status, 200);
  assert(Object.values(availability.data.availability).some((count) => count > 0));
  const difficulty = Object.entries(availability.data.availability).find(([, count]) => count > 0)[0];
  const created = await request("/invite/create", creatorToken, "POST", { mode: "friendly", difficulty });
  assert.equal(created.status, 200);
  roomId = created.data.roomId;
  assert.equal((await request(`/invite/${created.data.code}`, friendToken)).status, 200);
  assert.equal((await request(`/invite/${created.data.code}/join`, friendToken, "POST")).status, 200);
  joined = true;
  assert.equal((await request(`/invite/${created.data.code}`, friendToken)).status, 410);
  console.log("Core staging smoke passed: auth, account isolation, progress, question pool, two-user invite join.");
} finally {
  await request(`/candidate/coding/${marker}`, creatorToken, "DELETE");
  if (loadedState) {
    if (oldState) await request("/candidate/state", creatorToken, "PUT", {
      plan: oldState.plan, activity: oldState.activity,
    });
    else await request("/candidate/state", creatorToken, "DELETE");
  }
  if (roomId) {
    if (joined) await request("/session/end-room", creatorToken, "POST", { roomId });
    else await request(`/invite/room/${roomId}`, creatorToken, "DELETE");
  }
}
