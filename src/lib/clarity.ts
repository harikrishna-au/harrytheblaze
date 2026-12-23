// Microsoft Clarity: masked session recordings and heatmaps. Loaded from lib/consent.ts only after the visitor accepts.
// Do not paste Clarity's own snippet into index.html: it would run before that choice, and it records every page.
//
// Clarity sends the live page address with everything it uploads, and restarts itself on each in-app page change.
// So we hold its "start" command and run it ourselves: recording stops before the address changes, and starts
// again only on pages that may be recorded.

import { decodedPath, publicReferrer } from "@/lib/google-tag";

export const CLARITY_ID = "zxbkvcgsik";

/** Campaign and ad-click tags. A page with any other parameter is not recorded: it may hold a private value. */
const RECORDABLE_PARAMS =
  /^(utm_[a-z]+|company|topic|gclid|gbraid|wbraid|gad_[a-z]+|fbclid|igsh|igshid)$/;

/** Never recorded: match invites and rooms (the code is in the address), Google sign-in, and the admin console. */
export function mayRecord(href: string) {
  const url = new URL(href);
  const path = decodedPath(url.pathname);
  if (path === null || /\/(join|session)\/+[^/]|^\/+(oauth|admin|coupon-stats)(\/|$)/i.test(path))
    return false;
  return [...url.searchParams.keys()].every((key) => RECORDABLE_PARAMS.test(key));
}

type Clarity = ((...args: unknown[]) => void) & { v?: string; q?: unknown };
type ClarityWindow = Window & { clarity?: Clarity };

let allowed = false;
let loading = false;
let ready = false;
let config: unknown;
/** The address being recorded, or null while nothing is. */
let recording: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

const send = (...args: unknown[]) => (window as ClarityWindow).clarity?.(...args);
const withoutHash = (href: string) => href.split("#")[0];
/** The browser's own method: Clarity replaces the one on `history` and would react to it. */
const replaceAddress = (url: string) =>
  History.prototype.replaceState.call(window.history, window.history.state, "", url);

function start() {
  if (!allowed || !ready || recording || !mayRecord(window.location.href)) return;
  recording = withoutHash(window.location.href);
  send("start", config);
  // The notice asks about usage measurement only.
  send("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
}

function stop() {
  clearTimeout(timer);
  if (!recording) return;
  // Stopping uploads what is left, with the current address. After Back or Forward that is already the next page.
  const now = window.location.href;
  const moved = withoutHash(now) !== recording;
  if (moved) replaceAddress(recording);
  recording = null;
  // `v` is missing while Clarity sleeps on an idle page. Waking it first cancels its own later restart.
  if (!(window as ClarityWindow).clarity?.v) send("start", config);
  send("stop");
  if (moved) replaceAddress(now);
}

/** Stops for a page change. The short wait lets redirects settle and the new page render. */
function pageChange() {
  stop();
  timer = setTimeout(start, 300);
}

function watchPageChanges() {
  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method];
    window.history[method] = function (this: History, state, title, url) {
      const next = new URL(url ?? "", window.location.href).href;
      if (withoutHash(next) !== withoutHash(window.location.href)) pageChange();
      return original.call(this, state, title, url);
    };
  }
  window.addEventListener(
    "popstate",
    () => {
      if (withoutHash(window.location.href) !== recording) pageChange();
    },
    true,
  );
}

/** Loads Clarity once. Safe to call repeatedly. */
export function loadClarity() {
  allowed = true;
  if (loading) return start();
  loading = true;

  // Clarity reads the raw referrer, which can hold a sign-in or invite code from our own previous page.
  const referrer = publicReferrer(document.referrer, window.location.origin);
  if (referrer !== document.referrer)
    Object.defineProperty(document, "referrer", { configurable: true, get: () => referrer });

  // Hides all page text and images even if the masking mode in Clarity's dashboard is changed.
  document.documentElement.setAttribute("data-clarity-mask", "true");

  watchPageChanges();

  // Stands in until Clarity's script arrives. Its queue always reads as empty, so nothing starts without us.
  const held: unknown[][] = [];
  const standIn: Clarity = (...args) => {
    if (args[0] === "start") config = args[1];
    else held.push(args);
  };
  standIn.q = { length: 0, pop() {}, unshift() {} };
  (window as ClarityWindow).clarity = standIn;

  const onScriptLoad = () => {
    if (!(window as ClarityWindow).clarity?.v || !config) return;
    document.removeEventListener("load", onScriptLoad, true);
    ready = true;
    start();
    if (recording) held.forEach((args) => send(...args));
  };
  document.addEventListener("load", onScriptLoad, true);

  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;
  document.head.appendChild(s);
}

/** Stops recording at once and removes Clarity's cookies from this site. */
export function stopClarity() {
  allowed = false;
  if (!loading) return;
  stop();
  const site = window.location.hostname.replace(/^www\./, "");
  for (const name of ["_clck", "_clsk"])
    for (const domain of ["", `; domain=${site}`])
      document.cookie = `${name}=; path=/; max-age=0${domain}`;
}
