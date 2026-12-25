import { useEffect, useRef, useState } from "react";
import { useClerk, useUser } from "@clerk/clerk-react";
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
  Lock,
  X,
  Bell,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import { JobMatch } from "@/study/jobs/JobMatch";
import BuntyStatus from "@/components/BuntyStatus";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { inAppBrowser } from "@/lib/inApp";
import { suggestTarget } from "@/lib/intent";
import { diagnosticPath, matchCompany, rememberTarget } from "@/lib/targetCompany";

type Opportunity = {
  id: string;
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
  type?: string | null;
};

// Shell theme tokens, so the page follows the site theme (and dark mode) like every other screen.
const INK = "var(--ink)";
const SHEET = "var(--surface)";
const ACCENT = "var(--agni)";
const ACCENT_TEXT = "var(--agni-text)";
const MUTED = "var(--ink-3)";
const BODY = "var(--ink-2)";
const RULE = "var(--line)";

const clean = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");

const isJobId = (code: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code);

/** Only allow http(s) apply links so a stored `javascript:` URL can never reach an href. */
const safeJob = (raw: Opportunity): Opportunity => ({
  ...raw,
  apply_url:
    raw.apply_url && /^https?:\/\//i.test(raw.apply_url.trim()) ? raw.apply_url.trim() : null,
});

/** The job the server put in the page (api/placement-meta.ts), when it is the one this address asks for. */
function jobInPage(code: string | undefined): Opportunity | null {
  if (!code || window.location.pathname !== landedOn) return null;
  try {
    const text = document.getElementById("job-data")?.textContent;
    const raw = text ? (JSON.parse(text) as Opportunity) : null;
    if (!raw?.title) return null;
    return isJobId(code) || clean(raw.code ?? "") === clean(code) ? safeJob(raw) : null;
  } catch {
    return null;
  }
}
const landedOn = typeof window !== "undefined" ? window.location.pathname : "";

/** Public, no sign-in. /placement shows a code box; /placement/:code shows that opportunity. */
export default function PlacementPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [job, setJob] = useState<Opportunity | null>(() => jobInPage(code));
  const [state, setState] = useState<"idle" | "loading" | "found" | "missing" | "error">(() =>
    job ? "found" : code ? "loading" : "idle",
  );
  const [copied, setCopied] = useState(false);
  const [related, setRelated] = useState<Related[]>([]);

  useEffect(() => {
    (supabase as any)
      .from("jobs")
      .select("id,title,company,location,package_lpa,code,type")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(13)
      .then(({ data }: { data: Related[] | null }) => setRelated(data ?? []));
  }, []);

  useEffect(() => {
    if (!code) {
      setState("idle");
      setJob(null);
      return;
    }
    const ready = jobInPage(code);
    if (ready) {
      setJob(ready);
      setState("found");
      return;
    }
    let cancelled = false;
    setState("loading");
    const isId = isJobId(code);
    const q = (supabase as any)
      .from("jobs")
      .select(
        "id,title,company,type,location,description,apply_url,package_lpa,skills_required,code,created_at,details",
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
      const data = raw && safeJob(raw);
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
    <AppShell>
      <SEO
        title={`${title} | you’re selected`}
        description={
          job?.description?.slice(0, 150) || "Placement opportunity shared by you’re selected"
        }
      />

      <main
        className={`mx-auto w-full px-3 sm:px-4 py-4 sm:py-8 ${state === "found" ? "max-w-5xl pb-28 lg:pb-12" : "max-w-xl"}`}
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
            <h1 className="font-display text-4xl leading-tight">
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
                className="flex-1 px-4 py-3 text-[15px] outline-none"
                style={{
                  border: "2px solid var(--line-strong)",
                  borderRadius: "var(--r-field)",
                  background: SHEET,
                }}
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
            related={related
              .filter((r) => (r.code ?? r.id) !== (job.code ?? code))
              .sort((a, b) => Number(b.type === job.type) - Number(a.type === job.type))
              .slice(0, 6)}
            share={share}
            copied={copied}
          />
        )}
      </main>
    </AppShell>
  );
}

const card = {
  background: SHEET,
  border: "2px solid var(--line-strong)",
  borderRadius: "var(--r-widget)",
  boxShadow: "var(--shadow-widget)",
} as const;
const applyBtn = { background: ACCENT, color: "var(--on-agni)", borderRadius: 999 } as const;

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
    <li className="flex gap-3 text-[15px] leading-relaxed" style={{ color: BODY }}>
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
      <h2 className="font-display text-2xl">{title}</h2>
      {hasBullets ? (
        <ul className="mt-3 space-y-2.5">
          {bullets!.map((t, i) => (
            <Bullet key={i}>{t}</Bullet>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line" style={{ color: BODY }}>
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

const chip = { border: `1px solid ${RULE}`, borderRadius: 999, background: SHEET } as const;
const SKIP_KEY = "ys_apply_skip_signup";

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
  const { isLoaded, isSignedIn } = useUser();
  const clerk = useClerk();
  const navigate = useNavigate();
  const sheet = useRef<HTMLDialogElement>(null);
  const signedOut = isLoaded && !isSignedIn;
  const prep = matchCompany(job.company);
  const prepId = prep?.id;
  const jobCode = job.code ?? undefined;
  useEffect(() => {
    if (prepId) suggestTarget(prepId);
    track("job_view", { company: prepId ?? "other", job: jobCode });
  }, [prepId, jobCode]);

  const d = job.details ?? {};
  const points = job.description ? toPoints(job.description).slice(0, 8) : [];
  const faqs = lines(d.faqs)
    .map((l) => l.split("::").map((x) => x.trim()))
    .filter((x) => x[0] && x[1]) as [string, string][];
  // "label::value" lines, used by the pay-by-track and eligibility sections.
  const pairs = (v?: string) =>
    lines(v)
      .map((l) => l.split("::").map((x) => x.trim()))
      .filter((x) => x[0]) as [string, string | undefined][];
  const tracks = pairs(d.pay_tracks);
  const eligibility = pairs(d.eligibility);
  const workflow = lines(d.hiring_workflow);
  // Role/company/location/type/package are already in the hero, so only list the extras.
  const overview = (
    [
      ["Work mode", d.work_mode],
      ["Category", d.category],
      ["Job function", d.job_function],
      ["Job ID", d.job_id],
      ["Salary", d.salary],
    ] as [string, string | undefined][]
  ).filter(([, v]) => !!v) as [string, string][];
  const ago = postedAgo(job.created_at);
  const url = typeof window !== "undefined" ? window.location.href : "";
  const path = typeof window !== "undefined" ? window.location.pathname : "/";
  const text = encodeURIComponent(
    `${job.title}${job.company ? ` at ${job.company}` : ""}, apply here: `,
  );
  const facts = [
    { icon: Briefcase, value: job.type },
    job.package_lpa ? { icon: IndianRupee, value: `${job.package_lpa} LPA` } : null,
    job.location ? { icon: MapPin, value: job.location } : null,
    ago ? { icon: Clock, value: ago } : null,
  ].filter((f) => f && f.value) as { icon: LucideIcon; value: string }[];

  /** Visitors who are not signed in get one quick, skippable sign-up offer before leaving to apply. */
  const onApply = (e: React.MouseEvent) => {
    track("job_apply_click", { company: prepId ?? "other", job: jobCode });
    if (!signedOut) return;
    try {
      if (sessionStorage.getItem(SKIP_KEY)) return;
    } catch {
      /* storage blocked: still show the offer */
    }
    e.preventDefault();
    const el = sheet.current;
    if (el && typeof el.showModal === "function") el.showModal();
    else window.open(job.apply_url!, "_blank", "noopener,noreferrer");
  };

  const signUp = () => {
    sheet.current?.close();
    // The full sign-in page explains what to do where Google sign-in is blocked.
    if (inAppBrowser) return navigate(`/login?return_to=${encodeURIComponent(path)}`);
    clerk.openSignUp({ forceRedirectUrl: path, signInForceRedirectUrl: path });
  };

  const skip = () => {
    try {
      sessionStorage.setItem(SKIP_KEY, "1");
    } catch {
      /* ignore */
    }
    sheet.current?.close();
  };

  const ApplyButton = ({
    className = "",
    label = "Apply now",
  }: {
    className?: string;
    label?: string;
  }) =>
    job.apply_url ? (
      <a
        href={job.apply_url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onApply}
        className={`flex items-center justify-center gap-2 font-bold text-[15px] active:scale-[.98] transition-transform ${className}`}
        style={{ ...applyBtn, color: INK }}
      >
        {label} <ExternalLink size={16} aria-hidden />
      </a>
    ) : null;

  const ShareRow = () => (
    <div className="grid grid-cols-3 gap-2">
      <a
        href={`https://wa.me/?text=${text}${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="py-2.5 flex items-center justify-center gap-1.5 text-xs font-bold"
        style={chip}
      >
        <MessageCircle size={16} aria-hidden /> WhatsApp
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="py-2.5 flex items-center justify-center gap-1.5 text-xs font-bold"
        style={chip}
      >
        <Linkedin size={16} aria-hidden /> LinkedIn
      </a>
      <button
        type="button"
        onClick={share}
        className="py-2.5 flex items-center justify-center gap-1.5 text-xs font-bold"
        style={chip}
      >
        {copied ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );

  // Signed-out visitors see a couple of openings, the rest sit behind the 5-second sign-up.
  const openCount = signedOut ? 2 : related.length;

  const MoreJobs = () =>
    related.length > 0 ? (
      <section style={card} className="p-5 sm:p-6">
        <h2 className="font-display text-2xl">More jobs like this</h2>
        <ul className="mt-3 divide-y" style={{ borderColor: RULE }}>
          {related.slice(0, openCount).map((r) => (
            <li key={r.id}>
              <Link
                to={`/placement/${r.code || r.id}`}
                className="flex items-center justify-between gap-3 py-3 group"
              >
                <span className="min-w-0">
                  <span className="block text-[15px] font-bold leading-snug group-hover:underline">
                    {r.title}
                  </span>
                  <span className="block text-xs mt-0.5 truncate" style={{ color: MUTED }}>
                    {[r.company, r.location, r.package_lpa ? `₹${r.package_lpa} LPA` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <ArrowRight size={16} className="shrink-0" style={{ color: ACCENT }} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        {signedOut && related.length > openCount && (
          <div className="relative mt-1">
            <ul aria-hidden className="divide-y select-none pointer-events-none blur-[5px]">
              {related.slice(openCount, openCount + 3).map((r) => (
                <li key={r.id} className="py-3">
                  <p className="text-[15px] font-bold">{r.title}</p>
                  <p className="text-xs" style={{ color: MUTED }}>
                    {r.company}
                  </p>
                </li>
              ))}
            </ul>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <button
                type="button"
                onClick={signUp}
                className="inline-flex items-center gap-2 px-5 py-3 font-bold text-sm shadow-lg active:scale-[.98] transition-transform"
                style={{ ...applyBtn, color: INK }}
              >
                <Lock size={15} aria-hidden /> Unlock {related.length - openCount}+ more jobs
              </button>
              <p className="mt-2 text-xs font-semibold" style={{ color: MUTED }}>
                Free sign-up · takes 5 seconds
              </p>
            </div>
          </div>
        )}
        {!signedOut && (
          <Link
            to="/hiring"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold"
            style={{ color: ACCENT_TEXT }}
          >
            See all jobs <ArrowRight size={14} aria-hidden />
          </Link>
        )}
      </section>
    ) : null;

  return (
    <>
      {/* Hero */}
      <section style={card} className="p-5 sm:p-8">
        <div className="flex items-start gap-3 sm:gap-4">
          <div
            className="shrink-0 w-12 h-12 sm:w-16 sm:h-16 flex items-center justify-center text-2xl sm:text-3xl rounded-2xl font-display"
            style={{ background: "#dcefe9", color: "#1f4d43" }}
            aria-hidden
          >
            {(job.company || job.title).charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p
              className="text-[11px] sm:text-xs font-bold uppercase tracking-[.16em]"
              style={{ color: ACCENT_TEXT }}
            >
              Now hiring
            </p>
            <h1 className="font-display mt-1 text-[1.75rem] sm:text-5xl leading-[1.08] break-words">
              {job.title}
            </h1>
            {job.company && <p className="mt-1.5 text-base sm:text-lg font-bold">{job.company}</p>}
          </div>
        </div>

        <ul className="mt-4 sm:mt-6 flex flex-wrap gap-2">
          {facts.map(({ icon: Icon, value }) => (
            <li
              key={value}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] sm:text-sm font-semibold"
              style={chip}
            >
              <Icon size={14} style={{ color: ACCENT }} aria-hidden /> {value}
            </li>
          ))}
        </ul>

        {/* Inline actions (mobile + tablet; desktop has the sidebar) */}
        <div className="mt-5 flex gap-2">
          <ApplyButton className="flex-1 py-3.5 lg:flex-none lg:px-8" />
          <button
            type="button"
            onClick={share}
            aria-label="Share this job"
            className="shrink-0 w-[52px] flex items-center justify-center"
            style={chip}
          >
            {copied ? <Check size={18} /> : <Share2 size={18} />}
          </button>
        </div>
        {prep && (
          <Link
            to={diagnosticPath(prep.id)}
            onClick={() => {
              rememberTarget(prep.id);
              track("job_prep_click", { company: prep.id, job: jobCode, from: "hero" });
            }}
            className="mt-2 flex w-full items-center justify-center gap-2 px-4 py-3 text-center text-[15px] font-bold lg:inline-flex lg:w-auto lg:px-8"
            style={{ border: "2px solid var(--line-strong)", borderRadius: 999, color: INK }}
          >
            Check if you’re ready: free, 5 min <ArrowRight size={16} aria-hidden />
          </Link>
        )}
      </section>

      {/* Whether they can apply, and by when, comes before anything we offer */}
      {(eligibility.length > 0 || !!d.important_dates) && (
        <div className="mt-3 space-y-3">
          <Block title="Important dates" text={d.important_dates} />

          {eligibility.length > 0 && (
            <section style={card} className="p-5 sm:p-6">
              <h2 className="font-display text-2xl">Eligibility</h2>
              <ul className="mt-3 space-y-2.5">
                {eligibility.map(([label, value], i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
                    <Check
                      size={18}
                      className="mt-0.5 shrink-0"
                      style={{ color: ACCENT_TEXT }}
                      aria-hidden
                    />
                    <span style={{ color: BODY }}>
                      {value ? (
                        <>
                          <strong style={{ color: INK }}>{label}:</strong> {value}
                        </>
                      ) : (
                        label
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <JobMatch
        job={{ ...job, created_at: job.created_at ?? null, details: job.details ?? null }}
      />

      {/* Preparation for this company, beside the application rather than instead of it */}
      {prep && (
        <section style={card} className="mt-3 p-5 sm:p-6" aria-labelledby="prep-h">
          <h2 id="prep-h" className="font-display text-2xl">
            Prepare for {prep.name}
          </h2>
          <p className="mt-1 text-[15px] leading-relaxed" style={{ color: BODY }}>
            Take a free 5-minute check. See your weak topics and get a daily plan.
          </p>
          <p className="mt-4 text-sm font-bold">Commonly reported rounds</p>
          <ol className="mt-2 flex flex-wrap gap-2">
            {prep.rounds.map((r, i) => (
              <li key={r.name} className="px-3 py-1.5 text-[13px] font-semibold" style={chip}>
                {i + 1}. {r.name}
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              to={diagnosticPath(prep.id)}
              onClick={() => {
                rememberTarget(prep.id);
                track("job_prep_click", { company: prep.id, job: jobCode, from: "section" });
              }}
              className="inline-flex w-full items-center justify-center gap-2 px-6 py-3.5 text-[15px] font-bold sm:w-auto"
              style={{ border: "2px solid var(--line-strong)", borderRadius: 999, color: INK }}
            >
              Start free preparation <ArrowRight size={16} aria-hidden />
            </Link>
            <Link
              to={`/companies/${prep.id}`}
              className="text-sm font-bold underline underline-offset-4"
              style={{ color: ACCENT_TEXT }}
            >
              See rounds and tips
            </Link>
          </div>
          <p className="mt-3 text-xs" style={{ color: MUTED }}>
            Independent practice, not affiliated with {prep.name}.
          </p>
        </section>
      )}

      {/* 5-second sign-up nudge for visitors who are not signed in */}
      {signedOut && (
        <button
          type="button"
          onClick={signUp}
          className="mt-3 w-full flex items-center gap-3 p-4 text-left active:scale-[.99] transition-transform"
          style={{ ...card, boxShadow: "none", border: `1.5px dashed ${ACCENT}` }}
        >
          <span
            className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
            style={{ background: "var(--raised)", color: ACCENT_TEXT }}
            aria-hidden
          >
            <Bell size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold">Get more jobs like this</span>
            <span className="block text-xs mt-0.5" style={{ color: MUTED }}>
              Free account, 5 seconds with Google. No spam.
            </span>
          </span>
          <ArrowRight size={18} className="shrink-0" style={{ color: ACCENT }} aria-hidden />
        </button>
      )}

      <div className="mt-3 sm:mt-4 grid lg:grid-cols-[1fr_320px] gap-3 sm:gap-4 items-start">
        <div className="space-y-3 sm:space-y-4 min-w-0">
          {overview.length > 0 && (
            <section style={card} className="p-5 sm:p-6">
              <h2 className="font-display text-2xl">Job overview</h2>
              <dl className="mt-3 divide-y" style={{ borderColor: RULE }}>
                {overview.map(([k, v]) => (
                  <div
                    key={k}
                    className="py-2.5 grid grid-cols-[100px_1fr] sm:grid-cols-[130px_1fr] gap-3 text-sm"
                  >
                    <dt
                      className="font-bold uppercase text-[11px] tracking-[.12em] pt-0.5"
                      style={{ color: MUTED }}
                    >
                      {k}
                    </dt>
                    <dd className="font-semibold break-words">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <Block title="About the company" text={d.about_company} />
          <Block
            title="Role summary"
            text={d.role_summary}
            bullets={d.role_summary ? undefined : points}
          />
          {tracks.length > 0 && (
            <section style={card} className="p-5 sm:p-6">
              <h2 className="font-display text-2xl">Pay by track</h2>
              <ul className="mt-3">
                {tracks.map(([name, pay], i) => (
                  <li
                    key={i}
                    className="py-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"
                    style={{ borderTop: i ? `1px solid ${RULE}` : undefined }}
                  >
                    <span className="font-mono text-sm font-semibold" style={{ color: BODY }}>
                      {name}
                    </span>
                    {pay && <span className="font-bold text-[15px]">{pay}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {workflow.length > 0 && (
            <section style={card} className="p-5 sm:p-6">
              <h2 className="font-display text-2xl">Hiring workflow</h2>
              <ol className="mt-4">
                {workflow.map((step, i) => {
                  const last = i === workflow.length - 1;
                  return (
                    <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                      {!last && (
                        <span
                          aria-hidden
                          className="absolute left-[13px] top-7 bottom-0 w-0.5"
                          style={{ background: RULE }}
                        />
                      )}
                      <span
                        className="relative shrink-0 w-7 h-7 flex items-center justify-center text-xs font-bold"
                        style={{
                          borderRadius: 999,
                          background: last ? ACCENT : SHEET,
                          color: last ? "var(--on-agni)" : INK,
                          border: last ? "none" : "2px solid var(--line-strong)",
                        }}
                      >
                        {i + 1}
                      </span>
                      <span className="pt-0.5 text-[15px] font-semibold">{step}</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          <Block title="Key responsibilities" bullets={lines(d.responsibilities)} />
          <Block title="Minimum qualifications" bullets={lines(d.min_qualifications)} />
          <Block title="Preferred qualifications" bullets={lines(d.preferred_qualifications)} />

          {!!job.skills_required?.length && (
            <section style={card} className="p-5 sm:p-6">
              <h2 className="font-display text-2xl">Skills they look for</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {job.skills_required.map((sk) => (
                  <span
                    key={sk}
                    className="px-3 py-1.5 text-[13px] sm:text-sm font-semibold"
                    style={chip}
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </section>
          )}

          {d.how_to_apply && (
            <section style={card} className="p-5 sm:p-6">
              <h2 className="font-display text-2xl">How to apply</h2>
              <ul className="mt-3 space-y-2.5">
                {lines(d.how_to_apply).map((t, i) => (
                  <Bullet key={i}>{t}</Bullet>
                ))}
              </ul>
              <ApplyButton className="mt-5 w-full sm:w-auto sm:px-10 py-3.5" />
            </section>
          )}

          {faqs.length > 0 && (
            <section style={card} className="p-5 sm:p-6">
              <h2 className="font-display text-2xl">FAQs</h2>
              <div className="mt-3 divide-y" style={{ borderColor: RULE }}>
                {faqs.map(([q, a], i) => (
                  <details key={i} className="py-3 group">
                    <summary className="cursor-pointer font-bold text-[15px] list-none flex justify-between gap-3 py-1">
                      {q}
                      <span
                        style={{ color: ACCENT }}
                        className="text-xl leading-none group-open:rotate-45 transition-transform"
                        aria-hidden
                      >
                        +
                      </span>
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: BODY }}>
                      {a}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Mobile: share + more jobs sit in the flow, before the prep tools */}
          <section style={card} className="p-5 lg:hidden">
            <p className="font-bold text-sm">Know someone who fits? Share it</p>
            <div className="mt-3">
              <ShareRow />
            </div>
          </section>
          <div className="lg:hidden">
            <MoreJobs />
          </div>

          {/* Prep tools */}
          <section>
            <h2 className="font-display text-2xl mb-3 flex items-center gap-2">
              <Sparkles size={20} style={{ color: ACCENT }} aria-hidden /> Get ready with you’re
              selected
            </h2>
            <div className="-mx-3 px-3 sm:mx-0 sm:px-0 flex sm:grid sm:grid-cols-3 gap-3 overflow-x-auto snap-x snap-mandatory pb-1">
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
                  to: "/hiring",
                  icon: Radar,
                  h: "Job match",
                  d: "More openings matched to your skills",
                },
              ].map(({ to, icon: Icon, h, d }) => (
                <Link
                  key={to}
                  to={to}
                  className="snap-start shrink-0 w-[70%] sm:w-auto p-4 hover:-translate-y-0.5 transition-transform"
                  style={{ ...card, boxShadow: "var(--shadow-widget)" }}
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

        {/* Desktop sidebar */}
        <aside className="hidden lg:block space-y-4 lg:sticky lg:top-6">
          <div style={card} className="p-5">
            <p className="font-bold text-sm">Interested?</p>
            <p className="text-xs mt-1" style={{ color: MUTED }}>
              Applications open on the company's official page.
            </p>
            <ApplyButton className="mt-4 w-full py-3.5" />
            <p
              className="mt-5 mb-2 text-xs font-bold uppercase tracking-[.14em]"
              style={{ color: MUTED }}
            >
              Share with friends
            </p>
            <ShareRow />
          </div>
          <MoreJobs />
        </aside>
      </div>

      {/* Mobile sticky apply bar */}
      {job.apply_url && (
        <div
          className="ws-apply-bar lg:hidden fixed inset-x-0 z-20 px-3 py-3 flex items-center gap-3"
          style={{
            background: SHEET,
            borderTop: "2px solid var(--line-strong)",
          }}
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold truncate">{job.title}</p>
            <p className="text-xs truncate" style={{ color: MUTED }}>
              {[job.company, job.package_lpa ? `₹${job.package_lpa} LPA` : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <ApplyButton className="shrink-0 px-6 py-3" label="Apply" />
        </div>
      )}

      {/* Skippable sign-up offer before leaving to apply */}
      {signedOut && job.apply_url && (
        <dialog
          ref={sheet}
          onClick={(e) => e.target === sheet.current && sheet.current?.close()}
          className="p-0 m-0 mt-auto sm:m-auto w-full max-w-full sm:max-w-md backdrop:bg-black/55 bg-transparent"
          aria-labelledby="apply-sheet-title"
        >
          <div
            className="p-6 pt-5 rounded-t-[26px] sm:rounded-[26px]"
            style={{
              background: SHEET,
              color: INK,
              paddingBottom: "max(24px, env(safe-area-inset-bottom))",
            }}
          >
            <div
              className="mx-auto mb-4 h-1.5 w-10 rounded-full sm:hidden"
              style={{ background: RULE }}
            />
            <div className="flex items-start justify-between gap-3">
              <h2 id="apply-sheet-title" className="font-display text-[1.7rem] leading-tight">
                Want more jobs like this?
              </h2>
              <button
                type="button"
                onClick={() => sheet.current?.close()}
                aria-label="Close"
                className="shrink-0 w-9 h-9 flex items-center justify-center rounded-full"
                style={{ background: "var(--raised)" }}
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-2 text-[15px] leading-relaxed" style={{ color: MUTED }}>
              Sign up free in 5 seconds. We'll show you fresh openings that match you, plus practice
              rounds for the interview.
            </p>
            <ul className="mt-4 space-y-2 text-sm font-semibold">
              {[
                "New jobs like this one, every day",
                "Free mock tests for the hiring rounds",
                "Your applications in one place",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check size={16} style={{ color: ACCENT }} aria-hidden /> {t}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={signUp}
              className="mt-6 w-full py-4 font-bold text-[15px] active:scale-[.98] transition-transform"
              style={{ ...applyBtn, color: INK }}
            >
              Sign up free, 5 seconds
            </button>
            <a
              href={job.apply_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={skip}
              className="mt-3 w-full py-3 flex items-center justify-center gap-1.5 text-sm font-bold"
              style={{ color: MUTED }}
            >
              No thanks, take me to the application <ExternalLink size={14} aria-hidden />
            </a>
          </div>
        </dialog>
      )}
    </>
  );
}
