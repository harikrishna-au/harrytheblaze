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
