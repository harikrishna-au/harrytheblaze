// Daily activity on other coding sites, for the profile's "Last 20 weeks" calendar.
// Only public data: no login, no API key.
//   GitHub        public contribution calendar (github.com/users/<handle>/contributions)
//   LeetCode      submission calendar (GraphQL userCalendar)
//   Codeforces    every submission (user.status), counted by day
//   GeeksforGeeks solved problems with their solve time (one entry per problem)
import { AppError } from "../utils/errors.js";
import { codeforcesJson, getJson, type Platform } from "./externalProfileStats.js";

export type Activity = {
  platform: Platform;
  handle: string;
  /** YYYY-MM-DD → number of contributions / submissions that day. */
  days: Record<string, number>;
  from: string;
  fetchedAt: string;
};

export const ACTIVITY_DAYS = 150; // 20 weeks plus the current partial week, with room to spare
const cache = new Map<string, { value: Raw; expires: number }>();
const pending = new Map<string, Promise<Raw>>();
const CACHE_MS = 15 * 60 * 1000;

/** A time zone the client asked for, if it is a real one; otherwise India. */
export function validTimeZone(value: unknown): string {
  if (typeof value !== "string" || value.length > 64) return "Asia/Kolkata";
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: value });
    return value;
  } catch {
    return "Asia/Kolkata";
  }
}

const dayIn = (tz: string) => {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
  return (ms: number) => f.format(new Date(ms));
};

function add(days: Record<string, number>, day: string, n: number, from: string) {
  if (day >= from && n > 0) days[day] = (days[day] ?? 0) + n;
}

async function github(handle: string, from: string) {
  const days: Record<string, number> = {};
  let html: string;
  try {
    const res = await fetch(`https://github.com/users/${encodeURIComponent(handle)}/contributions`, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "YoureSelected-Profile/1.0", Accept: "text/html" },
    });
    if (res.status === 404) throw new AppError("Profile not found. Check the handle.", 404);
    if (!res.ok) throw new AppError("Platform is unavailable. Try refreshing later.", 503);
    html = await res.text();
  } catch (e) {
    if (e instanceof AppError) throw e;
    throw new AppError("Platform is unavailable. Try refreshing later.", 503);
  }
  // Counts sit in <tool-tip for="contribution-day-component-x-y">N contributions on …</tool-tip>.
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*(\d+|No) contributions?/g))
    counts.set(m[1], m[2] === "No" ? 0 : Number(m[2]));
  for (const m of html.matchAll(/<td\b[^>]*>/g)) {
    const tag = m[0];
    const date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(tag)?.[1];
    const level = Number(/data-level="(\d)"/.exec(tag)?.[1] ?? 0);
    const id = /\bid="([^"]+)"/.exec(tag)?.[1];
    if (!date || !level) continue;
    add(days, date, (id && counts.get(id)) || 1, from);
  }
  return days;
}

async function leetcode(handle: string, from: string) {
  const data = await getJson("https://leetcode.com/graphql/", {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: "https://leetcode.com/" },
    body: JSON.stringify({
      query: "query c($username: String!) { matchedUser(username: $username) { userCalendar { submissionCalendar } } }",
      variables: { username: handle },
    }),
  });
  const user = data?.data?.matchedUser;
  if (!user) throw new AppError("Profile not found. Check the handle.", 404);
  let calendar: Record<string, number> = {};
  try {
    calendar = JSON.parse(user.userCalendar?.submissionCalendar ?? "{}");
  } catch {
    calendar = {};
  }
  // Keys are UTC midnights (Unix seconds), so the UTC date is the day LeetCode shows.
  const days: Record<string, number> = {};
  for (const [ts, n] of Object.entries(calendar))
    add(days, new Date(Number(ts) * 1000).toISOString().slice(0, 10), Number(n), from);
  return days;
}

/** Codeforces submission times (ms) from the last ACTIVITY_DAYS + 1 days, newest first. */
async function codeforces(handle: string) {
  const since = Date.now() - (ACTIVITY_DAYS + 1) * 86_400_000;
  const times: number[] = [];
  const PAGE = 500;
  for (let start = 1; start <= PAGE * 4; start += PAGE) {
    const data = await codeforcesJson(
      `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=${start}&count=${PAGE}`,
    );
    if (data?.status !== "OK") {
      if (/call limit exceeded/i.test(data?.comment ?? "")) throw new AppError("Codeforces is busy. Try refreshing later.", 503);
      throw new AppError("Profile not found. Check the handle.", 404);
    }
    const subs: { creationTimeSeconds?: number }[] = Array.isArray(data.result) ? data.result : [];
    let older = false;
    for (const s of subs) {
      if (typeof s.creationTimeSeconds !== "number") continue;
      const ms = s.creationTimeSeconds * 1000;
      if (ms < since) older = true;
      else times.push(ms);
    }
    if (older || subs.length < PAGE) break; // newest first: once past the window, stop
  }
  return times;
}

async function geeksforgeeks(handle: string, from: string) {
  let data: any;
  try {
    const res = await fetch("https://practiceapi.geeksforgeeks.org/api/v1/user/problems/submissions/", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Referer: "https://www.geeksforgeeks.org/",
        "User-Agent": "YoureSelected-Profile/1.0",
      },
      body: JSON.stringify({ handle, requestType: "", year: "", month: "" }),
    });
    if (!res.ok) throw new Error(String(res.status));
    data = await res.json();
  } catch {
    throw new AppError("Platform is unavailable. Try refreshing later.", 503);
  }
  if (data?.status !== "success") throw new AppError("Profile not found. Check the handle.", 404);
  // result: { Basic: { id: { user_subtime: "YYYY-MM-DD HH:MM:SS" } }, Easy: {…}, … } in India time.
  const days: Record<string, number> = {};
  for (const level of Object.values(data.result ?? {}) as Record<string, { user_subtime?: string }>[])
    for (const p of Object.values(level ?? {})) {
      const d = typeof p?.user_subtime === "string" ? p.user_subtime.slice(0, 10) : "";
      if (/^\d{4}-\d{2}-\d{2}$/.test(d)) add(days, d, 1, from);
    }
  return days;
}

// What each site gave, before it is cut to a time zone: fixed dates (GitHub, LeetCode, GFG
// already report calendar days) or raw times (Codeforces). Cached per handle only, so asking
// with many time zones never costs more than one fetch per handle (Codeforces is shared and
// rate-limited across all users).
type Raw = { days: Record<string, number> } | { times: number[] };

async function loadRaw(platform: Platform, handle: string): Promise<Raw> {
  const key = `${platform}:${handle.toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const oldest = new Date(Date.now() - (ACTIVITY_DAYS + 1) * 86_400_000).toISOString().slice(0, 10);
  const value: Raw =
    platform === "github"
      ? { days: await github(handle, oldest) }
      : platform === "leetcode"
        ? { days: await leetcode(handle, oldest) }
        : platform === "codeforces"
          ? { times: await codeforces(handle) }
          : { days: await geeksforgeeks(handle, oldest) };
  if (cache.size >= 500) cache.delete(cache.keys().next().value!);
  cache.set(key, { value, expires: Date.now() + CACHE_MS });
  return value;
}

function rawFor(platform: Platform, handle: string): Promise<Raw> {
  const key = `${platform}:${handle.toLowerCase()}`;
  const existing = pending.get(key);
  if (existing) return existing;
  const request = loadRaw(platform, handle).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

export async function fetchExternalActivity(platform: Platform, handle: string, tz: string): Promise<Activity> {
  const raw = await rawFor(platform, handle);
  const day = dayIn(tz);
  const from = day(Date.now() - ACTIVITY_DAYS * 86_400_000);
  const days: Record<string, number> = {};
  if ("times" in raw) for (const t of raw.times) add(days, day(t), 1, from);
  else for (const [d, n] of Object.entries(raw.days)) add(days, d, n, from);
  return { platform, handle, days, from, fetchedAt: new Date().toISOString() };
}
