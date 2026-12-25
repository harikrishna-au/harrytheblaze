import assert from "node:assert/strict";
import { test } from "node:test";
import { problems } from "./staging.mjs";

const jwt = (claims) => `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s`;
const safe = {
  VITE_SUPABASE_URL: "https://stagingproject.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: jwt({ ref: "stagingproject", role: "anon" }),
  VITE_CLERK_PUBLISHABLE_KEY: "pk_test_abc",
  VITE_RAZORPAY_KEY_ID: "rzp_test_abc",
};

test("staging accepts test settings, with or without Razorpay", () => {
  assert.deepEqual(problems(safe), []);
  assert.deepEqual(problems({ ...safe, VITE_RAZORPAY_KEY_ID: undefined }), []);
  assert.deepEqual(problems({ ...safe, VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x" }), []);
});

test("staging refuses missing settings", () => assert.equal(problems({}).length, 3));

for (const [name, change] of [
  ["production Supabase address", { VITE_SUPABASE_URL: "https://ixgusnrurhurhpezhzem.supabase.co" }],
  ["production Supabase key", { VITE_SUPABASE_PUBLISHABLE_KEY: jwt({ ref: "ixgusnrurhurhpezhzem" }) }],
  ["service role key", { VITE_SUPABASE_PUBLISHABLE_KEY: jwt({ role: "service_role" }) }],
  ["secret key", { VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_x" }],
  ["live Clerk key", { VITE_CLERK_PUBLISHABLE_KEY: "pk_live_abc" }],
  ["live Razorpay key", { VITE_RAZORPAY_KEY_ID: "rzp_live_abc" }],
])
  test(`staging refuses a ${name}`, () => assert.equal(problems({ ...safe, ...change }).length, 1));
