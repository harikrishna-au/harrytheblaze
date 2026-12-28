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

test("premium funnel is sequential and sales come from verified orders", async () => {
  const { computeStats } = await loadTypeScript("supabase/functions/_shared/analytics-stats.ts");
  const at = (minute, event, user) => ({
    created_at: `2026-12-13T10:${String(minute).padStart(2, "0")}:00Z`,
    event,
    anon_id: `${user}-${minute}`,
    session_id: user,
    user_id: user,
    path: "/",
    referrer: null,
    utm_source: null,
    device: "mobile",
    is_pwa: false,
    props: null,
  });
  const rows = [
    at(0, "page_view", "one"),
    at(1, "premium_popup_view", "one"),
    at(2, "payment_click", "one"),
    at(3, "payment_started", "one"),
    at(4, "payment_success", "one"),
    at(0, "signup", "two"),
    at(1, "signup", "two"),
    at(2, "page_view", "two"),
    // Paid without seeing the offer first: must not inflate the later steps.
    at(3, "payment_started", "two"),
  ];
  const now = new Date("2026-12-13T12:00:00Z");
  const orders = [
    { amount: 1, created_at: "2026-12-13T10:00:00Z" },
    { amount: "299", created_at: "2026-12-13T10:04:00Z" },
    { amount: 299, created_at: "2026-11-01T10:00:00Z" },
  ];
  const stats = computeStats(rows, 7, now, orders);
  assert.deepEqual(
    stats.funnel.map(({ users }) => users),
    [2, 1, 1, 1, 1],
  );
  assert.equal(stats.totals.signups, 1);
  assert.equal(stats.totals.premiumSales, 1);
  assert.equal(stats.totals.premiumRevenue, 299);
  assert.equal(stats.totals.salesVerified, true);
  assert.equal(computeStats(rows, 7, now).totals.salesVerified, false);
});

test("other companies are never sent to Infosys material", async () => {
  const { practiceFor, SKILL_IDS } = await loadTypeScript("src/lib/companies.ts");
  for (const skill of SKILL_IDS) assert.doesNotMatch(practiceFor(skill, "capgemini").to, /infosys/);
  assert.equal(practiceFor("coding", "capgemini").to, "/coding-questions?company=capgemini");
});

test("every company gets a set of 10 real problems, half of them open to free students", async () => {
  const { COMPANIES } = await loadTypeScript("src/lib/companies.ts");
  const { companyPool, pickCompanySet } = await loadTypeScript(
    "src/pages/coding-questions/companySets.ts",
  );
  const { FREE_IDS } = await loadTypeScript("src/pages/coding-questions/data.ts");
  for (const { id } of COMPANIES) {
    assert.ok(companyPool(id).length >= 20, `${id} pool`);
    const free = pickCompanySet(id, (p) => FREE_IDS.has(p));
    assert.equal(new Set(free.map(({ p }) => p.id)).size, 10, id);
    assert.equal(free.filter(({ p }) => FREE_IDS.has(p.id)).length, 5, id);
    const full = pickCompanySet(id, () => true);
    assert.equal(full.length, 10, id);
    assert.ok(
      [...free, ...full].every(({ p }) => p.link),
      `${id} links`,
    );
  }
});

test("a reasoning practice link never opens the paid mock for a free student", async () => {
  const { practiceFor, getCompany } = await loadTypeScript("src/lib/companies.ts");
  const { practiceLink } = await loadTypeScript("src/lib/nextAction.ts");
  const infosys = getCompany("infosys");
  assert.equal(practiceFor("reasoning", "infosys").to, "/game/statement-reasoning");
  assert.equal(practiceLink("reasoning", infosys, false).to, "/game/statement-reasoning");
  assert.equal(practiceLink("reasoning", infosys, true).to, "/infosys-se/mock");
});

test("only the two INSIGHTS spellings work on the Season Pass, at exactly 499", async () => {
  const secrets = {
    COUPON_CODES_JSON: '{"NANDHU_INSIGHTS":199,"NANDU_INSIGHTS":149,"HARRY20":79}',
  };
  globalThis.Deno = { env: { get: (name) => secrets[name] } };
  const { passes, quote } = await loadTypeScript("supabase/functions/_shared/plans.ts");
  const { drive, season } = passes();
  for (const code of ["NANDHU_INSIGHTS", "NANDU_INSIGHTS"])
    assert.deepEqual(quote(season, code), { amount: 499, coupon: code });
  for (const code of ["", "HARRY20", "constructor"])
    assert.deepEqual(quote(season, code), { amount: 699, coupon: null });
  assert.equal(quote(drive, "NANDHU_INSIGHTS").amount, 199);
  assert.equal(quote(drive, "NANDU_INSIGHTS").amount, 149);
  assert.equal(quote(drive, "HARRY20").amount, 79);
});

test("the chosen pass and coupon survive sign-in, and login knows what is being bought", async () => {
  const saved = {};
  globalThis.localStorage = { getItem: (k) => saved[k] ?? null };
  const { authReturnPath } = await loadTypeScript("src/lib/authReturn.ts");
  const { checkoutLoginPath, purchaseIntent, readCheckout, withoutCheckout } =
    await loadTypeScript("src/lib/checkout.ts");
  const search = checkoutLoginPath("/companies/infosys?a=1#x", "season", "NANDHU_INSIGHTS").slice(
    6,
  );
  const back = authReturnPath(search);
  assert.equal(back, "/companies/infosys?a=1&checkout=season&coupon=NANDHU_INSIGHTS#x");
  const pass = { plan: "season", coupon: "NANDHU_INSIGHTS" };
  assert.deepEqual(purchaseIntent(search), { product: "pass", ...pass });
  assert.deepEqual(readCheckout(new URL(back, "https://x.y").search), pass);
  assert.equal(withoutCheckout("?a=1&checkout=season&coupon=Z"), "?a=1");
  assert.equal(readCheckout("?checkout=free"), null);
  assert.equal(purchaseIntent(""), null);
  assert.equal(purchaseIntent("?return_to=%2Finfosys-se"), null);
  saved.se_unlock_return = "/infosys-se#guide";
  assert.deepEqual(purchaseIntent(""), { product: "playbook" });
  saved.se_unlock_return = "/coding-questions";
  assert.equal(purchaseIntent(""), null);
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

test("free samples score fairly", async () => {
  const { checkIntroduction, matchWords, GRAMMAR } = await loadTypeScript("src/lib/freeSamples.ts");
  const good =
    "Good morning. I am Asha, a final year B.Tech student in computer science from Vijayawada. I know Java and SQL well, and I enjoy solving problems with them. For my main project I built a library system that sends reminders to students, and I wrote the backend and tested it with forty users. It cut late returns by half. I am looking for a software role where I can learn from a strong team and contribute to real products.";
  assert.ok(checkIntroduction(good).checks.every((c) => c.ok));
  const weak = checkIntroduction(
    "Um, I am basically a hard working person and I like cricket and music a lot",
  );
  assert.equal(weak.checks.filter((c) => c.ok).length, 0);
  assert.equal(weak.fillers, 2);
  assert.deepEqual(matchWords("Send me the report today.", "send me report today"), {
    matched: 4,
    total: 5,
    missed: ["the"],
  });
  assert.equal(matchWords("one two", "").matched, 0);
  for (const g of GRAMMAR) assert.ok(g.options[g.answer]);
});

test("coding editor opens with the function the tests call", async () => {
  const { openingCode, missingFunction } = await loadTypeScript("src/app/practiceCode.ts");
  const { languageTemplates } = await loadTypeScript("src/arena/lib/languageTemplates.ts");
  const { readFileSync } = await import("node:fs");
  const seed = JSON.parse(
    readFileSync("arena-server/src/scripts/everyday-india/seed.json", "utf8"),
  );
  for (const { id, starter_code } of seed) {
    for (const [language, starter] of Object.entries(starter_code)) {
      const stub = languageTemplates[language];
      assert.equal(openingCode(null, starter, language), starter);
      // Browsers that saved the generic stub recover without losing real drafts.
      assert.equal(openingCode(stub, starter, language), starter);
      assert.equal(openingCode(`${starter}\n// mine`, starter, language), `${starter}\n// mine`);
      assert.equal(missingFunction(starter, starter), null);
      assert.equal(missingFunction(stub, starter), `solve${id.slice(-2)}`);
    }
  }
});

test("HackWithInfy pages never sell another company's round", async () => {
  const { payContext } = await loadTypeScript("src/lib/payContext.ts");
  for (const page of ["syllabus", "previous-years", "tips", "resources"])
    assert.equal(
      payContext(`/hackwithinfy/${page}`, "capgemini").title,
      "Unlock the HackWithInfy guides",
    );
});

test("arena requests wait for the sign-in token", async () => {
  const { arenaFetch, setArenaToken, resetArenaToken } = await loadTypeScript(
    "src/arena/lib/arenaFetch.ts",
  );
  const realFetch = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (_url, init) => {
    sent.push(init.headers.get("Authorization"));
  };
  try {
    const early = arenaFetch("/leaderboard");
    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.deepEqual(sent, []);
    setArenaToken("abc");
    await early;
    assert.deepEqual(sent, ["Bearer abc"]);
    // With a token, or while the page is closing, the request leaves immediately.
    arenaFetch("/x");
    assert.equal(sent.length, 2);
    resetArenaToken();
    arenaFetch("/inactive", { keepalive: true });
    assert.deepEqual(sent, ["Bearer abc", "Bearer abc", null]);
    // Signed out: do not hang.
    const signedOut = arenaFetch("/x");
    setArenaToken(null);
    await signedOut;
    assert.equal(sent.length, 4);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("Google Analytics and Clarity load only after consent that names them, and stop on decline", async () => {
  const { initConsentedTrackers, setConsent, getConsent } =
    await loadTypeScript("src/lib/consent.ts");
  const visit = (saved) => {
    const store = new Map(Object.entries(saved));
    const scripts = [];
    globalThis.localStorage = {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    };
    globalThis.window = {
      dispatchEvent: () => true,
      addEventListener: () => {},
      history: { pushState() {}, replaceState() {} },
      location: {
        href: "https://www.youreselected.in/",
        origin: "https://www.youreselected.in",
        hostname: "www.youreselected.in",
        pathname: "/",
      },
    };
    globalThis.document = {
      referrer: "",
      addEventListener: () => {},
      documentElement: { setAttribute() {} },
      createElement: () => ({}),
      head: { appendChild: (script) => scripts.push(script.src) },
    };
    initConsentedTrackers();
    return {
      google: () => scripts.filter((src) => src.includes("GTM-5JPN955V")).length,
      clarity: () => scripts.filter((src) => src.includes("clarity.ms/tag/zxbkvcgsik")).length,
      scripts,
    };
  };

  assert.equal(visit({}).scripts.length, 0);
  assert.equal(visit({ htb_consent_v1: "denied" }).scripts.length, 0);
  assert.equal(getConsent(), "denied");

  // The second notice named Meta and Google, not Clarity. The latest answer wins.
  const second = visit({ htb_consent_v1: "denied", htb_consent_v2: "granted" });
  assert.equal(second.google(), 1);
  assert.equal(second.clarity(), 0);
  assert.equal(getConsent(), null);
  assert.equal(visit({ htb_consent_v1: "granted", htb_consent_v2: "denied" }).scripts.length, 0);

  // A yes to the old Meta-only notice keeps Meta, but Google has to be asked about.
  const returning = visit({ htb_consent_v1: "granted" });
  assert.equal(returning.scripts.length, 1);
  assert.equal(returning.google(), 0);
  assert.equal(getConsent(), null);

  setConsent("granted");
  assert.equal(returning.google(), 1);
  assert.equal(returning.clarity(), 1);
  assert.ok(window.dataLayer.some((entry) => entry.event === "gtm.js" && entry["gtm.start"]));
  setConsent("denied");
  assert.equal(window["ga-disable-G-0PFSSGQYTY"], true);
  setConsent("granted");
  assert.equal(returning.google(), 1);
  assert.equal(window["ga-disable-G-0PFSSGQYTY"], false);
});

test("Google never receives sign-in codes, invite codes or private parameters", async () => {
  const { publicPageUrl, publicReferrer } = await loadTypeScript("src/lib/google-tag.ts");
  const site = "https://www.youreselected.in";
  for (const [from, to] of [
    ["/oauth/google/callback?code=SECRET&state=42&utm_source=x", "/oauth/google/callback"],
    ["/OAuth/google/callback?code=SECRET&utm_source=x", "/OAuth/google/callback"],
    ["/arena/join/SECRET", "/arena/join/private"],
    ["/Arena/JOIN//SECRET", "/Arena/JOIN/private"],
    ["/arena/%6Aoin/SECRET", "/arena/join/private"],
    ["/arena/join/SECRET%E0", "/unreadable"],
    ["/arena/session/SECRET/results", "/arena/session/private/results"],
    ["/login?return_to=%2Farena%2Fjoin%2FSECRET#SECRET", "/login"],
    [
      "/games?company=accenture&d=SECRET&utm_source=campus",
      "/games?company=accenture&utm_source=campus",
    ],
  ]) {
    assert.equal(publicPageUrl(site + from), site + to);
    assert.equal(publicReferrer(site + from, site), site + to);
  }
  assert.equal(
    publicReferrer("https://mail.example/read?id=SECRET", site),
    "https://mail.example/",
  );
  assert.equal(publicReferrer("", site), "");
});

test("Clarity never records invite, match, sign-in or admin pages", async () => {
  const { mayRecord } = await loadTypeScript("src/lib/clarity.ts");
  for (const path of [
    "/arena/join/SECRET",
    "/Arena/JOIN//SECRET",
    "/arena/%6Aoin/SECRET",
    "/arena/join%2FSECRET",
    "/arena/%E0",
    "/%61dmin",
    "/login?return_to=%2Farena%2Fjoin%2FSECRET",
    "/games?company=accenture&d=SECRET",
    "/arena/session/SECRET",
    "/arena/session/SECRET/results",
    "/oauth/google/callback",
    "/admin",
    "/admin/blog",
    "/coupon-stats",
  ])
    assert.equal(mayRecord("https://www.youreselected.in" + path), false, path);
  for (const path of [
    "/",
    "/arena",
    "/games?company=accenture",
    "/login",
    "/connect/42",
    "/blog/admin-jobs",
    "/companies?utm_source=campus&gclid=x",
  ])
    assert.equal(mayRecord("https://www.youreselected.in" + path), true, path);
});

test("each free Accenture game sample can be won and follows its stated rules", async () => {
  const g = await loadTypeScript("src/lib/gameSamples.ts");
  const { evaluateBoard } = await loadTypeScript("src/puzzle/matrix/validation.ts");

  // Matrix Flow: try every turn and flip of the tiles on the down-then-right route.
  const start = g.newSampleBoard();
  assert.equal(evaluateBoard(start).solved, false);
  const route = ["A1", "B1", "C1", "C2", "C3"];
  const search = (tiles, n) => {
    if (n === route.length) return evaluateBoard(tiles).solved;
    const i = tiles.findIndex((t) => t.id === route[n]);
    for (let turns = 0; turns < 4; turns++) {
      for (const flip of [false, true]) {
        let shape = tiles[i].shape.rotateBy(turns);
        if (flip) shape = shape.toggleFlip();
        if (search(tiles.with(i, { ...tiles[i], shape }), n + 1)) return true;
      }
    }
    return false;
  };
  assert.equal(search(start, 0), true);

  // Balloon Math: shown values are right and each round has one correct order.
  for (const round of g.BALLOON_ROUNDS) {
    assert.equal(new Set(round.map((b) => b.value)).size, 3);
    for (const b of round) {
      const [x, op, y] = b.sum.split(" ");
      const [m, n] = [Number(x), Number(y)];
      const value = { "+": m + n, "−": m - n, "×": m * n, "÷": m / n, "%": m % n }[op];
      assert.equal(value, b.value, b.sum);
    }
  }
  const first = g.BALLOON_ROUNDS[0];
  assert.equal(g.isNextBalloon(first, [], 2), true);
  assert.equal(g.isNextBalloon(first, [], 0), false);
  assert.equal(g.isNextBalloon(first, [2], 0), true);

  // Hidden Maze: a wall sends you back without the key; key then door wins; door alone does not.
  const walk = (state, moves) =>
    [...moves].reduce((s, m) => {
      const [r, c] = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] }[m];
      return g.moveInMaze(s, { row: s.at.row + r, col: s.at.col + c });
    }, state);
  const key = walk(g.newMaze(), "DRDLD");
  assert.equal(key.event, "key");
  assert.equal(walk(key, "URRURU").event, "won");
  assert.equal(walk(g.newMaze(), "DRDRURU").event, "locked");
  const hit = walk(key, "RR");
  assert.deepEqual([hit.event, hit.hasKey, hit.resets, hit.at.row], ["wall", false, 1, 0]);
  assert.equal(walk(g.newMaze(), "U").event, "start");
});

test("Accenture game pages are in the static site, on the www address", async () => {
  const { ROUTES, renderPage } = await import("./prerender-routes.mjs");
  const { readFileSync } = await import("node:fs");
  const template = readFileSync("index.html", "utf8");
  const app = readFileSync("src/App.tsx", "utf8");
  const pages = ROUTES.filter((r) => r.path.startsWith("/accenture-cognitive-games"));
  assert.equal(pages.length, 4);
  assert.equal(new Set(ROUTES.map((r) => r.title)).size, ROUTES.length);
  for (const p of pages) {
    const html = renderPage(template, p);
    assert.ok(html.includes(`rel="canonical" href="https://www.youreselected.in${p.path}"`));
    assert.ok(html.includes("<h2>Questions</h2>"));
    assert.ok(app.includes(`"${p.path.split("/").pop()}"`) || app.includes(`"${p.path}"`));
    assert.ok(p.description.length <= 165, p.path);
  }
});

test("in-app browsers are told apart from normal ones, and Android gets a Chrome link", async () => {
  const { isInAppBrowser, chromeLink } = await loadTypeScript("src/lib/inApp.ts");
  const android = "Mozilla/5.0 (Linux; Android 14; SM-A156E";
  const chrome = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15";
  assert.ok(isInAppBrowser(`${android}; wv) ${chrome} Instagram 361.0.0.46.88 Android`));
  assert.ok(isInAppBrowser(`${android}; wv) ${chrome}`));
  assert.ok(isInAppBrowser(`${iphone} Mobile/15E148 Instagram 361.0.0.35.82`));
  assert.ok(!isInAppBrowser(`${android}) ${chrome}`));
  assert.ok(!isInAppBrowser(`${iphone} Version/18.1 Mobile/15E148 Safari/604.1`));
  const page = "https://www.youreselected.in/login?return_to=%2Fplan#/verify";
  assert.equal(
    chromeLink(page, android),
    "intent://www.youreselected.in/login?return_to=%2Fplan#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fwww.youreselected.in%2Flogin%3Freturn_to%3D%252Fplan;end",
  );
  assert.equal(chromeLink(page, iphone), null);
});

/** Runs a real edge function against a database in memory. Only the network and Deno are stand-ins. */
async function edgeFunction(name, tables) {
  const result = await build({
    entryPoints: [`supabase/functions/${name}/index.ts`],
    bundle: true,
    platform: "node",
    format: "esm",
    write: false,
    logLevel: "silent",
    plugins: [
      {
        name: "stand-ins",
        setup(b) {
          b.onResolve({ filter: /^(https:|npm:)|clerk\.ts$/ }, (a) => ({
            path: a.path,
            namespace: "stand-in",
          }));
          b.onLoad({ filter: /.*/, namespace: "stand-in" }, () => ({
            contents: `
              export const serve = (f) => { globalThis.__edge.handler = f; };
              export const createClient = () => globalThis.__edge.db;
              export const verifyClerkToken = async (t) => t;
              export const crypto = globalThis.crypto;
              export default class { orders = { create: async (o) => ({ id: "order_new", ...o }) }; }`,
          }));
        },
      },
    ],
  });
  const from = (table) => {
    const where = [];
    let change = null;
    const run = () => {
      const all = (tables[table] ??= []);
      let hit = all.filter((r) => where.every(([k, v]) => (r[k] ?? null) === v));
      if (change?.insert) all.push(change.insert);
      if (change?.update) hit.forEach((r) => Object.assign(r, change.update));
      if (change?.upsert) {
        const keys = change.key.split(",");
        const old = all.find((r) => keys.every((k) => r[k] === change.upsert[k]));
        if (old) Object.assign(old, change.upsert);
        else all.push(change.upsert);
        hit = [change.upsert];
      }
      return { data: hit, error: null };
    };
    const q = {
      eq: (k, v) => (where.push([k, v]), q),
      is: (k, v) => (where.push([k, v]), q),
      insert: (insert) => ((change = { insert }), q),
      update: (update) => ((change = { update }), q),
      upsert: (upsert, o) => ((change = { upsert, key: o.onConflict }), q),
      maybeSingle: async () => ({ data: run().data[0] ?? null, error: null }),
      then: (done, fail) => Promise.resolve(run()).then(done, fail),
    };
    for (const k of ["select", "order", "limit", "range"]) q[k] = () => q;
    return q;
  };
  const edge = { db: { from }, handler: null };
  globalThis.__edge = edge;
  await import(
    `data:text/javascript;base64,${Buffer.from(`${result.outputFiles[0].text}\n//${name}${Math.random()}`).toString("base64")}`
  );
  return async (body, headers = { Authorization: "Bearer asha" }) => {
    const r = await edge.handler(
      new Request("https://x.y", {
        method: "POST",
        headers,
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    );
    return { status: r.status, ...(await r.json()) };
  };
}
const hmac = async (text) => {
  const { createHmac } = await import("node:crypto");
  return createHmac("sha256", "secret").update(text).digest("hex");
};
const edgeEnv = () => {
  const env = {
    RAZORPAY_KEY_SECRET: "secret",
    CONNECT_ADMIN_SECRET: "admin",
    COUPON_CODES_JSON: '{"HARRY20":79}',
  };
  globalThis.Deno = { env: { get: (k) => env[k] } };
};

test("an Infy Pass costs 199, and its coupons and the others never mix", async () => {
  edgeEnv();
  const tables = {
    pass_coupons: [
      { plan: "infy", code: "INFY149", price: 149, active: true },
      { plan: "infy", code: "INFYOFF", price: 99, active: false },
    ],
  };
  const order = await edgeFunction("create-razorpay-order", tables);
  assert.equal((await order({ plan: "infy", amount: 199 })).amount, 19900);
  assert.equal(tables.payment_transactions[0].plan, "infy");
  assert.equal(
    (await order({ plan: "infy", amount: 149, coupon_code: " infy149 " })).amount,
    14900,
  );
  // The browser never decides the price, and an off or foreign code is refused.
  assert.equal((await order({ plan: "infy", amount: 1 })).status, 400);
  for (const coupon_code of ["INFYOFF", "HARRY20", "NANDHU_INSIGHTS", "NOPE"])
    assert.equal((await order({ plan: "infy", coupon_code })).status, 400, coupon_code);
  for (const plan of ["drive", "season"])
    assert.equal((await order({ plan, coupon_code: "INFY149" })).status, 400, plan);
  assert.equal(tables.payment_transactions.length, 2);

  const check = await edgeFunction("validate-coupon", tables);
  assert.equal((await check({ plan: "infy", coupon_code: "infy149" })).amount, 149);
  for (const [plan, coupon_code] of [
    ["drive", "INFY149"],
    ["season", "INFY149"],
    ["infy", "HARRY20"],
    ["infy", "INFYOFF"],
  ])
    assert.equal((await check({ plan, coupon_code })).valid, false, `${plan} ${coupon_code}`);
});

test("a paid Infy Pass opens Infosys for 60 days and never the whole site", async () => {
  edgeEnv();
  const at = new Date(Date.now() - 60_000).toISOString();
  const end = new Date(Date.parse(at) + 60 * 86_400_000).toISOString();
  const row = (plan) => ({ txnid: "o1", user_id: "asha", plan, created_at: at, status: "created" });
  const paid = async () => ({
    order_id: "o1",
    payment_id: "p1",
    signature: await hmac("o1|p1"),
    coupon_code: "infy149",
  });
  const hook = JSON.stringify({
    event: "payment.captured",
    payload: { payment: { entity: { id: "p1", order_id: "o1", amount: 19900, notes: {} } } },
  });
  const tables = { payment_transactions: [row("infy")], profiles: [], infy_passes: [] };

  const verify = await edgeFunction("verify-razorpay-payment", tables);
  assert.equal((await verify({ ...(await paid()), signature: "bad" })).status, 400);
  assert.equal((await verify(await paid(), { Authorization: "Bearer someone" })).status, 403);
  assert.equal(tables.infy_passes.length, 0);
  assert.deepEqual(await verify(await paid()), {
    status: 200,
    success: true,
    plan: "infy",
    expires_at: end,
  });
  assert.equal(tables.coupon_usages[0].coupon_code, "INFY149");
  assert.equal(tables.coupon_usages[0].plan, "infy");

  // The webhook repeats the same order: same end date, still one row.
  const webhook = await edgeFunction("razorpay-webhook", tables);
  assert.equal((await webhook(hook, { "x-razorpay-signature": await hmac(hook) })).status, 200);
  assert.equal(tables.infy_passes.length, 1);
  assert.equal(tables.infy_passes[0].expires_at, end);
  assert.equal(tables.payment_transactions[0].status, "success");
  assert.equal(tables.profiles.length, 0);

  // The webhook alone is enough when the browser closed early.
  const alone = { payment_transactions: [row("infy")], profiles: [], infy_passes: [] };
  const only = await edgeFunction("razorpay-webhook", alone);
  await only(hook, { "x-razorpay-signature": await hmac(hook) });
  assert.equal(alone.infy_passes[0].expires_at, end);
  assert.equal(alone.profiles.length, 0);

  const content = await edgeFunction("se-premium-content", tables);
  assert.deepEqual(await content({ action: "status" }), {
    status: 200,
    access: true,
    infyUntil: end,
  });
  assert.ok((await content({ action: "mock" })).sections.length);
  tables.infy_passes[0].expires_at = at;
  assert.equal((await content({ action: "status" })).access, false);
  assert.equal((await content({ action: "mock" })).status, 403);

  // The other passes still work as before.
  const drive = { payment_transactions: [row("drive")], profiles: [], infy_passes: [] };
  const verifyDrive = await edgeFunction("verify-razorpay-payment", drive);
  assert.equal((await verifyDrive(await paid())).plan, "drive");
  assert.equal(drive.profiles[0].is_premium, true);
  assert.equal(drive.coupon_usages[0].plan, "drive");
  assert.equal(drive.infy_passes.length, 0);
});

test("each pass has its own coupons, and one code can have a price on each", async () => {
  edgeEnv();
  const row = (plan, code, price, active = true) => ({ plan, code, price, active });
  const tables = {
    pass_coupons: [
      row("drive", "BYPASS_IT", 199),
      row("season", "BYPASS_IT", 599),
      row("season", "ONLY_SEASON", 549),
      row("drive", "HARRY20", 79, false),
      row("season", "NANDU_INSIGHTS", 450),
      row("drive", "TOO_HIGH", 299),
    ],
  };
  const check = await edgeFunction("validate-coupon", tables);
  const price = async (plan, coupon_code) => (await check({ plan, coupon_code })).amount ?? null;
  assert.equal(await price("drive", "bypass_it"), 199);
  assert.equal(await price("season", "BYPASS_IT"), 599);
  assert.equal(await price("infy", "BYPASS_IT"), null);
  assert.equal(await price("drive", "ONLY_SEASON"), null);
  assert.equal(await price("drive", "HARRY20"), null, "admin turned the older code off");
  assert.equal(await price("season", "NANDU_INSIGHTS"), 450, "a saved price replaces the older one");
  assert.equal(await price("season", "NANDHU_INSIGHTS"), 499, "an older code still works");
  assert.equal(await price("drive", "TOO_HIGH"), null);
  assert.equal(await price(undefined, "BYPASS_IT"), 199, "no plan is a Drive Pass");

  const order = await edgeFunction("create-razorpay-order", tables);
  const buy = (plan, amount) => order({ plan, amount, coupon_code: "BYPASS_IT" });
  assert.equal((await buy("drive", 199)).amount, 19900);
  assert.equal((await buy("season", 599)).amount, 59900);
  assert.equal((await buy("season", 199)).status, 400, "never the other pass's price");
  assert.equal((await buy("infy")).status, 400);
});

test("only an admin changes coupons, per pass, and a reset hides old uses", async () => {
  edgeEnv();
  const use = (plan, archived_at = null) => ({
    coupon_code: "BYPASS_IT",
    plan,
    archived_at,
    created_at: "2026-12-28T10:00:00Z",
  });
  const tables = {
    coupon_usages: [use("drive"), use("drive"), use("season"), use(null, "2026-12-28T14:00:00Z")],
  };
  const admin = await edgeFunction("admin-coupons", tables);
  const key = { "x-admin-key": "admin" };
  const save = { action: "coupon_save", plan: "drive", code: "bypass_it", price: 199 };
  const codeOn = (r, plan, code) =>
    r.passes.find((p) => p.id === plan).codes.find((c) => c.code === code);
  assert.equal((await admin(save, {})).status, 401);
  assert.equal(tables.pass_coupons, undefined);
  const saved = await admin(save, key);
  assert.deepEqual(codeOn(saved, "drive", "BYPASS_IT"), {
    code: "BYPASS_IT",
    price: 199,
    active: true,
    used: 2,
  });
  assert.equal(saved.totalRedemptions, 3);
  const both = await admin({ ...save, plan: "season", price: 599 }, key);
  assert.equal(codeOn(both, "season", "BYPASS_IT").used, 1);
  assert.equal(codeOn(both, "drive", "BYPASS_IT").price, 199);
  for (const bad of [{ price: 299 }, { price: 0 }, { price: 9.5 }, { code: "a b" }, { plan: "x" }])
    assert.equal((await admin({ ...save, ...bad }, key)).status, 400, JSON.stringify(bad));
  assert.equal((await admin({ ...save, action: "infy_save" }, key)).status, 400);
  assert.equal(tables.pass_coupons.length, 2);

  // Switching a code on one pass leaves the other alone, and older codes can be switched too.
  const off = (plan, code) =>
    admin({ action: "coupon_active", plan, code, active: false }, key);
  const after = await off("season", "BYPASS_IT");
  assert.equal(codeOn(after, "season", "BYPASS_IT").active, false);
  assert.equal(codeOn(after, "drive", "BYPASS_IT").active, true);
  assert.equal(codeOn(after, "drive", "HARRY20").active, true);
  assert.equal(codeOn(await off("drive", "HARRY20"), "drive", "HARRY20").active, false);
  assert.equal((await off("infy", "HARRY20")).status, 404);
});
