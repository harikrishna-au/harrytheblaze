// Consent for third-party trackers. The Meta Pixel, Google Analytics and Microsoft Clarity do not load until the visitor accepts.
// Our own first-party analytics (lib/analytics.ts) is separate: it stores no name or email and
// already stays off for Do Not Track.

import { loadClarity, stopClarity } from "@/lib/clarity";
import { loadGoogleTag, stopGoogleTag } from "@/lib/google-tag";
import { META_PIXEL_IDS } from "@/lib/meta-pixel";

const KEY = "htb_consent_v3";
/**
 * Earlier notices named fewer trackers: v1 only Meta, v2 Meta and Google. A "no" to the latest one seen still
 * stands. A "yes" keeps what that notice named, and we ask again about the rest.
 */
const GOOGLE_KEY = "htb_consent_v2";
const META_ONLY_KEY = "htb_consent_v1";
export type Choice = "granted" | "denied";
/** Staging visits must not be counted as real ones, so no third-party tracker ever loads there. */
const TRACKERS_OFF = import.meta.env?.MODE === "staging";
export const OPEN_EVENT = "htb-consent-open";
export const CHANGE_EVENT = "htb-consent-change";

/** The answer to the latest earlier notice, and whether that notice named Google. */
function earlierChoice() {
  try {
    for (const key of [GOOGLE_KEY, META_ONLY_KEY]) {
      const choice = localStorage.getItem(key);
      if (choice) return { choice, google: key === GOOGLE_KEY };
    }
  } catch {
    /* storage blocked: treat as never asked */
  }
  return null;
}

export function getConsent(): Choice | null {
  if (TRACKERS_OFF) return "denied";
  try {
    const v = localStorage.getItem(KEY);
    if (v === "granted" || v === "denied") return v;
    return earlierChoice()?.choice === "denied" ? "denied" : null;
  } catch {
    return null;
  }
}

export function setConsent(choice: Choice) {
  if (TRACKERS_OFF) return;
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    /* private mode: applies to this visit only */
  }
  if (choice === "granted") {
    loadAdTrackers();
    loadGoogleTag();
    loadClarity();
  } else {
    revokeAdTrackers();
    stopGoogleTag();
    stopClarity();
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

/** Call once at startup: only a saved "granted" choice loads anything. */
export function initConsentedTrackers() {
  if (TRACKERS_OFF) return;
  const choice = getConsent();
  if (choice === "granted") {
    loadAdTrackers();
    loadGoogleTag();
    loadClarity();
    return;
  }
  const earlier = earlierChoice();
  if (choice === null && earlier?.choice === "granted") {
    loadAdTrackers();
    if (earlier.google) loadGoogleTag();
  }
}
