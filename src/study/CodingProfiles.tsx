import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { ExternalLink } from "lucide-react";
import { API_ENDPOINTS } from "@/arena/lib/api";

type Platform = "leetcode" | "github" | "geeksforgeeks" | "codeforces";
type Handles = Partial<Record<Platform, string>>;
type Result = {
  loading?: boolean;
  error?: string;
  data?: { url: string; metrics: { label: string; value: string | number }[] };
};

const SITES: {
  id: Platform;
  label: string;
  short: string;
  hint: string;
  host: string;
  /** What sits before the username in a profile link. */
  folder?: string;
  ok: RegExp;
}[] = [
  {
    id: "leetcode",
    label: "LeetCode",
    short: "LC",
    hint: "Problems solved and rank",
    host: "leetcode.com",
    folder: "u",
    ok: /^[a-zA-Z0-9_.-]{1,40}$/,
  },
  {
    id: "github",
    label: "GitHub",
    short: "GH",
    hint: "Public repositories and followers",
    host: "github.com",
    ok: /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/,
  },
  {
    id: "geeksforgeeks",
    label: "GeeksforGeeks",
    short: "GG",
    hint: "Coding score and problems solved",
    host: "geeksforgeeks.org",
    folder: "profile",
    ok: /^[a-zA-Z0-9_.-]{1,40}$/,
  },
  {
    id: "codeforces",
    label: "Codeforces",
    short: "CF",
    hint: "Contest rating and rank",
    host: "codeforces.com",
    folder: "profile",
    ok: /^[a-zA-Z0-9_.-]{1,32}$/,
  },
];
type Site = (typeof SITES)[number];

/** A username, from what they typed or pasted. Throws with what to fix. */
function readHandle(site: Site, input: string): string {
  const text = input.trim();
  if (!text) return "";
  let handle = text.replace(/^@/, "");
  if (/^(https?:\/\/|www\.)/i.test(text) || text.toLowerCase().startsWith(site.host)) {
    let url: URL;
    try {
      url = new URL(/^https?:/i.test(text) ? text : `https://${text}`);
    } catch {
      throw new Error("That link does not look right. Your username is enough.");
    }
    if (url.hostname.replace(/^www\./, "") !== site.host)
      throw new Error(`That is not a ${site.label} link.`);
    const parts = url.pathname.split("/").filter(Boolean);
    handle = decodeURIComponent((parts[0] === site.folder ? parts[1] : parts[0]) ?? "");
  }
  if (!site.ok.test(handle)) throw new Error("Enter a username or a profile link.");
  return handle;
}
const linkTo = (site: Site, handle: string) =>
  `https://${site.host}/${site.folder ? `${site.folder}/` : ""}${encodeURIComponent(handle)}`;

/** Public usernames on other coding sites, kept on the account, with the numbers those sites show. */
export function CodingProfiles() {
  const { user } = useUser();
  const { getToken } = useAuth();
  const saved =
    (user?.unsafeMetadata as { codingProfiles?: Handles } | undefined)?.codingProfiles ?? {};
  const [results, setResults] = useState<Partial<Record<Platform, Result>>>({});
  const [editing, setEditing] = useState<Platform | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const key = SITES.map((s) => saved[s.id] ?? "").join("|");

  const load = useCallback(
    async (id: Platform, handle: string) => {
      const put = (r: Result) => setResults((prev) => ({ ...prev, [id]: r }));
      put({ loading: true });
      try {
        const token = await getToken();
        if (!token) throw new Error("Sign in again to see your numbers.");
        const query = new URLSearchParams({ platform: id, handle });
        const res = await fetch(`${API_ENDPOINTS.CANDIDATE}/external-profile?${query}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok || !Array.isArray(body.metrics))
          throw new Error(body.message ?? "Numbers are not available right now.");
        put({ data: body });
      } catch (e) {
        // A browser's own network message ("Failed to fetch") means nothing to a student.
        put({
          error:
            e instanceof Error && !(e instanceof TypeError)
              ? e.message
              : "Numbers are not available right now.",
        });
      }
    },
    [getToken],
  );
  useEffect(() => {
    const handles = key.split("|");
    SITES.forEach((s, i) => handles[i] && void load(s.id, handles[i]));
  }, [key, load]);

  const save = async (e: FormEvent, site: Site) => {
    e.preventDefault();
    if (!user) return;
    setError("");
    let handle: string;
    try {
      handle = readHandle(site, text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check the username.");
      return;
    }
    setSaving(true);
    try {
      await user.update({
        unsafeMetadata: {
          ...(user.unsafeMetadata ?? {}),
          codingProfiles: { ...saved, [site.id]: handle },
        },
      });
      setResults((prev) => ({ ...prev, [site.id]: undefined }));
      setEditing(null);
    } catch {
      setError("Could not save it. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="cd-h">
      <div className="pf-title">
        <h2 id="cd-h">Your coding profiles</h2>
        <p className="st-small">Public usernames only. We never ask for a password.</p>
      </div>
      <ul className="cd">
        {SITES.map((site) => {
          const handle = saved[site.id];
          const r = results[site.id];
          return (
            <li key={site.id} className="st-card">
              <div className="cd-top">
                <span className={`cd-tile ${site.id}`} aria-hidden="true">
                  {site.short}
                </span>
                <div>
                  <h3>{site.label}</h3>
                  {handle ? (
                    <a
                      className="st-link st-small"
                      href={linkTo(site, handle)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {handle} <ExternalLink aria-hidden="true" />
                      <span className="sr"> (opens in a new tab)</span>
                    </a>
                  ) : (
                    <p className="st-small">{site.hint}</p>
                  )}
                </div>
                {editing !== site.id && (
                  <button
                    type="button"
                    className="st-btn"
                    aria-label={`${handle ? "Edit" : "Add"} ${site.label}`}
                    onClick={() => {
                      setEditing(site.id);
                      setText(handle ?? "");
                      setError("");
                    }}
                  >
                    {handle ? "Edit" : "Add"}
                  </button>
                )}
              </div>
              {editing === site.id ? (
                <form className="cd-form" onSubmit={(e) => void save(e, site)} noValidate>
                  <label htmlFor={`cd-${site.id}`}>Username or profile link</label>
                  <input
                    id={`cd-${site.id}`}
                    className="st-input"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    autoFocus
                    aria-invalid={!!error}
                    aria-describedby={error ? `cd-${site.id}-e` : undefined}
                  />
                  {error && (
                    <p id={`cd-${site.id}-e`} className="st-err" role="alert">
                      {error}
                    </p>
                  )}
                  <div className="st-actions">
                    <button type="submit" className="st-btn main" disabled={saving}>
                      {saving ? "Saving" : handle && !text.trim() ? "Remove" : "Save"}
                    </button>
                    <button type="button" className="st-btn" onClick={() => setEditing(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                handle && (
                  <div aria-live="polite">
                    {r?.data ? (
                      <dl className="cd-nums">
                        {r.data.metrics.map((m) => (
                          <div key={m.label}>
                            <dt>{m.label}</dt>
                            <dd>{m.value}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="st-small">{r?.error ?? "Getting your numbers"}</p>
                    )}
                  </div>
                )
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
