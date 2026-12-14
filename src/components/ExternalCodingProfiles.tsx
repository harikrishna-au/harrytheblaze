import { useCallback, useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { API_ENDPOINTS } from "@/arena/lib/api";

type Platform = "github" | "leetcode" | "geeksforgeeks" | "codeforces";
type Handles = Record<Platform, string>;
type Stats = { platform: Platform; handle: string; url: string; metrics: { label: string; value: string | number }[]; fetchedAt: string };
type Result = { data?: Stats; error?: string; loading?: boolean };

const platforms: { id: Platform; label: string; hint: string }[] = [
  { id: "leetcode", label: "LeetCode", hint: "Problems solved and rank" },
  { id: "github", label: "GitHub", hint: "Public repositories and followers" },
  { id: "geeksforgeeks", label: "GeeksforGeeks", hint: "Coding score and solved problems" },
  { id: "codeforces", label: "Codeforces", hint: "Contest rating and rank" },
];
const empty: Handles = { github: "", leetcode: "", geeksforgeeks: "", codeforces: "" };

function savedHandles(user: ReturnType<typeof useUser>["user"]): Handles {
  const value = (user?.unsafeMetadata as { codingProfiles?: Partial<Handles> } | undefined)?.codingProfiles;
  return Object.fromEntries(platforms.map(({ id }) => [id, typeof value?.[id] === "string" ? value[id] : ""])) as Handles;
}

function parseHandle(platform: Platform, input: string): string {
  const text = input.trim();
  if (!text) return "";
  let handle = text.replace(/^@/, "");
  if (/^https?:\/\//i.test(text)) {
    const url = new URL(text);
    const host = { github: "github.com", leetcode: "leetcode.com", geeksforgeeks: "geeksforgeeks.org", codeforces: "codeforces.com" }[platform];
    if (url.hostname.replace(/^www\./, "") !== host) throw new Error(`Use a ${platforms.find((p) => p.id === platform)?.label} profile link.`);
    const parts = url.pathname.split("/").filter(Boolean);
    handle = platform === "leetcode" && parts[0] === "u" ? parts[1] :
      (platform === "geeksforgeeks" && parts[0] === "profile") || (platform === "codeforces" && parts[0] === "profile") ? parts[1] : parts[0];
    handle = decodeURIComponent(handle ?? "");
  }
  const pattern = platform === "github"
    ? /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/
    : platform === "codeforces" ? /^[a-zA-Z0-9_.-]{1,32}$/ : /^[a-zA-Z0-9_.-]{1,40}$/;
  if (!pattern.test(handle)) throw new Error("Enter a valid username or profile link.");
  return handle;
}

function profileUrl(platform: Platform, handle: string) {
  const path = encodeURIComponent(handle);
  return {
    github: `https://github.com/${path}`,
    leetcode: `https://leetcode.com/u/${path}/`,
    geeksforgeeks: `https://www.geeksforgeeks.org/profile/${path}`,
    codeforces: `https://codeforces.com/profile/${path}`,
  }[platform];
}

export default function ExternalCodingProfiles() {
  const { user } = useUser();
  const { getToken } = useAuth();
  const [handles, setHandles] = useState<Handles>(empty);
  const [results, setResults] = useState<Partial<Record<Platform, Result>>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async (next: Handles) => {
    const ids = platforms.filter(({ id }) => next[id]).map(({ id }) => id);
    if (!ids.length) { setResults({}); return; }
    setResults(Object.fromEntries(ids.map((id) => [id, { loading: true }])));
    const token = await getToken();
    if (!token) {
      setMessage("Your session expired. Sign in again to refresh stats.");
      setResults(Object.fromEntries(ids.map((id) => [id, { error: "Sign in again to refresh stats." }])));
      return;
    }
    await Promise.all(ids.map(async (id) => {
      try {
        const query = new URLSearchParams({ platform: id, handle: next[id] });
        const response = await fetch(`${API_ENDPOINTS.CANDIDATE}/external-profile?${query}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.message ?? "Stats are unavailable right now.");
        setResults((prev) => ({ ...prev, [id]: { data: body as Stats } }));
      } catch (error) {
        setResults((prev) => ({ ...prev, [id]: { error: error instanceof Error ? error.message : "Stats are unavailable right now." } }));
      }
    }));
  }, [getToken]);

  useEffect(() => {
    if (!user) return;
    const saved = savedHandles(user);
    setHandles(saved);
    void refresh(saved);
    // Refresh when the signed-in account changes, not after Clerk updates its metadata.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function save() {
    if (!user) return;
    let next: Handles;
    try {
      next = Object.fromEntries(platforms.map(({ id }) => [id, parseHandle(id, handles[id])])) as Handles;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Check the profile links.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      await user.update({ unsafeMetadata: { ...(user.unsafeMetadata ?? {}), codingProfiles: next } });
      setHandles(next);
      setMessage("Profiles saved to your account. Public stats refresh every 10 minutes.");
      void refresh(next);
    } catch {
      setMessage("Could not save profiles. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="border border-[var(--line)] bg-[var(--surface)] p-5" aria-labelledby="external-coding-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="external-coding-title" className="text-lg" style={{ fontFamily: "var(--display)" }}>Coding across platforms</h2>
          <p className="mt-1 text-[13px] text-[var(--ink-3)]">Add your public usernames or profile links. No API key or paid account needed.</p>
        </div>
        <button type="button" onClick={() => void refresh(savedHandles(user))} className="inline-flex items-center gap-2 border border-[var(--line-strong)] px-3 py-2 text-[13px] font-semibold hover:bg-[var(--raised)]">
          <RefreshCw className="h-4 w-4" aria-hidden /> Refresh stats
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {platforms.map(({ id, label, hint }) => {
          const result = results[id];
          return (
            <div key={id} className="border border-[var(--line)] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{label}</h3>
                  <p className="text-[12px] text-[var(--ink-3)]">{hint}</p>
                </div>
                {savedHandles(user)[id] && <a href={result?.data?.url ?? profileUrl(id, savedHandles(user)[id])} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[12px] font-semibold underline">Profile <ExternalLink className="h-3 w-3" aria-hidden /></a>}
              </div>
              <label htmlFor={`profile-${id}`} className="mt-3 block text-[12px] font-semibold">Username or profile URL</label>
              <input id={`profile-${id}`} value={handles[id]} onChange={(event) => setHandles((prev) => ({ ...prev, [id]: event.target.value }))} placeholder={`Your ${label} username`} autoComplete="off" className="mt-1 w-full border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] outline-none focus:border-[var(--agni)]" />
              {result?.loading && <p className="mt-3 text-[13px] text-[var(--ink-3)]">Loading public stats…</p>}
              {result?.error && <p className="mt-3 text-[13px] text-[var(--agni)]" role="status">{result.error}</p>}
              {result?.data && <dl className="mt-3 grid grid-cols-2 gap-2">{result.data.metrics.map((metric) => <div key={metric.label} className="bg-[var(--raised)] p-2"><dt className="text-[11px] text-[var(--ink-3)]">{metric.label}</dt><dd className="font-semibold tabular-nums">{metric.value}</dd></div>)}</dl>}
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" disabled={saving} onClick={() => void save()} className="bg-[var(--agni)] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-50">{saving ? "Saving…" : "Save profiles"}</button>
        {message && <p className="text-[13px] text-[var(--ink-3)]" role="status">{message}</p>}
      </div>
      <p className="mt-3 text-[12px] text-[var(--ink-3)]">Stats are public and may be delayed. GitHub counts public work only. Handles are links, not proof of account ownership.</p>
    </section>
  );
}
