import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Lock, Search, SlidersHorizontal, X } from "lucide-react";
import { track } from "@/lib/analytics";
import { matchCompany } from "@/lib/targetCompany";
import { SceneArt } from "../Art";
import {
  NO_FILTERS,
  STRONG,
  GOOD,
  citiesOf,
  matchJob,
  modeOf,
  passes,
  payOf,
  tally,
  type Job,
  type JobFilters,
} from "../jobs/match";
import { JobCard, ProfileDialog } from "../jobs/parts";
import { FREE_SCORES, useJobProfile, useJobs } from "../jobs/useJobs";
import { usePasses } from "../pricing";
import { useStudy } from "../store";
import { Page, PageHeader } from "../ui";
import "../jobs/jobs.css";

type Sort = "new" | "match" | "pay";
type List = "all" | "saved" | "applied";
const PAGE = 15;
const PAYS = [3, 5, 8, 12];

/** Filters live in the address, so a list can be shared and survives a refresh or the Back button. */
function readFilters(p: URLSearchParams): JobFilters {
  const many = (k: string) => p.getAll(k).filter(Boolean);
  const num = (k: string) => Math.max(0, Number(p.get(k)) || 0);
  return {
    q: p.get("q") ?? "",
    type: many("type"),
    mode: many("mode"),
    city: many("city"),
    pay: num("pay"),
    match: num("match"),
    days: num("days"),
    fresher: p.get("fresher") === "1",
  };
}
function writeFilters(p: URLSearchParams, f: JobFilters) {
  const next = new URLSearchParams(p);
  for (const k of Object.keys(NO_FILTERS)) next.delete(k);
  if (f.q) next.set("q", f.q);
  for (const k of ["type", "mode", "city"] as const) f[k].forEach((v) => next.append(k, v));
  for (const k of ["pay", "match", "days"] as const) if (f[k]) next.set(k, String(f[k]));
  if (f.fresher) next.set("fresher", "1");
  return next;
}
const flip = (l: string[], v: string) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="jb-group">
      <legend>{title}</legend>
      {children}
    </fieldset>
  );
}

function Filters({
  jobs,
  f,
  set,
  canMatch,
  ready,
}: {
  jobs: Job[];
  f: JobFilters;
  set: (patch: Partial<JobFilters>) => void;
  canMatch: boolean;
  ready: boolean;
}) {
  const id = useId();
  const [allCities, setAllCities] = useState(false);
  const types = tally(jobs, (j) => [j.type]);
  const modes = tally(jobs, (j) => [modeOf(j)]);
  const cities = tally(jobs, citiesOf);
  const shownCities = allCities ? cities : cities.slice(0, 6);
  const checks = (items: [string, number][], chosen: string[], onFlip: (v: string) => void) =>
    items.map(([v, n]) => (
      <label key={v} className="jb-check">
        <input type="checkbox" checked={chosen.includes(v)} onChange={() => onFlip(v)} />
        <span>{v}</span>
        <span className="jb-n">{n}</span>
      </label>
    ));
  const radios = (
    name: string,
    value: number,
    items: [number, string][],
    onPick: (n: number) => void,
  ) =>
    items.map(([n, label]) => (
      <label key={n} className="jb-check">
        <input
          type="radio"
          name={`${id}-${name}`}
          checked={value === n}
          onChange={() => onPick(n)}
        />
        <span>{label}</span>
      </label>
    ));

  return (
    <>
      <Group title="Match">
        {canMatch && ready ? (
          radios(
            "match",
            f.match,
            [
              [0, "Any match"],
              [GOOD, `Good, ${GOOD} and up`],
              [STRONG, `Strong, ${STRONG} and up`],
            ],
            (match) => set({ match }),
          )
        ) : (
          <p className="st-small jb-locked">
            <Lock aria-hidden="true" />
            {canMatch ? (
              "Add your skills to filter by match."
            ) : (
              <span>
                Filter by match{" "}
                <Link to="/pass?return_to=%2Fhiring" className="st-link">
                  with a pass
                </Link>
              </span>
            )}
          </p>
        )}
      </Group>
      <Group title="Experience">
        <label className="jb-check">
          <input
            type="checkbox"
            checked={f.fresher}
            onChange={() => set({ fresher: !f.fresher })}
          />
          <span>Hide roles that ask for experience</span>
        </label>
      </Group>
      {types.length > 1 && (
        <Group title="Job type">
          {checks(types, f.type, (v) => set({ type: flip(f.type, v) }))}
        </Group>
      )}
      {modes.length > 0 && (
        <Group title="Where you work">
          {checks(modes, f.mode, (v) => set({ mode: flip(f.mode, v) }))}
        </Group>
      )}
      {cities.length > 1 && (
        <Group title="City">
          {checks(shownCities, f.city, (v) => set({ city: flip(f.city, v) }))}
          {cities.length > 6 && (
            <button
              type="button"
              className="st-link st-small"
              onClick={() => setAllCities(!allCities)}
            >
              {allCities ? "Show fewer" : `All ${cities.length} cities`}
            </button>
          )}
        </Group>
      )}
      <Group title="Pay">
        {radios(
          "pay",
          f.pay,
          [
            [0, "Any, or not stated"],
            ...PAYS.map((n): [number, string] => [n, `₹${n} LPA and up`]),
          ],
          (pay) => set({ pay }),
        )}
      </Group>
      <Group title="Posted">
        {radios(
          "days",
          f.days,
          [
            [0, "Any time"],
            [3, "Last 3 days"],
            [7, "Last week"],
            [30, "Last month"],
          ],
          (days) => set({ days }),
        )}
      </Group>
    </>
  );
}

/** Every open role in one list: filtered, sorted and scored against the student's own skills. */
export function Jobs() {
  const { user, pass, jobs: mine } = useStudy();
  const { drive } = usePasses();
  const { jobs, state, load } = useJobs();
  const me = useJobProfile();
  const [params, setParams] = useSearchParams();
  const [count, setCount] = useState(PAGE);
  const sheet = useRef<HTMLDialogElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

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

  const chips: Array<{ label: string; off: () => void }> = [
    ...f.type.map((v) => ({ label: v, off: () => set({ type: flip(f.type, v) }) })),
    ...f.mode.map((v) => ({ label: v, off: () => set({ mode: flip(f.mode, v) }) })),
    ...f.city.map((v) => ({ label: v, off: () => set({ city: flip(f.city, v) }) })),
    ...(f.fresher ? [{ label: "No experience asked", off: () => set({ fresher: false }) }] : []),
    ...(f.pay ? [{ label: `₹${f.pay} LPA and up`, off: () => set({ pay: 0 }) }] : []),
    ...(f.match ? [{ label: `Match ${f.match} and up`, off: () => set({ match: 0 }) }] : []),
    ...(f.days ? [{ label: `Last ${f.days} days`, off: () => set({ days: 0 }) }] : []),
  ];
  const clear = () => put((p) => writeFilters(p, NO_FILTERS));
  const roles = (n: number) => `${n} ${n === 1 ? "role" : "roles"}`;
  const filters = <Filters jobs={jobs} f={f} set={set} canMatch={hasPass} ready={ready} />;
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
        <div className="jb-search">
          <Search aria-hidden="true" />
          <input
            type="search"
            className="st-input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Role, company, skill or city"
            aria-label="Search open roles"
          />
        </div>
        <button
          type="button"
          className="st-btn jb-open"
          onClick={() => {
            setSheetOpen(true);
            sheet.current?.showModal();
          }}
        >
          <SlidersHorizontal aria-hidden="true" /> Filters{chips.length ? ` (${chips.length})` : ""}
        </button>
        <label className="jb-sort">
          <span>Sort</span>
          <select className="st-input" value={sort} onChange={(e) => param("sort", e.target.value)}>
            <option value="match" disabled={!canSortMatch}>
              Best match{hasPass ? "" : " (with a pass)"}
            </option>
            <option value="new">Newest</option>
            <option value="pay">Highest pay</option>
          </select>
        </label>
      </div>

      <div className="jb-cols">
        <aside className="jb-side" aria-label="Filters" data-guru="job-filters">
          <div className="st-split">
            <h2>Filters</h2>
            {chips.length > 0 && (
              <button type="button" className="st-link st-small" onClick={clear}>
                Clear all
              </button>
            )}
          </div>
          {filters}
        </aside>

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
            <h2 id="open-h" className="st-small" aria-live="polite">
              {state === "ready"
                ? shown.length === inList.length
                  ? roles(shown.length)
                  : `${shown.length} of ${roles(inList.length)}`
                : "Open roles"}
            </h2>
          </div>
          {chips.length > 0 && (
            <ul className="jb-chips" aria-label="Filters in use">
              {chips.map((c) => (
                <li key={c.label}>
                  <button type="button" onClick={c.off} aria-label={`Remove filter: ${c.label}`}>
                    {c.label} <X aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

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
                      : "Take off a filter or two to see more."}
                </p>
              </div>
              {jobs.length > 0 && (
                <button
                  type="button"
                  className="st-btn"
                  onClick={() => (inList.length === 0 ? param("list", null) : clear())}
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
      </div>

      <dialog
        ref={sheet}
        className="st-dialog jb-dialog"
        aria-labelledby="fs-h"
        onClose={() => setSheetOpen(false)}
      >
        <div className="jb-dialog-head">
          <h1 id="fs-h">Filters</h1>
          <button
            type="button"
            className="gu-x"
            aria-label="Close filters"
            onClick={() => sheet.current?.close()}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="jb-dialog-body">{sheetOpen && filters}</div>
        <div className="jb-dialog-foot">
          {chips.length > 0 && (
            <button type="button" className="st-btn" onClick={clear}>
              Clear all
            </button>
          )}
          <button type="button" className="st-btn main" onClick={() => sheet.current?.close()}>
            {shown.length ? `Show ${roles(shown.length)}` : "No roles fit"}
          </button>
        </div>
      </dialog>
      {editing && state !== "loading" && (
        <ProfileDialog jobs={jobs} me={me} onClose={() => param("edit", null)} />
      )}
    </Page>
  );
}
