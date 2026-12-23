// Google Tag Manager, which runs Google Analytics. Loaded from lib/consent.ts only after the visitor accepts.
// Do not paste the Google snippet into index.html: it would run before that choice.

export const GTM_ID = "GTM-5JPN955V";
/** The Analytics property inside the container. Google's own off switch is keyed by this ID. */
export const GA_ID = "G-0PFSSGQYTY";

/** The last page Analytics counted. Null until the container has run and counted the page it loaded on. */
let countedPage: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const currentPage = () => window.location.pathname + window.location.search;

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
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (countedPage === null || countedPage === currentPage()) return;
    countedPage = currentPage();
    gtag("event", "page_view", {
      send_to: GA_ID,
      page_location: window.location.href,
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
  gtag("js", new Date());
  // The container's tags wait for this event. Without it the script loads but records nothing.
  layer.push({ "gtm.start": Date.now(), event: "gtm.js" });

  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  s.onload = () => {
    countedPage = currentPage();
  };
  document.head.appendChild(s);
}

/** Stops Analytics at once. The script may stay in memory until the next page load. */
export function stopGoogleTag() {
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true;
}
