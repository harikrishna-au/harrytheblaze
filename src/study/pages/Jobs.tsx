import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Lock } from "lucide-react";
import { track } from "@/lib/analytics";
import { matchCompany } from "@/lib/targetCompany";
import { SceneArt } from "../Art";
import { FilterBar, readFilters, waysOut, writeFilters } from "../jobs/filters";
import { GOOD, NO_FILTERS, STRONG, matchJob, passes, payOf, type JobFilters } from "../jobs/match";
import { JobCard, ProfileDialog } from "../jobs/parts";
import { FREE_SCORES, useJobProfile, useJobs } from "../jobs/useJobs";
import { usePasses } from "../pricing";
import { SearchBox } from "../SearchBox";
import { Seniors } from "../HomeCards";
import { useStudy } from "../store";
import { Page, PageHeader } from "../ui";
import "../jobs/jobs.css";

type Sort = "new" | "match" | "pay";
type List = "all" | "saved" | "applied";
const PAGE = 15;

/** Every open role in one list: filtered, sorted and scored against the student's own skills. */
export function Jobs() {
  const { user, pass, jobs: mine } = useStudy();
  const { drive } = usePasses();
  const { jobs, state, load } = useJobs();
  const me = useJobProfile();
  const [params, setParams] = useSearchParams();
  const [count, setCount] = useState(PAGE);

  const hasPass = !!pass;
  const ready = me.skills.length > 0;
  const f = readFilters(params);
  // A match filter in a shared link does nothing for someone who cannot see the scores.
  if (!hasPass || !ready) f.match = 0;
  const list = (
    ["saved", "applied"].includes(params.get("list") ?? "") ? params.get("list") : "all"
  ) as List;
  const asked = params.get("sort") as Sort | null;
  const canSortMatch = hasPass && ready;
  const sort: Sort = asked === "pay" || asked === "new" ? asked : canSortMatch ? "match" : "new";

  const editing = params.get("edit") === "1";
  const put = (change: (p: URLSearchParams) => URLSearchParams) =>
    setParams((p) => change(new URLSearchParams(p)), { replace: true, preventScrollReset: true });
  const param = (k: string, v: string | null) =>
    put((p) => {
      if (v === null) p.delete(k);
      else p.set(k, v);
      return p;
    });
  const set = (patch: Partial<JobFilters>) =>
    put((p) => writeFilters(p, { ...readFilters(p), ...patch }));
  // The box answers every key at once; the address follows a moment later.
  const [q, setQ] = useState(f.q);
  useEffect(() => setQ(f.q), [f.q]);
  useEffect(() => {
    if (q === f.q) return;
    const t = setTimeout(() => set({ q }), 250);
    return () => clearTimeout(t);
    // Only typing starts the wait.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const key = params.toString();
  useEffect(() => setCount(PAGE), [key]);

  const freeIds = useMemo(() => new Set(jobs.slice(0, FREE_SCORES).map((j) => j.id)), [jobs]);
  const scored = useMemo(
    () =>
      jobs.map((job) => ({
        job,
        match: matchJob(job, me),
        locked: !hasPass && !freeIds.has(job.id),
      })),
    [jobs, me, hasPass, freeIds],
  );
  const inList = scored.filter(({ job }) => list === "all" || mine[list].includes(job.id));
  const shown = inList
    .filter(({ job, match }) => passes(job, { ...f, q }, match.score))
    // Newest first already, and sort() keeps that order between equals.
    .sort((a, b) =>
      sort === "match"
        ? (b.match.score ?? -1) - (a.match.score ?? -1)
        : sort === "pay"
          ? (payOf(b.job) ?? 0) - (payOf(a.job) ?? 0)
          : 0,
    );
  const closed = list === "all" ? 0 : mine[list].length - inList.length;
  const strong = scored.filter((x) => (x.match.score ?? 0) >= STRONG).length;
  const good = scored.filter((x) => (x.match.score ?? 0) >= GOOD).length;

  const roles = (n: number) => `${n} ${n === 1 ? "role" : "roles"}`;
  const rows = inList.map(({ job, match }) => ({ job, score: match.score }));
  const live = { ...f, q };
  const change = (patch: Partial<JobFilters>) => {
    if (patch.q !== undefined) setQ(patch.q);
    set({ q, ...patch });
  };
  const out = state === "ready" && inList.length && !shown.length ? waysOut(rows, live) : [];
  const prep = shown[0] && list === "all" ? matchCompany(shown[0].job.company) : undefined;

  return (
    <Page
      title="Now Hiring: Active Openings"
      description="Every role on our list that is open right now, in one list. Search by company, role, skill or location, see how well each one fits your skills, and open the details or apply."
      wide
    >
      <PageHeader
        art={<SceneArt scene="jobs" />}
        tone="jobs"
        title="Jobs that fit you"
        sub={
          state === "ready" && jobs.length
            ? `${roles(jobs.length)} open now, compared with your skills.`
            : "Open roles, compared with your skills."
        }
      />

      <section className="jb-me" aria-labelledby="me-h" data-guru="job-profile">
        <div className="st-tight">
          <h2 id="me-h">{ready ? "Matching on your skills" : "Tell us what you know"}</h2>
          {ready ? (
            <p className="st-small">
              {hasPass && state === "ready"
                ? strong
                  ? `${strong} strong and ${good - strong} good ${good - strong === 1 ? "match" : "matches"} right now.`
                  : good
                    ? `${good} good ${good === 1 ? "match" : "matches"} right now.`
                    : "No good matches yet. The skills most roles ask for are a good place to start."
                : `${me.skills.length} ${me.skills.length === 1 ? "skill" : "skills"} on your list${me.fromResume.length ? ", with your resume" : ""}.`}
            </p>
          ) : (
            <p className="st-small">
              Tick your skills once and see a match score, what you have and what is missing.
            </p>
          )}
        </div>
        {ready && (
          <ul className="jb-skills">
            {me.skills.slice(0, 8).map((s) => (
              <li key={s} className="have">
                {s}
              </li>
            ))}
            {me.skills.length > 8 && <li className="more">+{me.skills.length - 8} more</li>}
          </ul>
        )}
        <button
          type="button"
          className={`st-btn${ready ? "" : " main"}`}
          onClick={() => param("edit", "1")}
        >
          {ready ? "Edit" : "Add my skills"}
        </button>
      </section>

      <div className="jb-tools" data-guru="job-search">
        <SearchBox
          value={q}
          onChange={setQ}
          label="Search open roles"
          placeholder="Role, company, skill or city"
        />
        <FilterBar
          rows={rows}
          f={live}
          set={change}
          found={shown.length}
          hasPass={hasPass}
          ready={ready}
          onAddSkills={() => param("edit", "1")}
        />
      </div>

      <section className="jb-list" aria-labelledby="open-h">
        <div className="jb-list-top">
          <div className="jb-tabs" role="group" aria-label="Which roles">
            {(
              [
                ["all", "All", jobs.length],
                ["saved", "Saved", mine.saved.length],
                ["applied", "Applied", mine.applied.length],
              ] as const
            ).map(([id, label, n]) => (
              <button
                key={id}
                type="button"
                aria-pressed={list === id}
                onClick={() => param("list", id === "all" ? null : id)}
              >
                {label} <span>{n}</span>
              </button>
            ))}
          </div>
          <div className="jb-order">
            <h2 id="open-h" className="st-small" aria-live="polite">
              {state === "ready"
                ? shown.length === inList.length
                  ? roles(shown.length)
                  : `${shown.length} of ${roles(inList.length)}`
                : "Open roles"}
            </h2>
            <label className="jb-sort">
              <span className="sr">Sort by</span>
              <select
                className="st-input"
                value={sort}
                onChange={(e) => param("sort", e.target.value)}
              >
                <option value="match" disabled={!canSortMatch}>
                  Best match{hasPass ? (ready ? "" : " (add your skills)") : " (with a pass)"}
                </option>
                <option value="new">Newest first</option>
                <option value="pay">Highest pay</option>
              </select>
            </label>
          </div>
        </div>
        {state === "loading" && (
          <div className="jb-cards" role="status">
            <span className="sr">Loading open roles</span>
            {[0, 1, 2].map((i) => (
              <div key={i} className="jb-card jb-wait" aria-hidden="true" />
            ))}
          </div>
        )}
        {state === "error" && (
          <div className="st-card st-stack">
            <p>Open roles did not load. Check your connection and try again.</p>
            <button type="button" className="st-btn" onClick={() => void load()}>
              Try again
            </button>
          </div>
        )}
        {state === "ready" && shown.length === 0 && (
          <div className="st-card st-stack">
            <div className="st-tight">
              <h3>
                {jobs.length === 0
                  ? "No roles are open right now"
                  : inList.length === 0
                    ? list === "saved"
                      ? "No saved roles yet"
                      : "Nothing marked as applied yet"
                    : "No role fits all of that"}
              </h3>
              <p className="st-sub">
                {jobs.length === 0
                  ? "New ones are added often. Keep practising so you are ready when they open."
                  : inList.length === 0
                    ? list === "saved"
                      ? "Tap Save on a role to keep it here."
                      : "Tap Mark applied on a role once you have applied, so you do not lose track."
                    : out.length
                      ? "Take one filter off to see more."
                      : "Take off a filter or two to see more."}
              </p>
            </div>
            {out.length > 0 && (
              <div className="jb-out">
                {out.map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    className="st-pill"
                    onClick={() => change(o.off)}
                  >
                    {o.label} <small>{roles(o.n)}</small>
                  </button>
                ))}
              </div>
            )}
            {jobs.length > 0 && (
              <button
                type="button"
                className="st-btn"
                onClick={() => (inList.length === 0 ? param("list", null) : change(NO_FILTERS))}
              >
                {inList.length === 0 ? "See all roles" : "Clear filters"}
              </button>
            )}
          </div>
        )}

        {state === "ready" && shown.length > 0 && (
          <ul className="jb-cards">
            {shown.slice(0, count).map((x, i) => (
              <li key={x.job.id}>
                <JobCard {...x} ready={ready} main={ready && i === 0} />
                {!hasPass &&
                  ready &&
                  i === Math.min(FREE_SCORES, shown.length) - 1 &&
                  jobs.length > FREE_SCORES && (
                    <aside className="jb-offer" aria-label="Match scores">
                      <Lock aria-hidden="true" />
                      <p>
                        <strong>Scores are open on the {FREE_SCORES} newest roles.</strong> A pass
                        shows all {jobs.length}, puts your best matches first and lists the skills
                        to learn for each.
                      </p>
                      <Link
                        to="/pass?return_to=%2Fhiring"
                        className="st-btn"
                        onClick={() => track("offer_click", { offer: "job_match" })}
                      >
                        Unlock for ₹{drive.price}
                      </Link>
                    </aside>
                  )}
              </li>
            ))}
          </ul>
        )}
        {shown.length > count && (
          <button type="button" className="st-btn wide" onClick={() => setCount(count + PAGE)}>
            Show {Math.min(PAGE, shown.length - count)} more
          </button>
        )}
        {state === "ready" && closed > 0 && (
          <p className="st-small">
            {roles(closed)} on this list {closed === 1 ? "has" : "have"} closed.
          </p>
        )}
        {prep && (
          <p className="st-small">
            Applying to {prep.name}?{" "}
            <Link to={`/companies/${prep.id}`} className="st-link">
              See its rounds and what to practise
            </Link>
          </p>
        )}
        {!user && state === "ready" && (
          <p className="st-small">
            <Link to="/signup?return_to=%2Fhiring" className="st-link">
              Create a free account
            </Link>{" "}
            to keep your saved roles on every device.
          </p>
        )}
      </section>

      <Seniors />

      {editing && state !== "loading" && (
        <ProfileDialog jobs={jobs} me={me} onClose={() => param("edit", null)} />
      )}
    </Page>
  );
}
