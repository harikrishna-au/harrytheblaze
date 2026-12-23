// Consent for third-party trackers. The Meta Pixel and Google Analytics do not load until the visitor accepts.
// Our own first-party analytics (lib/analytics.ts) is separate: it stores no name or email and
// already stays off for Do Not Track.

import { loadGoogleTag, stopGoogleTag } from "@/lib/google-tag";
import { META_PIXEL_IDS } from "@/lib/meta-pixel";

const KEY = "htb_consent_v2";
/** The first notice named only Meta. A "no" to it still stands; a "yes" never covered Google, so we ask again. */
const META_ONLY_KEY = "htb_consent_v1";
export type Choice = "granted" | "denied";
export const OPEN_EVENT = "htb-consent-open";
export const CHANGE_EVENT = "htb-consent-change";

export function getConsent(): Choice | null {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "granted" || v === "denied") return v;
    return localStorage.getItem(META_ONLY_KEY) === "denied" ? "denied" : null;
  } catch {
    return null;
  }
}

export function setConsent(choice: Choice) {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    /* private mode: applies to this visit only */
  }
  if (choice === "granted") {
    loadAdTrackers();
    loadGoogleTag();
  } else {
    revokeAdTrackers();
    stopGoogleTag();
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export const openConsentSettings = () => window.dispatchEvent(new Event(OPEN_EVENT));

/** Loads the Meta Pixel once. Safe to call repeatedly. */
export function loadAdTrackers() {
  const w = window as any;
  if (w.__htbPixelLoaded) {
    w.fbq?.("consent", "grant");
    return;
  }
  w.__htbPixelLoaded = true;
  if (!w.fbq) {
    const n: any = function (...args: unknown[]) {
      n.callMethod ? n.callMethod.apply(n, args) : n.queue.push(args);
    };
    w.fbq = n;
    if (!w._fbq) w._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
  }
  META_PIXEL_IDS.forEach((id) => w.fbq("init", id));
  w.fbq("track", "PageView");
}

/** Stops sending events. The script may stay in memory until the next page load. */
export function revokeAdTrackers() {
  (window as any).fbq?.("consent", "revoke");
}

function acceptedMetaOnly() {
  try {
    return localStorage.getItem(META_ONLY_KEY) === "granted";
  } catch {
    return false;
  }
}

/** Call once at startup: only a saved "granted" choice loads anything. */
export function initConsentedTrackers() {
  const choice = getConsent();
  if (choice === "granted") {
    loadAdTrackers();
    loadGoogleTag();
  } else if (choice === null && acceptedMetaOnly()) {
    loadAdTrackers();
  }
}
