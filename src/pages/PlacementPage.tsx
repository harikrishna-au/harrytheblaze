import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  ExternalLink,
  MapPin,
  Share2,
  Check,
  Briefcase,
  IndianRupee,
  Clock,
  Link2,
  Linkedin,
  MessageCircle,
  FileText,
  Radar,
  Gamepad2,
  Sparkles,
} from "lucide-react";
import SEO from "@/components/SEO";
import BuntyStatus from "@/components/BuntyStatus";
import { supabase } from "@/integrations/supabase/client";

type Opportunity = {
  title: string;
  company: string | null;
  type: string;
  location: string | null;
  description: string | null;
  apply_url: string | null;
  package_lpa: number | null;
  skills_required: string[] | null;
  code: string | null;
  created_at?: string | null;
  details?: Record<string, string> | null;
};

type Related = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  package_lpa: number | null;
  code: string | null;
};

const INK = "#15140f";
const PAPER = "#fdfcfa";
const SHEET = "#ffffff";
const ACCENT = "#f4581f";
const MUTED = "#6b625a";

const clean = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");

/** Public, no sign-in. /placement shows a code box; /placement/:code shows that opportunity. */
export default function PlacementPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [job, setJob] = useState<Opportunity | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "found" | "missing" | "error">("idle");
  const [copied, setCopied] = useState(false);
  const [related, setRelated] = useState<Related[]>([]);

  useEffect(() => {
    (supabase as any)
      .from("jobs")
      .select("id,title,company,location,package_lpa,code")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(7)
      .then(({ data }: { data: Related[] | null }) => setRelated(data ?? []));
  }, []);

  useEffect(() => {
    if (!code) {
      setState("idle");
      setJob(null);
      return;
    }
    let cancelled = false;
    setState("loading");
    const isId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code);
    const q = (supabase as any)
      .from("jobs")
      .select(
        "title,company,type,location,description,apply_url,package_lpa,skills_required,code,created_at,details",
      )
      .eq("active", true);
    const run = () => (isId ? q.eq("id", code) : q.ilike("code", clean(code))).maybeSingle();
    (async () => {
      let res = await run();
      // A transient failure (network blip, stale token) must not look like "code not found": retry once.
      if (res.error) {
        await new Promise((r) => setTimeout(r, 600));
        if (cancelled) return;
        res = await run();
      }
      if (cancelled) return;
      if (res.error) console.error("Placement lookup failed", res.error);
      const raw = res.error ? null : (res.data as Opportunity | null);
      // Only allow http(s) apply links so a stored `javascript:` URL can never reach an href.
      const data = raw && {
        ...raw,
        apply_url:
          raw.apply_url && /^https?:\/\//i.test(raw.apply_url.trim()) ? raw.apply_url.trim() : null,
      };
      setJob(data);
      setState(data ? "found" : res.error ? "error" : "missing");
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const c = clean(input);
    if (c) navigate(`/placement/${c}`);
  };

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: job?.title, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const title = job
    ? `${job.title}${job.company ? ` at ${job.company}` : ""}`
    : "Placement opportunity";

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: PAPER, color: INK, fontFamily: "Inter, sans-serif" }}
    >
      <SEO
        title={`${title} | you’re selected`}
        description={
          job?.description?.slice(0, 150) || "Placement opportunity shared by you’re selected"
        }
      />

      <header style={{ background: INK }} className="px-5 py-4">
        <Link to="/" className="font-display text-white font-display tracking-wider text-xl">
          <span style={{ color: ACCENT }}>●</span>&nbsp; you’re selected
        </Link>
      </header>
      <div style={{ background: ACCENT, height: 6 }} />

      <main
        className={`flex-1 mx-auto w-full px-4 py-8 ${state === "found" ? "max-w-5xl pb-28 lg:pb-12" : "max-w-xl"}`}
      >
        {state === "loading" && (
          <BuntyStatus
            state="loading"
            title="Loading opportunity"
            description="Bunty is opening the placement details."
          />
        )}

        {state === "error" && (
          <BuntyStatus
            state="error"
            title="Opportunity did not load"
            description="Check your connection and try the link again."
            action={
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-5 py-3 font-semibold"
              >
                Try again
              </button>
            }
          />
        )}

        {(state === "idle" || state === "missing") && (
          <div>
            <h1 className="font-display  font-display text-4xl leading-tight">
              {state === "missing" ? "Code not found" : "Enter placement code"}
            </h1>
            <p className="mt-3 text-[15px]" style={{ color: MUTED }}>
              {state === "missing"
                ? `We couldn't find "${code}". It may have closed, or the code has a typo.`
                : "Type the code from the message you received to open that opportunity."}
            </p>
            <form onSubmit={go} className="mt-6 flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g. tcs-nov26"
                aria-label="Placement code"
                className="flex-1 px-4 py-3 text-[15px] bg-white outline-none"
                style={{ border: "1px solid var(--color-rule)", borderRadius: 18 }}
              />
              <button
                type="submit"
                className="px-5 font-bold text-sm"
                style={{ background: ACCENT, borderRadius: 999 }}
              >
                Open
              </button>
            </form>
          </div>
        )}

        {state === "found" && job && (
          <JobView
            job={job}
            related={related.filter((r) => (r.code ?? r.id) !== (job.code ?? code)).slice(0, 3)}
            share={share}
            copied={copied}
          />
        )}
      </main>

      {/* Site ad strip */}
      <footer style={{ background: INK }} className="px-5 py-6">
        <div className="mx-auto max-w-xl flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
          <p className="text-white text-[15px] leading-snug">
            <span className="font-display  font-display text-xl block">Interview coming up?</span>
            <span style={{ color: "#bdb4a8" }}>
              Practice the cognitive and communication rounds, then talk to someone who just got
              placed.
            </span>
          </p>
          <Link
            to="/"
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 font-bold text-sm"
            style={{ background: ACCENT, color: INK, borderRadius: 999 }}
          >
            Try you’re selected <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </footer>
    </div>
  );
}

const card = { background: SHEET, borderRadius: 26, boxShadow: "var(--shadow-sheet)" } as const;
const applyBtn = { background: ACCENT, borderRadius: 999 } as const;

function postedAgo(iso?: string | null) {
  if (!iso) return null;
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d <= 0) return "Posted today";
  if (d === 1) return "Posted yesterday";
  if (d < 30) return `Posted ${d} days ago`;
  return `Posted ${Math.floor(d / 30)} mo ago`;
}

const lines = (v?: string | null) =>
  (v ?? "")
    .split(/\n+/)
    .map((t) => t.trim().replace(/^[-•*]\s*/, ""))
    .filter(Boolean);

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-3 text-[15px] leading-relaxed" style={{ color: "#3d3630" }}>
      <span className="mt-2 shrink-0 w-2 h-2" style={{ background: ACCENT }} aria-hidden />
      <span>{children}</span>
    </li>
  );
}

function Block({
  title,
  text,
  bullets,
}: {
  title: string;
  text?: string | null;
  bullets?: string[];
}) {
  const hasBullets = !!bullets?.length;
  if (!hasBullets && !text) return null;
  return (
    <section style={card} className="p-5 sm:p-6">
      <h2 className="font-display  font-display text-2xl">{title}</h2>
      {hasBullets ? (
        <ul className="mt-3 space-y-2.5">
          {bullets!.map((t, i) => (
            <Bullet key={i}>{t}</Bullet>
          ))}
        </ul>
      ) : (
        <p
          className="mt-3 text-[15px] leading-relaxed whitespace-pre-line"
          style={{ color: "#3d3630" }}
        >
          {text}
        </p>
      )}
    </section>
  );
}

/** Break a paragraph into readable bullet points (one per sentence). */
function toPoints(text: string) {
  return text
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z])/)
    .map((t) => t.trim().replace(/^[-•*]\s*/, ""))
    .filter((t) => t.length > 3);
}

function JobView({
  job,
  related,
  share,
  copied,
}: {
  job: Opportunity;
  related: Related[];
  share: () => void;
  copied: boolean;
}) {
  const d = job.details ?? {};
  const points = job.description ? toPoints(job.description).slice(0, 8) : [];
  const faqs = lines(d.faqs)
    .map((l) => l.split("::").map((x) => x.trim()))
    .filter((x) => x[0] && x[1]) as [string, string][];
  // Role/company/location/type/package are already in the hero, so only list the extras.
  const overview = (
    [
      ["Work mode", d.work_mode],
      ["Category", d.category],
      ["Job ID", d.job_id],
      ["Salary", d.salary],
    ] as [string, string | undefined][]
  ).filter(([, v]) => !!v) as [string, string][];
  const ago = postedAgo(job.created_at);
  const url = typeof window !== "undefined" ? window.location.href : "";
  const text = encodeURIComponent(
    `${job.title}${job.company ? ` at ${job.company}` : ""}, apply here: `,
  );
  const facts = [
    { icon: Briefcase, label: "Job type", value: job.type },
    job.package_lpa
      ? { icon: IndianRupee, label: "Package", value: `₹${job.package_lpa} LPA` }
      : null,
    job.location ? { icon: MapPin, label: "Location", value: job.location } : null,
    ago ? { icon: Clock, label: "Status", value: ago } : null,
  ].filter(Boolean) as { icon: any; label: string; value: string }[];

  const ApplyButton = ({ className = "" }: { className?: string }) =>
    job.apply_url ? (
      <a
        href={job.apply_url}
        target="_blank"
        rel="noopener noreferrer"
        className={`flex items-center justify-center gap-2 py-4 font-bold text-[15px] ${className}`}
        style={applyBtn}
      >
        Apply now <ExternalLink size={16} aria-hidden />
      </a>
    ) : null;

  return (
    <>
      {/* Hero */}
      <section style={card} className="p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div
            className="shrink-0 w-16 h-16 flex items-center justify-center text-3xl rounded-2xl"
            style={{ background: INK, color: ACCENT }}
            aria-hidden
          >
            {(job.company || job.title).charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[.16em]" style={{ color: ACCENT }}>
              Now hiring{ago ? ` · ${ago.replace("Posted ", "")}` : ""}
            </p>
            <h1 className="font-display mt-1 font-display text-4xl sm:text-5xl leading-[1.05]">
              {job.title}
            </h1>
            {job.company && <p className="mt-2 text-lg font-bold">{job.company}</p>}
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {facts.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="p-3 bg-white"
              style={{ border: "1px solid var(--color-rule)", borderRadius: 16 }}
            >
              <dt
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[.14em]"
                style={{ color: MUTED }}
              >
                <Icon size={12} aria-hidden /> {label}
              </dt>
              <dd className="mt-1 text-sm font-bold leading-snug">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-4 grid lg:grid-cols-[1fr_320px] gap-4 items-start">
        <div className="space-y-4">
          {/* Overview table */}
          {overview.length > 0 && (
            <section style={card} className="p-5 sm:p-6">
              <h2 className="font-display  font-display text-2xl">Job overview</h2>
              <dl className="mt-3 divide-y" style={{ borderColor: "#e5dfd2" }}>
                {overview.map(([k, v]) => (
                  <div key={k} className="py-2 grid grid-cols-[130px_1fr] gap-3 text-sm">
                    <dt
                      className="font-bold uppercase text-xs tracking-[.12em] pt-0.5"
                      style={{ color: MUTED }}
                    >
                      {k}
                    </dt>
                    <dd className="font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <Block title="About the company" text={d.about_company} />
          <Block
            title="Role summary"
            text={d.role_summary || (points.length ? "" : "")}
            bullets={d.role_summary ? undefined : points}
          />
          <Block title="Key responsibilities" bullets={lines(d.responsibilities)} />
          <Block title="Minimum qualifications" bullets={lines(d.min_qualifications)} />
          <Block title="Preferred qualifications" bullets={lines(d.preferred_qualifications)} />

          {/* Skills */}
          {!!job.skills_required?.length && (
            <section style={card} className="p-5 sm:p-6">
              <h2 className="font-display  font-display text-2xl">Skills they look for</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {job.skills_required.map((sk) => (
                  <span
                    key={sk}
                    className="px-3 py-1.5 text-sm font-semibold bg-white"
                    style={{ border: "1px solid var(--color-rule)", borderRadius: 16 }}
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </section>
          )}

          <Block title="Important dates" text={d.important_dates} />

          {d.how_to_apply && (
            <section style={card} className="p-5 sm:p-6">
              <h2 className="font-display  font-display text-2xl">How to apply</h2>
              <ul className="mt-3 space-y-2.5">
                {lines(d.how_to_apply).map((t, i) => (
                  <Bullet key={i}>{t}</Bullet>
                ))}
              </ul>
              <ApplyButton className="mt-5 w-full sm:w-auto sm:px-10" />
            </section>
          )}

          {faqs.length > 0 && (
            <section style={card} className="p-5 sm:p-6">
              <h2 className="font-display  font-display text-2xl">FAQs</h2>
              <div className="mt-3 divide-y" style={{ borderColor: "#e5dfd2" }}>
                {faqs.map(([q, a], i) => (
                  <details key={i} className="py-3 group">
                    <summary className="cursor-pointer font-bold text-[15px] list-none flex justify-between gap-3">
                      {q}
                      <span
                        style={{ color: ACCENT }}
                        className="group-open:rotate-45 transition-transform"
                      >
                        +
                      </span>
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: "#3d3630" }}>
                      {a}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Prep tools */}
          <section>
            <h2 className="font-display  font-display text-2xl mb-3 flex items-center gap-2">
              <Sparkles size={20} style={{ color: ACCENT }} aria-hidden /> Get ready with you’re
              selected
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {[
                {
                  to: "/dashboard",
                  icon: Gamepad2,
                  h: "Practice rounds",
                  d: "MNC-style aptitude & communication simulations",
                },
                {
                  to: "/forge",
                  icon: FileText,
                  h: "Resume Forge",
                  d: "AI-built, ATS-friendly resume in minutes",
                },
                {
                  to: "/radar",
                  icon: Radar,
                  h: "Job Radar",
                  d: "More openings matched to your skills",
                },
              ].map(({ to, icon: Icon, h, d }) => (
                <Link
                  key={to}
                  to={to}
                  className="p-4 bg-white hover:-translate-y-0.5 transition-transform"
                  style={{ border: "1px solid var(--color-rule)", borderRadius: 18 }}
                >
                  <Icon size={22} style={{ color: ACCENT }} aria-hidden />
                  <p className="mt-2 font-bold text-sm">{h}</p>
                  <p className="mt-1 text-xs leading-snug" style={{ color: MUTED }}>
                    {d}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          <div style={card} className="p-5">
            <p className="font-bold text-sm">Interested?</p>
            <p className="text-xs mt-1" style={{ color: MUTED }}>
              Applications open on the company's official page.
            </p>
            <ApplyButton className="mt-4 w-full" />
            <p
              className="mt-5 text-xs font-bold uppercase tracking-[.14em]"
              style={{ color: MUTED }}
            >
              Share with friends
            </p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              <a
                href={`https://wa.me/?text=${text}${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share on WhatsApp"
                className="py-2.5 flex justify-center bg-white"
                style={{ border: "1px solid var(--color-rule)", borderRadius: 16 }}
              >
                <MessageCircle size={18} />
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share on LinkedIn"
                className="py-2.5 flex justify-center bg-white"
                style={{ border: "1px solid var(--color-rule)", borderRadius: 16 }}
              >
                <Linkedin size={18} />
              </a>
              <button
                onClick={share}
                aria-label="Copy link"
                className="py-2.5 flex justify-center bg-white"
                style={{ border: "1px solid var(--color-rule)", borderRadius: 16 }}
              >
                {copied ? <Check size={18} /> : <Link2 size={18} />}
              </button>
              <button
                onClick={share}
                aria-label="Share"
                className="py-2.5 flex justify-center bg-white"
                style={{ border: "1px solid var(--color-rule)", borderRadius: 16 }}
              >
                <Share2 size={18} />
              </button>
            </div>
          </div>

          {related.length > 0 && (
            <div style={card} className="p-5">
              <p className="font-bold text-sm">More openings</p>
              <ul className="mt-3 divide-y" style={{ borderColor: "#e5dfd2" }}>
                {related.map((r) => (
                  <li key={r.id}>
                    <Link to={`/placement/${r.code || r.id}`} className="block py-3 group">
                      <p className="text-sm font-bold leading-snug group-hover:underline">
                        {r.title}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: MUTED }}>
                        {[r.company, r.location, r.package_lpa ? `₹${r.package_lpa} LPA` : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile sticky apply bar */}
      {job.apply_url && (
        <div
          className="lg:hidden fixed bottom-0 inset-x-0 z-20 p-3"
          style={{ background: SHEET, borderTop: "1px solid var(--color-rule)" }}
        >
          <ApplyButton className="w-full py-3.5" />
        </div>
      )}
    </>
  );
}
