// Google Tag Manager, which runs Google Analytics. Loaded from lib/consent.ts only after the visitor accepts.
// Do not paste the Google snippet into index.html: it would run before that choice.

export const GTM_ID = "GTM-5JPN955V";
/** The Analytics property inside the container. Google's own off switch is keyed by this ID. */
export const GA_ID = "G-0PFSSGQYTY";

/** Harmless query parameters. Anything else (sign-in codes, invites, searches, shared data) stays private. */
const SAFE_PARAMS = /^(utm_[a-z]+|company|topic)$/;

/** The path as the router reads it: "/arena/%6Aoin/x" opens "/arena/join/x". Null if it cannot be decoded. */
export function decodedPath(pathname: string) {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return null;
  }
}

/** The page address as Google may see it: no private parameters, no match codes or room IDs, no #fragment. */
export function publicPageUrl(href: string) {
  const url = new URL(href);
  const path = encodeURI(
    (decodedPath(url.pathname) ?? "/unreadable").replace(
      /\/(join|session)\/+[^/]+/gi,
      "/$1/private",
    ),
  );
  const query = new URLSearchParams();
  // The router ignores letter case, so these checks do too.
  if (!/^\/+oauth\//i.test(path)) {
    url.searchParams.forEach((value, key) => {
      if (SAFE_PARAMS.test(key)) query.append(key, value);
    });
  }
  return url.origin + path + (query.size ? `?${query}` : "");
}

/** Where the visitor came from: our own pages are cleaned as above, other sites are named only. */
export function publicReferrer(referrer: string, origin: string) {
  if (!referrer) return "";
  try {
    const from = new URL(referrer);
    return from.origin === origin ? publicPageUrl(referrer) : from.origin + "/";
  } catch {
    return "";
  }
}
const currentReferrer = () => publicReferrer(document.referrer, window.location.origin);

/** The last page Analytics counted. Null until the container is loading. */
let countedPage: string | null = null;
let containerReady = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const currentPage = () => publicPageUrl(window.location.href);

// Google reads commands from the real `arguments` object, not from an array.
const gtag: (...args: unknown[]) => void = function () {
  // eslint-disable-next-line prefer-rest-params
  (window as unknown as { dataLayer: unknown[] }).dataLayer.push(arguments);
};

/**
 * Counts an in-app page change. The container only counts full page loads: its own "browser history"
 * page views do not fire on this site. The short wait lets redirects settle and the new title render.
 */
export function trackGooglePage() {
  if (countedPage === null) return;
  // Automatic events (scrolls, clicks) use this address too.
  gtag("set", { page_location: currentPage(), page_referrer: currentReferrer() });
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!containerReady || countedPage === currentPage()) return;
    countedPage = currentPage();
    gtag("event", "page_view", {
      send_to: GA_ID,
      page_location: countedPage,
      page_referrer: currentReferrer(),
      page_title: document.title,
    });
  }, 300);
}

/** Loads the container once. Safe to call repeatedly. */
export function loadGoogleTag() {
  const w = window as unknown as Record<string, unknown> & { dataLayer?: unknown[] };
  w[`ga-disable-${GA_ID}`] = false;
  if (w.__htbGoogleTagLoaded) return;
  w.__htbGoogleTagLoaded = true;

  const layer = (w.dataLayer ??= []);
  // The notice asks about usage measurement only, so Google's advertising uses stay off.
  gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  countedPage = currentPage();
  gtag("set", { page_location: countedPage, page_referrer: currentReferrer() });
  gtag("js", new Date());
  // The container's tags wait for this event. Without it the script loads but records nothing.
  layer.push({ "gtm.start": Date.now(), event: "gtm.js" });

  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  s.onload = () => {
    containerReady = true;
    trackGooglePage(); // the visitor may have moved on while it loaded
  };
  document.head.appendChild(s);
}

/** Stops Analytics at once. The script may stay in memory until the next page load. */
export function stopGoogleTag() {
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true;
}
