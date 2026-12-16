import { AppError, ValidationError } from "../utils/errors.js";

export type Platform = "github" | "leetcode" | "geeksforgeeks" | "codeforces";
export type Metric = { label: string; value: string | number };
export type ProfileStats = {
  platform: Platform;
  handle: string;
  url: string;
  metrics: Metric[];
  fetchedAt: string;
};

const platforms = new Set<Platform>(["github", "leetcode", "geeksforgeeks", "codeforces"]);
const cache = new Map<string, { value: ProfileStats; expires: number }>();
const pending = new Map<string, Promise<ProfileStats>>();
const CACHE_MS = 10 * 60 * 1000;
let codeforcesQueue = Promise.resolve();
let nextCodeforcesRequestAt = 0;

/** Codeforces allows about one call every 2 seconds: every Codeforces request goes through here. */
export async function codeforcesJson(url: string): Promise<any> {
  const previous = codeforcesQueue;
  let release!: () => void;
  codeforcesQueue = new Promise<void>((resolve) => { release = resolve; });
  await previous;
  try {
    const wait = Math.max(0, nextCodeforcesRequestAt - Date.now());
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    nextCodeforcesRequestAt = Date.now() + 2100;
    return await getJson(url);
  } finally {
    release();
  }
}

function number(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export function validateProfileRequest(platformValue: unknown, handleValue: unknown) {
  if (typeof platformValue !== "string" || !platforms.has(platformValue as Platform))
    throw new ValidationError("Unknown coding platform");
  if (typeof handleValue !== "string") throw new ValidationError("Enter a profile handle");
  const platform = platformValue as Platform;
  const handle = handleValue.trim();
  const pattern = platform === "github"
    ? /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/
    : platform === "codeforces"
      ? /^[a-zA-Z0-9_.-]{1,32}$/
      : /^[a-zA-Z0-9_.-]{1,40}$/;
  if (!pattern.test(handle)) throw new ValidationError("Enter a valid profile handle");
  return { platform, handle };
}

export async function getJson(url: string, init?: RequestInit): Promise<any> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json", "User-Agent": "YoureSelected-Profile/1.0", ...init?.headers },
    });
  } catch {
    throw new AppError("Platform is unavailable. Try refreshing later.", 503);
  }
  if (response.status === 404) throw new AppError("Profile not found. Check the handle.", 404);
  if (!response.ok) throw new AppError("Platform is unavailable. Try refreshing later.", 503);
  try {
    return await response.json();
  } catch {
    throw new AppError("Platform returned an unreadable response.", 503);
  }
}

async function loadExternalProfileStats(platform: Platform, handle: string): Promise<ProfileStats> {
  const key = `${platform}:${handle.toLowerCase()}`;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.value;

  let url: string;
  let metrics: Metric[];
  if (platform === "github") {
    const data = await getJson(`https://api.github.com/users/${encodeURIComponent(handle)}`);
    url = `https://github.com/${encodeURIComponent(data.login ?? handle)}`;
    metrics = [
      { label: "Public repos", value: number(data.public_repos) },
      { label: "Followers", value: number(data.followers) },
      { label: "Public gists", value: number(data.public_gists) },
    ];
  } else if (platform === "leetcode") {
    const data = await getJson("https://leetcode.com/graphql/", {
      method: "POST",
      headers: { "Content-Type": "application/json", Referer: "https://leetcode.com/" },
      body: JSON.stringify({
        query: "query profile($username: String!) { matchedUser(username: $username) { username submitStatsGlobal { acSubmissionNum { difficulty count } } profile { ranking } } }",
        variables: { username: handle },
      }),
    });
    const user = data?.data?.matchedUser;
    if (!user) throw new AppError("Profile not found. Check the handle.", 404);
    const counts = Object.fromEntries((user.submitStatsGlobal?.acSubmissionNum ?? []).map((item: any) => [item.difficulty, number(item.count)]));
    url = `https://leetcode.com/u/${encodeURIComponent(user.username ?? handle)}/`;
    metrics = [
      { label: "Solved", value: counts.All ?? 0 },
      { label: "Easy", value: counts.Easy ?? 0 },
      { label: "Medium", value: counts.Medium ?? 0 },
      { label: "Hard", value: counts.Hard ?? 0 },
      ...(user.profile?.ranking ? [{ label: "Rank", value: number(user.profile.ranking) }] : []),
    ];
  } else if (platform === "geeksforgeeks") {
    const data = await getJson(`https://authapi.geeksforgeeks.org/api-get/user-profile-info/?handle=${encodeURIComponent(handle)}&article_count=false&redirect=true`, {
      headers: { Referer: "https://www.geeksforgeeks.org/" },
    });
    const user = data?.data;
    if (!user) throw new AppError("Profile not found. Check the handle.", 404);
    url = `https://www.geeksforgeeks.org/profile/${encodeURIComponent(handle)}`;
    metrics = [
      { label: "Solved", value: number(user.total_problems_solved) },
      { label: "Coding score", value: number(user.score) },
      { label: "POTD streak", value: number(user.pod_solved_current_streak) },
      { label: "Best streak", value: number(user.pod_solved_longest_streak) },
    ];
  } else {
    const data = await codeforcesJson(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`);
    if (data?.status !== "OK" && /call limit exceeded/i.test(data?.comment ?? ""))
      throw new AppError("Codeforces is busy. Try refreshing later.", 503);
    if (data?.status !== "OK" || !data?.result?.[0])
      throw new AppError("Profile not found. Check the handle.", 404);
    const user = data.result[0];
    url = `https://codeforces.com/profile/${encodeURIComponent(user.handle ?? handle)}`;
    metrics = [
      ...(typeof user.rating === "number" ? [{ label: "Rating", value: user.rating }] : []),
      ...(typeof user.maxRating === "number" ? [{ label: "Best rating", value: user.maxRating }] : []),
      ...(user.rank ? [{ label: "Rank", value: String(user.rank) }] : []),
      { label: "Contribution", value: number(user.contribution) },
    ];
  }
  const value = { platform, handle, url, metrics, fetchedAt: new Date().toISOString() };
  if (cache.size >= 500) cache.delete(cache.keys().next().value!);
  cache.set(key, { value, expires: Date.now() + CACHE_MS });
  return value;
}

export function fetchExternalProfileStats(platform: Platform, handle: string): Promise<ProfileStats> {
  const key = `${platform}:${handle.toLowerCase()}`;
  const existing = pending.get(key);
  if (existing) return existing;
  const request = loadExternalProfileStats(platform, handle).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}
