import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import { supabase } from "@/integrations/supabase/client";

type Job = {
  id: string;
  title: string;
  company: string | null;
  type: string;
  location: string | null;
  skills_required: string[] | null;
  apply_url: string | null;
  package_lpa: number | null;
  code: string | null;
  created_at: string | null;
};

// Only http(s) apply links ever reach an href, so a stored `javascript:` URL is harmless.
const safeUrl = (u: string | null) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : null);

const inlineIcon = { display: "inline-flex", alignItems: "center", gap: 5 } as const;

function postedAgo(iso: string | null) {
  if (!iso) return null;
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (d <= 0) return "Posted today";
  if (d === 1) return "Posted yesterday";
  if (d < 30) return `Posted ${d} days ago`;
  return `Posted ${Math.floor(d / 30)} mo ago`;
}

/** Public list of every active opening in the jobs table. Details live on /placement/:code. */
export default function NowHiring() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");

  const load = async () => {
    setState("loading");
    // The jobs table is not in the generated Supabase types yet (same cast as RadarPage).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("jobs")
      .select(
        "id,title,company,type,location,skills_required,apply_url,package_lpa,code,created_at",
      )
      .eq("active", true)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("Now hiring: jobs failed to load", error);
      setState("error");
      return;
    }
    setJobs((data as Job[]) ?? []);
    setState("ready");
  };

  useEffect(() => {
    load();
  }, []);

  const types = useMemo(() => [...new Set(jobs.map((j) => j.type).filter(Boolean))].sort(), [jobs]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((j) => {
      if (type !== "all" && j.type !== type) return false;
      if (!q) return true;
      return [j.title, j.company, j.location, ...(j.skills_required ?? [])]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [jobs, query, type]);

  return (
    <AppShell>
      <SEO
        title="Now Hiring: Active Openings | you’re selected"
        description="Every role on our list that is open right now, in one list. Search by company, role, skill or location, and open the details or apply."
      />
      <div className="ws-page">
        <p className="ws-kicker">Jobs</p>
        <h1 className="ws-h1">
          Now hiring. <em>Every open role, one list.</em>
        </h1>
        <p className="ws-sub">
          Openings that are active right now. Some ask for experience, so check the eligibility
          first. Open a role for the full details, or check which ones fit your skills with Job
          match.
        </p>
        <div className="ws-acts">
          <Link to="/radar" className="ws-btn primary">
            Match roles to my skills <ArrowRight aria-hidden />
          </Link>
          <Link to="/companies" className="ws-btn">
            Prepare for a company
          </Link>
        </div>

        <section className="ws-sec" aria-labelledby="open-title">
          <h2 id="open-title" className="ws-h2">
            {state === "ready"
              ? `${shown.length} open ${shown.length === 1 ? "role" : "roles"}`
              : "Open roles"}
          </h2>

          <div className="ws-filters">
            <input
              className="ws-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by role, company, skill or city"
              aria-label="Search open roles"
            />
            {types.length > 1 && (
              <select
                className="ws-select"
                aria-label="Job type"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="all">All types</option>
                {types.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}
          </div>

          {state === "loading" && <p className="ws-empty">Loading open roles…</p>}

          {state === "error" && (
            <div className="ws-empty">
              <p>Open roles did not load. Check your connection and try again.</p>
              <button type="button" className="ws-btn" onClick={load} style={{ marginTop: 12 }}>
                Try again
              </button>
            </div>
          )}

          {state === "ready" && shown.length === 0 && (
            <p className="ws-empty">
              {jobs.length === 0
                ? "No roles are open right now. Check back soon."
                : "No open roles match that search."}
            </p>
          )}

          {state === "ready" && shown.length > 0 && (
            <ul className="ws-cards three" style={{ marginTop: 16 }}>
              {shown.map((j) => {
                const apply = safeUrl(j.apply_url);
                const meta = [j.type, j.location, j.package_lpa ? `₹${j.package_lpa} LPA` : null]
                  .filter(Boolean)
                  .join(" · ");
                const skills = (j.skills_required ?? []).slice(0, 4);
                return (
                  <li key={j.id} className="ws-card">
                    <h3 style={{ fontSize: 17 }}>
                      <Link to={`/placement/${j.code || j.id}`} className="ws-link">
                        {j.title}
                      </Link>
                    </h3>
                    {j.company && <p>{j.company}</p>}
                    {meta && <p className="ws-faint">{meta}</p>}
                    {skills.length > 0 && <p className="ws-muted">{skills.join(", ")}</p>}
                    {postedAgo(j.created_at) && (
                      <p className="ws-mono ws-faint">{postedAgo(j.created_at)}</p>
                    )}
                    {/* Icons are display:block in the base styles, so each link is an inline-flex row. */}
                    <p
                      className="foot"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 16,
                      }}
                    >
                      <Link
                        to={`/placement/${j.code || j.id}`}
                        className="ws-link"
                        style={inlineIcon}
                      >
                        View details <ArrowRight aria-hidden size={15} />
                      </Link>
                      {apply && (
                        <a
                          href={apply}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ws-link"
                          style={inlineIcon}
                        >
                          Apply <ExternalLink aria-hidden size={14} />
                          <span className="sr">(opens in a new tab)</span>
                        </a>
                      )}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
