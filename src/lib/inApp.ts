/**
 * Instagram, Facebook and similar apps open links in a browser built into the app. Google refuses to sign
 * people in there ("disallowed_useragent"), so those visitors need email sign-in or a normal browser.
 */
export function isInAppBrowser(ua: string): boolean {
  return (
    /Instagram|FBAN|FBAV|FB_IAB|LinkedInApp|Snapchat|Twitter|musical_ly|BytedanceWebview|MicroMessenger|\bLine\//i.test(
      ua,
    ) || /Android.*;\s*wv\)/i.test(ua)
  );
}

export const inAppBrowser = typeof navigator !== "undefined" && isInAppBrowser(navigator.userAgent);

/** Android can hand a page over to Chrome with an intent link. iPhones have no equivalent, so this is null. */
export function chromeLink(href: string, ua: string): string | null {
  if (!/Android/i.test(ua)) return null;
  const url = new URL(href);
  url.hash = "";
  const address = `${url.host}${url.pathname}${url.search}`;
  return `intent://${address}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url.href)};end`;
}

/** Clerk settings that take the Google button away where it cannot work, leaving email. */
export const inAppAuthElements = inAppBrowser
  ? { socialButtonsRoot: { display: "none" }, dividerRow: { display: "none" } }
  : {};
