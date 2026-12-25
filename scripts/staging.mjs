// Builds and deploys the staging site: the Cloudflare Worker "youreselected-staging".
//   node scripts/staging.mjs build | dev | deploy | tools (only installs wrangler)
// Settings come from .env.staging (see .env.staging.example) or the environment (GitHub Actions).
// It stops if any setting belongs to production, so a test can never reach real students or payments.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PRODUCTION_SUPABASE = "ixgusnrurhurhpezhzem";
const DIST = "dist-staging";
const TOOLS = path.resolve("cloudflare/staging-tools");
const REQUIRED = [
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "VITE_CLERK_PUBLISHABLE_KEY",
];

/** The project a legacy Supabase key (a JWT) belongs to, or null for the newer sb_publishable_ keys. */
function keyClaims(key) {
  try {
    return JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
  } catch {
    return null;
  }
}

/** Every reason these settings must not be used for staging. Empty means safe. */
export function problems(env) {
  const found = REQUIRED.filter((name) => !env[name]).map((name) => `${name} is not set.`);
  const url = env.VITE_SUPABASE_URL ?? "";
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "";
  const claims = keyClaims(key);
  if (url.includes(PRODUCTION_SUPABASE) || claims?.ref === PRODUCTION_SUPABASE)
    found.push("Supabase points at the production project.");
  if (key.startsWith("sb_secret_") || claims?.role === "service_role")
    found.push("VITE_SUPABASE_PUBLISHABLE_KEY is a secret key. Every visitor could read it.");
  if (env.VITE_CLERK_PUBLISHABLE_KEY && !env.VITE_CLERK_PUBLISHABLE_KEY.startsWith("pk_test_"))
    found.push("VITE_CLERK_PUBLISHABLE_KEY must be a Clerk development key (pk_test_...).");
  if (env.VITE_RAZORPAY_KEY_ID && !env.VITE_RAZORPAY_KEY_ID.startsWith("rzp_test_"))
    found.push("VITE_RAZORPAY_KEY_ID must be a Razorpay test key (rzp_test_...).");
  return found;
}

/** Only wrangler gets the Cloudflare login. Build and install steps run third-party code, so they do not. */
function run(command, args, env = {}, { cloudflare = false } = {}) {
  const base = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => cloudflare || !/^(CLOUDFLARE|CF)_/.test(name)),
  );
  const { status } = spawnSync(command, args, { stdio: "inherit", env: { ...base, ...env } });
  if (status !== 0) process.exit(status ?? 1);
}

/** Exact versions from the committed lockfile, with install scripts off. Kept apart from the site's packages. */
function installTools() {
  const read = (file) => {
    try {
      return fs.readFileSync(path.join(TOOLS, file), "utf8");
    } catch {
      return null;
    }
  };
  const lock = read("package-lock.json");
  if (read("node_modules/.installed-lock") === lock) return;
  run("npm", ["ci", "--prefix", TOOLS, "--ignore-scripts", "--no-audit", "--no-fund"]);
  fs.writeFileSync(path.join(TOOLS, "node_modules/.installed-lock"), lock);
}

async function main(command) {
  if (command === "tools") return installTools();
  if (!["build", "dev", "deploy"].includes(command)) {
    console.error("Usage: node scripts/staging.mjs build | dev | deploy");
    process.exit(1);
  }
  // The same lookup `vite build --mode staging` does, so what is checked is what gets built.
  const { loadEnv } = await import("vite");
  const env = loadEnv("staging", process.cwd(), "VITE_");
  const found = problems(env);
  if (found.length) {
    console.error(`Staging stopped:\n${found.map((p) => `  - ${p}`).join("\n")}\nSee docs/staging.md.`);
    process.exit(1);
  }

  run("npx", ["vite", "build", "--mode", "staging", "--outDir", DIST, "--emptyOutDir"]);
  run("node", ["scripts/prerender-routes.mjs"], { ...env, DIST_DIR: DIST });
  fs.rmSync(path.join(DIST, "sitemap.xml"), { force: true }); // it lists the real site's pages
  if (command === "build") return;

  installTools();
  // The Worker reads these two at run time for job link previews.
  const vars = ["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"].flatMap((name) => [
    "--var",
    `${name}:${env[name]}`,
  ]);
  // NODE_PATH lets wrangler find workers-og, which wrangler.jsonc uses in place of @vercel/og.
  run(
    path.join(TOOLS, "node_modules/.bin/wrangler"),
    [command, "--env", "staging", ...vars],
    { NODE_PATH: path.join(TOOLS, "node_modules") },
    { cloudflare: true },
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv[2]);
}
