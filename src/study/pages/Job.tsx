import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  IndianRupee,
  Link2,
  MapPin,
  MessageCircle,
  Share2,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { daysBetween, todayISO, type Company, type Round } from "@/lib/companies";
import { suggestTarget } from "@/lib/intent";
import { diagnosticPath, matchCompany, rememberTarget } from "@/lib/targetCompany";
import { JobMatch } from "../jobs/JobMatch";
import { closesOn, type Job as JobRow } from "../jobs/match";
import { payText, postedText } from "../jobs/parts";
import { taskFor, useStudy } from "../store";
import { Loading, Page, PageHeader, companyMonogram, niceDate } from "../ui";
import "../job.css";

type Related = Pick<
  JobRow,
  "id" | "title" | "company" | "location" | "package_lpa" | "code" | "type"
>;
const COLUMNS =
  "id,title,company,type,location,description,apply_url,package_lpa,skills_required,code,created_at,details";

const clean = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");
const isJobId = (code: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code);
/** Only http(s) apply links, so a stored `javascript:` address can never be opened. */
const safe = (raw: JobRow): JobRow => ({
  ...raw,
  apply_url:
    raw.apply_url && /^https?:\/\//i.test(raw.apply_url.trim()) ? raw.apply_url.trim() : null,
});

const landedOn = typeof window !== "undefined" ? window.location.pathname : "";
/** The job the server put in the page (api/placement-meta.ts), when it is the one this address asks for. */
function jobInPage(code: string | undefined): JobRow | null {
  if (!code || window.location.pathname !== landedOn) return null;
  try {
    const text = document.getElementById("job-data")?.textContent;
    const raw = text ? (JSON.parse(text) as JobRow) : null;
    // Without its id a role cannot be saved, so an older copy is left alone and looked up again.
    if (!raw?.title || !raw.id) return null;
    return isJobId(code) || clean(raw.code ?? "") === clean(code) ? safe(raw) : null;
  } catch {
    return null;
  }
}

/** /placement shows a code box, /placement/:code that role. Open to everyone: most visitors start here. */
export default function JobPage() {
  const { code } = useParams<{ code: string }>();
  const [job, setJob] = useState<JobRow | null>(() => jobInPage(code));
  const [state, setState] = useState<"idle" | "loading" | "found" | "missing" | "error">(() =>
    job ? "found" : code ? "loading" : "idle",
  );

  useEffect(() => {
    const ready = jobInPage(code);
    setJob(ready);
    if (!code || ready) return setState(ready ? "found" : "idle");
    let live = true;
    setState("loading");
    const run = () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the jobs table is not in the generated types
      const q = (supabase as any).from("jobs").select(COLUMNS).eq("active", true);
      return (isJobId(code) ? q.eq("id", code) : q.ilike("code", clean(code))).maybeSingle();
    };
    (async () => {
      let res = await run();
      // A network blip must not look like "code not found", so it gets a second try.
      if (res.error) {
        await new Promise((r) => setTimeout(r, 600));
        if (!live) return;
        res = await run();
      }
      if (!live) return;
      if (res.error) console.error("Placement lookup failed", res.error);
      const found = !res.error && res.data ? safe(res.data as JobRow) : null;
      setJob(found);
      setState(found ? "found" : res.error ? "error" : "missing");
    })();
    return () => {
      live = false;
    };
  }, [code]);

  if (state === "loading") return <Loading>Opening the role</Loading>;
  if (state === "found" && job) return <Role key={job.id} job={job} />;
  if (state === "error")
    return (
      <Page title="Role did not load" narrow>
        <div className="st-card st-stack">
          <h1>This role did not load</h1>
          <p className="st-sub">Check your connection and try again.</p>
          <div>
            <button type="button" className="st-btn main" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        </div>
      </Page>
    );
  return <CodeBox missing={state === "missing" ? code : undefined} />;
}

function CodeBox({ missing }: { missing?: string }) {
  const navigate = useNavigate();
  const go = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const c = clean(String(new FormData(e.currentTarget).get("code") ?? ""));
    if (c) navigate(`/placement/${c}`);
  };
  return (
    <Page title={missing ? "Role not found" : "Enter placement code"} narrow>
      <PageHeader
        title={missing ? "We could not find that role" : "Enter placement code"}
        sub={
          missing
            ? `“${missing}” may have closed, or the code has a typo.`
            : "Type the code from the message you received to open that role."
        }
      />
      <form className="jp-code" onSubmit={go}>
        <input
          name="code"
          className="st-input"
          placeholder="Like tcs-nov26"
          aria-label="Placement code"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        <button type="submit" className="st-btn">
          Open
        </button>
      </form>
      <Link to="/hiring" className="st-btn main wide">
        See every open role
      </Link>
    </Page>
  );
}

const lines = (v?: string | null) =>
  (v ?? "")
    .split(/\n+/)
    .map((t) => t.trim().replace(/^[-•*]\s*/, ""))
    .filter(Boolean);
/** "Label::value" lines, as the posting tool saves them. */
const pairs = (v?: string | null) =>
  lines(v)
    .map((l) => l.split("::").map((x) => x.trim()))
    .filter((x) => x[0]) as [string, string | undefined][];
const sentences = (text: string) =>
  text
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z])/)
    .map((t) => t.trim().replace(/^[-•*]\s*/, ""))
    .filter((t) => t.length > 3);

/** Where each reported round can be practised right now. Signed out, only pages that open without an account. */
function practiceFor(
  round: Round,
  company: Company,
  signedIn: boolean,
): { to: string; note: string } {
  if (/resume|shortlist/i.test(round.name))
    return { to: "/forge", note: signedIn ? "Build your resume" : "Resume builder, free account" };
  const skill = round.skills[0];
  if (skill === "coding")
    return { to: `/coding-questions?company=${company.id}`, note: "Free questions" };
  if (signedIn) return { to: taskFor(skill, "").to, note: "Practise free" };
  if (skill === "english") return { to: "/try/communication", note: "Free sample" };
  if (skill === "interview") return { to: "/try/interview", note: "Free question" };
  return { to: diagnosticPath(company.id), note: "Free 5-minute check" };
}

const Fold = ({ title, children }: { title: string; children: ReactNode }) => (
  <details className="jp-fold">
    <summary>
      {title} <ChevronRight aria-hidden="true" />
    </summary>
    <div>{children}</div>
  </details>
);
const List = ({ items, tick }: { items: ReactNode[]; tick?: boolean }) => (
  <ul className={tick ? "jp-list tick" : "jp-list"}>
    {items.map((t, i) => (
      <li key={i}>
        {tick && <Check aria-hidden="true" />}
        <span>{t}</span>
      </li>
    ))}
  </ul>
);

function Role({ job }: { job: JobRow }) {
  const { user } = useStudy();
  const d = job.details ?? {};
  const company = matchCompany(job.company);
  const companyId = company?.id;
  const code = job.code ?? undefined;
  const path = `/placement/${job.code || job.id}`;
  const title = `${job.title}${job.company ? ` at ${job.company}` : ""}`;

  useEffect(() => {
    if (companyId) suggestTarget(companyId);
    track("job_view", { company: companyId ?? "other", job: code });
  }, [companyId, code]);

  const closes = closesOn(job);
  const left = closes ? daysBetween(todayISO(), closes) : null;
  const dates = lines(d.important_dates);
  const eligibility = pairs(d.eligibility);
  const tracks = pairs(d.pay_tracks);
  const steps = lines(d.hiring_workflow);
  const faqs = pairs(d.faqs).filter((x): x is [string, string] => !!x[1]);
  const extra = (
    [
      ["Work mode", d.work_mode],
      ["Salary", d.salary],
      ["Category", d.category],
      ["Job function", d.job_function],
      ["Job ID", d.job_id],
    ] as [string, string | undefined][]
  ).filter(([, v]) => v);
  const summary = d.role_summary ? lines(d.role_summary) : sentences(job.description ?? "");
  const posted = postedText(job.created_at);
  const facts = [
    { icon: Briefcase, text: job.type },
    { icon: IndianRupee, text: payText(job)?.replace("₹", "") },
    { icon: MapPin, text: job.location },
    { icon: Clock, text: posted && `Posted ${posted.toLowerCase()}` },
  ].filter((f) => f.text);

  // The bar takes the place of the tabs only once the page's own Apply button is out of sight.
  const applyRow = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = applyRow.current;
    if (!el) return;
    const watch = new IntersectionObserver(([e]) =>
      setPast(!e.isIntersecting && e.boundingClientRect.top < 0),
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const after = useRef<HTMLDialogElement>(null);
  const onApply = (from: string) => {
    track("job_apply_click", { company: companyId ?? "other", job: code, from });
    // The application opens in its own tab. This waits here for when they come back, once per role.
    const key = `jp_after_${job.id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      return;
    }
    after.current?.showModal?.();
  };
  const prep = (from: string) => {
    if (!company) return;
    rememberTarget(company.id);
    track("job_prep_click", { company: company.id, job: code, from });
  };
  const joinTo = `/signup?return_to=${encodeURIComponent(path)}`;
  const apply = (from: string, label: string, className = "") =>
    job.apply_url && (
      <a
        href={job.apply_url}
        target="_blank"
        rel="noopener noreferrer"
        className={`st-btn main ${className}`}
        onClick={() => onApply(from)}
      >
        {label} <ExternalLink aria-hidden="true" />
        <span className="sr"> (opens in a new tab)</span>
      </a>
    );

  return (
    <Page
      title={title}
      description={
        job.description?.slice(0, 150) ||
        `${title}. See who can apply, by when, and how to prepare.`
      }
      wide
    >
      <section className="jp-hero">
        <span className="jp-logo" aria-hidden="true">
          {companyMonogram(job.company || job.title)}
        </span>
        <div className="jp-title">
          <h1>{job.title}</h1>
          {job.company && <p>{job.company}</p>}
        </div>
        <ul className="jp-facts">
          {facts.map(({ icon: Icon, text }) => (
            <li key={text}>
              <Icon aria-hidden="true" /> {text}
            </li>
          ))}
        </ul>
        {(closes || dates.length > 0) && (
          <div className={`jp-date${left !== null && left >= 0 && left <= 3 ? " soon" : ""}`}>
            <CalendarClock aria-hidden="true" />
            <div>
              {left !== null && (
                <p className="st-row-t">
                  {left < 0
                    ? `The listed last date was ${niceDate(closes!)}`
                    : left === 0
                      ? "Last day to apply is today"
                      : left === 1
                        ? "Last day to apply is tomorrow"
                        : `${left} days left to apply`}
                </p>
              )}
              {dates.map((x) => (
                <p key={x} className="st-small">
                  {x.replace(/\s*::\s*/, ": ")}
                </p>
              ))}
              {left !== null && left < 0 && (
                <p className="st-small">Check the company’s page before you spend time on it.</p>
              )}
            </div>
          </div>
        )}
        <div className="jp-act" ref={applyRow}>
          {apply("hero", "Apply now")}
          <Share job={job} />
        </div>
        {job.apply_url && <p className="st-micro jp-where">Opens the application page.</p>}
      </section>

      <div className="jp-cols">
        <div className="jp-main">
          {eligibility.length > 0 && (
            <section className="st-card" aria-labelledby="who-h">
              <h2 id="who-h">Who can apply</h2>
              <List
                tick
                items={eligibility.map(([label, value]) =>
                  value ? (
                    <>
                      <strong>{label}:</strong> {value}
                    </>
                  ) : (
                    label
                  ),
                )}
              />
            </section>
          )}

          {company && (
            <section className="st-card jp-prep" aria-labelledby="prep-h">
              <div className="st-tight">
                <h2 id="prep-h">Practise the {company.name} rounds, free</h2>
                <p className="st-small">The rounds students commonly report. Tap one to try it.</p>
              </div>
              <ol>
                {company.rounds.map((r, i) => {
                  const p = practiceFor(r, company, !!user);
                  return (
                    <li key={r.name}>
                      <Link to={p.to} onClick={() => prep(`round_${i + 1}`)}>
                        <span className="jp-n" aria-hidden="true">
                          {i + 1}
                        </span>
                        <span className="st-row-main">
                          <span className="st-row-t">{r.name}</span>
                          <span className="st-small">{p.note}</span>
                        </span>
                        <ChevronRight aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ol>
              <Link
                to={diagnosticPath(company.id)}
                className="st-btn wide"
                onClick={() => prep("section")}
              >
                Take the free 5-minute check
              </Link>
              <p className="st-micro">
                Independent practice, not affiliated with {company.name}.{" "}
                <Link to={`/companies/${company.id}`} className="st-link">
                  About these rounds
                </Link>
              </p>
            </section>
          )}

          {(summary.length > 0 || extra.length > 0 || !!d.how_to_apply) && (
            <section className="st-card" aria-labelledby="role-h">
              <h2 id="role-h">About the role</h2>
              {summary.length > 0 && <List items={summary.slice(0, 6)} />}
              {extra.length > 0 && (
                <dl className="jp-dl">
                  {extra.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          )}
          {tracks.length > 0 && (
            <section className="st-card" aria-labelledby="pay-h">
              <h2 id="pay-h">Pay by track</h2>
              <dl className="jp-dl">
                {tracks.map(([name, pay], i) => (
                  <div key={i}>
                    <dt>{name}</dt>
                    <dd>{pay}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <Folds
            all={[
              ["How to apply", d.how_to_apply],
              ["Hiring steps", steps.join("\n")],
              ["What you would do", d.responsibilities],
              ["What they need", d.min_qualifications],
              ["Good to have", d.preferred_qualifications],
              ["About the company", d.about_company],
            ]}
            faqs={faqs}
          />
          <JobMatch job={job} />
        </div>

        <aside className="jp-side">
          {!user && (
            <section className="st-card jp-join" aria-labelledby="join-h">
              <h2 id="join-h">Do not lose this role</h2>
              <p className="st-small">
                A free account keeps the roles you save and apply to, and shows which ones fit your
                skills.
              </p>
              <Link
                to={joinTo}
                className="st-btn wide"
                onClick={() => track("job_signup_click", { job: code, from: "card" })}
              >
                Create a free account
              </Link>
            </section>
          )}
          <MoreRoles job={job} />
        </aside>
      </div>

      {job.apply_url && (
        <div className={`jp-bar${past ? " on" : ""}`}>
          <div>
            <p className="st-row-t">{job.title}</p>
            <p className="st-small">
              {left === 0
                ? "Closes today"
                : left === 1
                  ? "Closes tomorrow"
                  : left && left > 1
                    ? `${left} days left`
                    : job.company}
            </p>
          </div>
          {apply("bar", "Apply")}
        </div>
      )}

      <dialog
        ref={after}
        className="st-dialog jp-after"
        aria-labelledby="after-h"
        onClick={(e) => e.target === e.currentTarget && after.current?.close()}
      >
        <div className="jp-after-in">
          <button
            type="button"
            className="gu-x"
            aria-label="Close"
            onClick={() => after.current?.close()}
          >
            <X aria-hidden="true" />
          </button>
          <h1 id="after-h">
            {company ? "Applied? Get ready for the test" : "Applied? Keep track of it"}
          </h1>
          <p className="st-sub">
            {company
              ? `See how ready you are for the ${company.name} rounds. It takes 5 minutes and is free.`
              : "Save it, so you know what you applied to and when."}
          </p>
          {company && (
            <Link
              to={diagnosticPath(company.id)}
              className="st-btn main wide"
              onClick={() => prep("after_apply")}
            >
              Check my readiness <ArrowRight aria-hidden="true" />
            </Link>
          )}
          {user ? (
            <button type="button" className="st-btn wide" onClick={() => after.current?.close()}>
              Back to the role
            </button>
          ) : (
            <Link
              to={joinTo}
              className={`st-btn wide${company ? "" : " main"}`}
              onClick={() => track("job_signup_click", { job: code, from: "after_apply" })}
            >
              Create a free account
            </Link>
          )}
        </div>
      </dialog>
    </Page>
  );
}

function Folds({ all, faqs }: { all: [string, string | undefined][]; faqs: [string, string][] }) {
  const shown = all.filter(([, v]) => lines(v).length);
  if (!shown.length && !faqs.length) return null;
  return (
    <section className="st-card jp-folds" aria-label="More details">
      {shown.map(([t, v]) => (
        <Fold key={t} title={t}>
          {t === "Hiring steps" ? (
            <ol className="jp-steps">
              {lines(v).map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ol>
          ) : (
            <List items={lines(v)} />
          )}
        </Fold>
      ))}
      {faqs.map(([q, a]) => (
        <Fold key={q} title={q}>
          <p>{a}</p>
        </Fold>
      ))}
    </section>
  );
}

function Share({ job }: { job: JobRow }) {
  const [copied, setCopied] = useState(false);
  const url = window.location.origin + window.location.pathname;
  const text = `${job.title}${job.company ? ` at ${job.company}` : ""}, apply here: ${url}`;
  const native = typeof navigator.share === "function";
  const share = async () => {
    track("job_share", { job: job.code ?? undefined });
    if (native) return navigator.share({ title: job.title, url }).catch(() => {});
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the WhatsApp button still works */
    }
  };
  return (
    <>
      <a
        className="st-btn jp-ico"
        href={`https://wa.me/?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on WhatsApp"
      >
        <MessageCircle aria-hidden="true" />
      </a>
      <button
        type="button"
        className="st-btn jp-ico"
        aria-label={native ? "Share this role" : copied ? "Link copied" : "Copy link"}
        onClick={share}
      >
        {copied ? (
          <Check aria-hidden="true" />
        ) : native ? (
          <Share2 aria-hidden="true" />
        ) : (
          <Link2 aria-hidden="true" />
        )}
      </button>
    </>
  );
}

function MoreRoles({ job }: { job: JobRow }) {
  const [rows, setRows] = useState<Related[]>([]);
  useEffect(() => {
    let live = true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the jobs table is not in the generated types
    (supabase as any)
      .from("jobs")
      .select("id,title,company,location,package_lpa,code,type")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .then(({ data }: { data: Related[] | null }) => live && setRows(data ?? []));
    return () => {
      live = false;
    };
  }, []);
  const others = useMemo(
    () =>
      rows
        .filter((r) => r.id !== job.id)
        .sort((a, b) => Number(b.type === job.type) - Number(a.type === job.type)),
    [rows, job],
  );
  if (!others.length) return null;
  return (
    <section className="st-card" aria-labelledby="more-h">
      <h2 id="more-h">More open roles</h2>
      <ul className="jp-more">
        {others.slice(0, 4).map((r) => (
          <li key={r.id}>
            <Link to={`/placement/${r.code || r.id}`}>
              <span className="st-row-main">
                <span className="st-row-t">{r.title}</span>
                <span className="st-small">
                  {[r.company, r.location, payText(r as JobRow)].filter(Boolean).join(" · ")}
                </span>
              </span>
              <ChevronRight aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/hiring" className="st-btn wide">
        See all {rows.length} open roles
      </Link>
    </section>
  );
}
