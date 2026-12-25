import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Clock,
  ExternalLink,
  Link2,
  MessageCircle,
  Share2,
  X,
} from "lucide-react";
import SEO from "@/components/SEO";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { getCompany, testRounds, type Company } from "@/lib/companies";
import { suggestTarget } from "@/lib/intent";
import { matchCompany, rememberTarget } from "@/lib/targetCompany";
import { SHORT_LABEL } from "../data";
import { isOpen } from "../drive";
import { JobMatch } from "../jobs/JobMatch";
import { deadlineOf, type Job } from "../jobs/match";
import { jobPath, payText, postedText } from "../jobs/parts";
import { switchCompany, toggleJob, useStudy } from "../store";
import { Icon3d, skillArt } from "../Icon3d";
import { CompanyTile, Loading, Page } from "../ui";
import "../jobs/jobs.css";
import "../homecards.css";
import "./job.css";

const COLUMNS =
  "id,title,company,type,location,description,apply_url,package_lpa,skills_required,code,created_at,details";

const clean = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");
const isJobId = (code: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code);

/** Only allow http(s) apply links so a stored `javascript:` URL can never reach an href. */
const safeJob = (raw: Job): Job => ({
  ...raw,
  details: raw.details ?? null,
  created_at: raw.created_at ?? null,
  apply_url:
    raw.apply_url && /^https?:\/\//i.test(raw.apply_url.trim()) ? raw.apply_url.trim() : null,
});

const landedOn = typeof window !== "undefined" ? window.location.pathname : "";
/** The job the server put in the page (api/placement-meta.ts), when it is the one this address asks for. */
function jobInPage(code: string | undefined): Job | null {
  if (!code || window.location.pathname !== landedOn) return null;
  try {
    const text = document.getElementById("job-data")?.textContent;
    const raw = text ? (JSON.parse(text) as Job) : null;
    if (!raw?.title) return null;
    return isJobId(code) || clean(raw.code ?? "") === clean(code) ? safeJob(raw) : null;
  } catch {
    return null;
  }
}

type LoadState = "idle" | "loading" | "found" | "missing" | "error";
function useJob(code: string | undefined) {
  const [job, setJob] = useState<Job | null>(() => jobInPage(code));
  const [state, setState] = useState<LoadState>(() => (job ? "found" : code ? "loading" : "idle"));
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
    let live = true;
    setState("loading");
    const run = () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the jobs table is not in the generated types
      const q = (supabase as any).from("jobs").select(COLUMNS).eq("active", true);
      return (isJobId(code) ? q.eq("id", code) : q.ilike("code", clean(code))).maybeSingle();
    };
    void (async () => {
      let res = await run();
      // A network blip must not look like "code not found": retry once.
      if (res.error) {
        await new Promise((r) => setTimeout(r, 600));
        if (!live) return;
        res = await run();
      }
      if (!live) return;
      if (res.error) console.error("Job lookup failed", res.error);
      const found = res.error || !res.data ? null : safeJob(res.data as Job);
      setJob(found);
      setState(found ? "found" : res.error ? "error" : "missing");
    })();
    return () => {
      live = false;
    };
  }, [code]);
  return { job, state };
}

/** Public, no sign-in. /placement shows a code box; /placement/:code shows that job. */
export function JobPage() {
  const { code } = useParams<{ code: string }>();
  const nav = useNavigate();
  const { job, state } = useJob(code);

  if (state === "loading") return <Loading>Opening the job</Loading>;
  if (state === "found" && job) return <JobView key={job.id} job={job} />;
  if (state === "error")
    return (
      <Page title="Job did not load" narrow>
        <div className="st-stack">
          <h1>This job did not load</h1>
          <p className="st-sub">Check your connection and try again.</p>
          <button type="button" className="st-btn main" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      </Page>
    );
  const open = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const c = clean(String(new FormData(e.currentTarget).get("code") ?? ""));
    if (c) nav(`/placement/${c}`);
  };
  return (
    <Page title="Open a job" narrow>
      <div className="st-stack">
        <h1>{state === "missing" ? "We could not find that job" : "Enter your job code"}</h1>
        <p className="st-sub">
          {state === "missing"
            ? `“${code}” may have closed, or the code has a typo.`
            : "Type the code from the message you received."}
        </p>
        <form className="st-stack" onSubmit={open}>
          <label className="st-label" htmlFor="job-code">
            Job code
          </label>
          <input
            id="job-code"
            name="code"
            className="st-input"
            placeholder="tcs-nov26"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" className="st-btn main wide">
            Open job
          </button>
        </form>
        <Link to="/hiring" className="st-action-link">
          See all open jobs
        </Link>
      </div>
    </Page>
  );
}

const lines = (v?: string | null) =>
  (v ?? "")
    .split(/\n+/)
    .map((t) => t.trim().replace(/^[-•*]\s*/, ""))
    .filter(Boolean);
/** "Label::value" lines. */
const pairs = (v?: string | null) =>
  lines(v)
    .map((l) => l.split("::").map((x) => x.trim()))
    .filter((x) => x[0]) as [string, string | undefined][];

/** Closed to start with: the page opens on what decides whether they apply, not on small print. */
function More({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="jp-more">
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}
const Bullets = ({ items }: { items: string[] }) => (
  <ul className="jp-bullets">
    {items.map((x, i) => (
      <li key={i}>{x}</li>
    ))}
  </ul>
);

const SKIP = "ys_apply_skip_signup";

function JobView({ job }: { job: Job }) {
  const { user, ready, jobs, company: mine, profiles } = useStudy();
  const nav = useNavigate();
  const prep = matchCompany(job.company);
  const prepId = prep?.id;
  const open = isOpen(job);
  const canApply = open && !!job.apply_url;
  const applied = jobs.applied.includes(job.id);
  const [went, setWent] = useState(false);
  const [copied, setCopied] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const [barOn, setBarOn] = useState(false);
  const code = job.code ?? undefined;
  const signedOut = ready && !user;
  const here = `/placement/${job.code || job.id}`;
  const signUp = `/signup?return_to=${encodeURIComponent(here)}`;

  useEffect(() => {
    if (prepId) suggestTarget(prepId);
    track("job_view", { company: prepId ?? "other", job: code, open });
  }, [prepId, code, open]);

  // On a phone the buttons follow once the first ones have scrolled away.
  useEffect(() => {
    const el = actions.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([x]) =>
      setBarOn(!x.isIntersecting && x.boundingClientRect.top < 0),
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const d = job.details ?? {};
  const deadline = deadlineOf(job);
  const posted = postedText(job.created_at);
  const facts = [job.type, payText(job), job.location].filter(Boolean).join(" · ");
  const dates = lines(d.important_dates);
  const eligibility = pairs(d.eligibility);
  const tracks = pairs(d.pay_tracks);
  const faqs = pairs(d.faqs).filter((x) => x[1]);
  const workflow = lines(d.hiring_workflow);
  const skills = (job.skills_required ?? []).filter(Boolean);

  const apply = (e: React.MouseEvent) => {
    track("job_apply_click", { company: prepId ?? "other", job: code });
    if (signedOut) {
      let skipped = false;
      try {
        skipped = !!sessionStorage.getItem(SKIP);
      } catch {
        /* storage is off: ask */
      }
      if (!skipped && sheet.current?.showModal) {
        e.preventDefault();
        sheet.current.showModal();
        return;
      }
    }
    setWent(true);
  };
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) return void navigator.share({ title: job.title, url }).catch(() => {});
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* they can still copy it from the address bar */
    }
  };

  // The orange button is Apply until they have been there. After that, and once the job has closed, it is practice.
  const applyFirst = canApply && !went && !applied;
  const Apply = ({ label = "Apply now" }: { label?: string }) => (
    <a
      href={job.apply_url!}
      target="_blank"
      rel="noopener noreferrer"
      className={`st-btn${applyFirst ? " main" : ""}`}
      onClick={apply}
    >
      {label} <ExternalLink aria-hidden="true" />
      <span className="sr">(opens in a new tab)</span>
    </a>
  );
  const Practise = ({ label, from }: { label: string; from: string }) =>
    prep ? (
      <Link
        to={user ? "/today" : `/prepare/${prep.id}?job=${encodeURIComponent(job.code || job.id)}`}
        className={`st-btn${applyFirst ? "" : " main"}`}
        onClick={() => {
          rememberTarget(prep.id);
          // Home shows one company at a time, so it has to be this one when they get there.
          if (user) switchCompany(prep.id);
          track("job_prep_click", { company: prep.id, job: code, from });
        }}
      >
        {label} <ArrowRight aria-hidden="true" />
      </Link>
    ) : null;
  const has = !!prep && (mine === prep.id || prep.id in profiles);
  const practiseLabel = !user
    ? "Try 3 questions, free"
    : has
      ? `Open my ${prep?.name} plan`
      : `Prepare for ${prep?.name}`;

  return (
    <Page title={`${job.title}${job.company ? ` at ${job.company}` : ""}`} wide>
      <SEO
        title={`${job.title}${job.company ? ` at ${job.company}` : ""} | you’re selected`}
        description={job.description?.slice(0, 150) || "An open role, shared by you’re selected"}
      />
      <header className="jp-hero">
        <div className="jp-top">
          <CompanyTile name={job.company || job.title} id={prepId} size="lg" />
          <div>
            <p className={`jp-tag${open ? "" : " closed"}`}>
              {open ? "Open now" : "Applications closed"}
            </p>
            {job.company && <p className="st-row-t">{job.company}</p>}
          </div>
          <button type="button" className="jp-share" onClick={share} aria-label="Share this job">
            {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
          </button>
        </div>
        <h1>{job.title}</h1>
        {facts && <p className="st-sub">{facts}</p>}
        {(deadline || posted) && (
          <p className="jp-when">
            <Clock aria-hidden="true" /> {deadline ?? `Posted ${posted!.toLowerCase()}`}
          </p>
        )}
        <div className="jp-actions" ref={actions}>
          {canApply && <Apply />}
          <Practise label={practiseLabel} from="hero" />
        </div>
        {!open && prep && (
          <p className="st-small">Already applied? The test comes next, so start on it now.</p>
        )}
      </header>

      {went && !applied && (
        <section className="st-note jp-went" role="status">
          <p>
            <strong>Did you finish applying?</strong>
          </p>
          {user ? (
            <button type="button" className="st-btn" onClick={() => toggleJob("applied", job.id)}>
              <Check aria-hidden="true" /> Yes, I applied
            </button>
          ) : (
            <p className="st-small">
              Next is the test. Three quick questions show what it is like.
            </p>
          )}
        </section>
      )}

      <div className="hm-cols">
        <div className="hm-main">
          {prep && <TestAhead company={prep} skills={skills} />}

          {(eligibility.length > 0 || dates.length > 0) && (
            <section aria-labelledby="can-h">
              <h2 id="can-h">Can you apply?</h2>
              <dl className="jp-facts">
                {dates.map((x, i) => (
                  <div key={`d${i}`}>
                    <dt>Dates</dt>
                    <dd>{x}</dd>
                  </div>
                ))}
                {eligibility.map(([k, v], i) => (
                  <div key={i}>
                    <dt>{v ? k : "Also"}</dt>
                    <dd>{v ?? k}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {tracks.length > 0 && (
            <section aria-labelledby="pay-h">
              <h2 id="pay-h">Pay by track</h2>
              <dl className="jp-facts">
                {tracks.map(([k, v], i) => (
                  <div key={i}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {user && skills.length > 0 && <JobMatch job={job} />}

          <section aria-labelledby="about-h">
            <h2 id="about-h">About the job</h2>
            <div className="jp-mores">
              {(d.role_summary || job.description) && (
                <More title="The role">
                  <p>{d.role_summary || job.description}</p>
                </More>
              )}
              {d.responsibilities && (
                <More title="What you would do">
                  <Bullets items={lines(d.responsibilities)} />
                </More>
              )}
              {(d.min_qualifications || d.preferred_qualifications) && (
                <More title="Qualifications">
                  <Bullets
                    items={[...lines(d.min_qualifications), ...lines(d.preferred_qualifications)]}
                  />
                </More>
              )}
              {workflow.length > 0 && (
                <More title="Hiring steps in the listing">
                  <ol className="jp-bullets num">
                    {workflow.map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ol>
                </More>
              )}
              {d.how_to_apply && (
                <More title="How to apply">
                  <Bullets items={lines(d.how_to_apply)} />
                </More>
              )}
              {(d.salary || d.work_mode || d.category || d.job_function || d.job_id) && (
                <More title="Other details">
                  <Bullets
                    items={[
                      d.salary && `Salary: ${d.salary}`,
                      d.work_mode && `Work mode: ${d.work_mode}`,
                      (d.category || d.job_function) &&
                        `Function: ${[d.category, d.job_function].filter(Boolean).join(", ")}`,
                      d.job_id && `Job ID: ${d.job_id}`,
                    ].filter((x): x is string => !!x)}
                  />
                </More>
              )}
              {d.about_company && (
                <More title="About the company">
                  <p>{d.about_company}</p>
                </More>
              )}
              {faqs.map(([q, a]) => (
                <More key={q} title={q}>
                  <p>{a}</p>
                </More>
              ))}
            </div>
          </section>
        </div>

        <aside className="hm-side" aria-label="Share, and more jobs">
          <section className="st-card quiet jp-send" aria-labelledby="send-h">
            <h2 id="send-h">Know someone who fits?</h2>
            <div className="st-actions">
              <a
                className="st-btn"
                href={`https://wa.me/?text=${encodeURIComponent(`${job.title}${job.company ? ` at ${job.company}` : ""}: ${window.location.origin}${here}?utm_source=whatsapp&utm_medium=share`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle aria-hidden="true" /> WhatsApp
              </a>
              <button type="button" className="st-btn" onClick={share}>
                {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
          </section>
          <OtherJobs not={job.id} />
          {prep && (
            <p className="st-micro">
              Independent practice, not affiliated with {prep.name}. Check every date on the
              company’s own page.
            </p>
          )}
        </aside>
      </div>

      {barOn && (canApply || prep) && (
        <div className="jp-bar">
          {applyFirst ? <Apply /> : <Practise label={practiseLabel} from="bar" />}
        </div>
      )}

      <dialog
        ref={sheet}
        className="st-dialog jp-sheet"
        aria-labelledby="keep-h"
        {...({ closedby: "any" } as object)}
      >
        <div className="co-sheet-head">
          <h1 id="keep-h">Before you go to apply</h1>
          <button
            type="button"
            className="gu-x"
            aria-label="Close"
            onClick={() => sheet.current?.close()}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <p className="st-sub">
          A free account keeps this job
          {prep ? ` and gets your ${prep.name} test plan ready for when you are back.` : "."}
        </p>
        <button
          type="button"
          className="st-btn main wide"
          onClick={() => {
            sheet.current?.close();
            nav(signUp);
          }}
        >
          Create a free account
        </button>
        <a
          href={job.apply_url ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          className="st-action-link"
          onClick={() => {
            try {
              sessionStorage.setItem(SKIP, "1");
            } catch {
              /* asked again next time */
            }
            sheet.current?.close();
            setWent(true);
          }}
        >
          Continue to the application <ExternalLink aria-hidden="true" size={16} />
        </a>
      </dialog>
    </Page>
  );
}

/** The rounds this company is reported to run, and what each one tests. */
function TestAhead({ company, skills }: { company: Company; skills: string[] }) {
  return (
    <section aria-labelledby="test-h">
      <div className="st-tight">
        <h2 id="test-h">What you will be tested on</h2>
        <p className="st-small">The {company.name} rounds as candidates commonly report them.</p>
      </div>
      <ol className="jp-rounds">
        {testRounds(company).map((r, i) => (
          <li key={r.name}>
            <span className="hm-round-pic" aria-hidden="true">
              <Icon3d name={skillArt(r.skills[0])} size={60} />
              <span className="hm-round-n">{i + 1}</span>
            </span>
            <div>
              <h3>{r.name}</h3>
              <ul>
                {r.skills.map((k) => (
                  <li key={k}>{SHORT_LABEL[k]}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
      {skills.length > 0 && (
        <div className="jp-asks">
          <p className="st-small">Skills in the listing</p>
          <ul className="hm-asks">
            {skills.map((x) => (
              <li key={x}>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function OtherJobs({ not }: { not: string }) {
  const [others, setOthers] = useState<Job[]>([]);
  useEffect(() => {
    let live = true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the jobs table is not in the generated types
    (supabase as any)
      .from("jobs")
      .select("id,title,company,location,package_lpa,code,type,details")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(12)
      .then(({ data }: { data: Job[] | null }) => {
        if (live) setOthers((data ?? []).filter((j) => j.id !== not && isOpen(j)).slice(0, 4));
      });
    return () => {
      live = false;
    };
  }, [not]);
  if (!others.length) return null;
  return (
    <section className="st-card quiet" aria-labelledby="others-h">
      <h2 id="others-h">More open jobs</h2>
      <ul className="hc-list">
        {others.map((j) => (
          <li key={j.id}>
            <Link to={jobPath(j)}>
              <CompanyTile
                name={j.company || j.title}
                id={getCompany(matchCompany(j.company)?.id)?.id}
                size="sm"
              />
              <span className="st-row-main">
                <span className="st-row-t">{j.title}</span>
                <span className="st-small">
                  {[j.company, j.location, payText(j)].filter(Boolean).join(" · ")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/hiring" className="st-action-link">
        See all jobs
      </Link>
    </section>
  );
}
