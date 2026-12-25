import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Check, CircleCheck, Clock, Lock, Plus, TriangleAlert, X } from "lucide-react";
import { track } from "@/lib/analytics";
import { companyMonogram } from "../ui";
import { saveJobs, toggleJob, useStudy } from "../store";
import {
  STRONG,
  GOOD,
  canon,
  citiesOf,
  daysAgo,
  deadlineOf,
  modeOf,
  payOf,
  tally,
  type Job,
  type JobProfile,
  type Match,
} from "./match";

export const jobPath = (j: Pick<Job, "id" | "code">) => `/placement/${j.code || j.id}`;
export const payText = (j: Job) => {
  const n = payOf(j);
  return n === null ? null : `₹${n} LPA`;
};
export const postedText = (iso: string | null) => {
  const d = daysAgo(iso);
  if (d === null) return null;
  if (d === 0) return "Today";
  if (d === 1) return "Yesterday";
  return d < 30 ? `${d} days ago` : `${Math.floor(d / 30)} mo ago`;
};
const toneOf = (score: number) => (score >= STRONG ? "strong" : score >= GOOD ? "good" : "low");

/** The score as a ring. `locked` when a pass would show it. */
export function ScoreRing({ match, locked }: { match: Match | null; locked?: boolean }) {
  if (locked)
    return (
      <span className="jb-ring locked">
        <Lock aria-hidden="true" />
        <span className="sr">Match score, with a pass</span>
      </span>
    );
  if (!match || match.score === null)
    return (
      <span className="jb-ring none" aria-hidden="true">
        –
      </span>
    );
  return (
    <span
      className={`jb-ring ${toneOf(match.score)}`}
      style={{ "--p": match.score } as CSSProperties}
    >
      <strong>{match.score}</strong>
      <span className="sr">out of 100 match</span>
    </span>
  );
}

/** Skills they have first, then the ones to learn. */
export function SkillChips({ match, limit = 99 }: { match: Match; limit?: number }) {
  const all = [
    ...match.have.map((s) => ({ s, ok: true })),
    ...match.missing.map((s) => ({ s, ok: false })),
  ];
  return (
    <ul className="jb-skills">
      {all.slice(0, limit).map(({ s, ok }) => (
        <li key={s} className={ok ? "have" : undefined}>
          {ok && <Check aria-hidden="true" />}
          {s}
          <span className="sr">{ok ? ", you have this" : ", not on your list"}</span>
        </li>
      ))}
      {all.length > limit && <li className="more">+{all.length - limit} more</li>}
    </ul>
  );
}

/** Where the score comes from, part by part. */
export function ScoreWhy({ match }: { match: Match }) {
  return (
    <div className="jb-why">
      <dl>
        {match.parts.map((p) => (
          <div key={p.name}>
            <dt>{p.name}</dt>
            <dd>
              <span className="jb-bar" aria-hidden="true">
                <i style={{ inlineSize: `${(100 * p.got) / p.of}%` }} />
              </span>
              <span>{p.note}</span>
            </dd>
          </div>
        ))}
      </dl>
      {match.missing.length > 0 && (
        <p>
          <strong>To raise it:</strong> {match.missing.slice(0, 5).join(", ")}.
        </p>
      )}
      <p className="st-micro">
        This compares the skills listed for the role with yours. It is not the company’s decision.
      </p>
    </div>
  );
}

export function KeepButtons({ id }: { id: string }) {
  const { jobs } = useStudy();
  const saved = jobs.saved.includes(id);
  const applied = jobs.applied.includes(id);
  return (
    <>
      <button
        type="button"
        className="jb-keep"
        aria-pressed={saved}
        onClick={() => {
          toggleJob("saved", id);
          if (!saved) track("job_save", { job: id });
        }}
      >
        <Bookmark aria-hidden="true" /> <span>{saved ? "Saved" : "Save"}</span>
      </button>
      <button
        type="button"
        className="jb-keep"
        aria-pressed={applied}
        onClick={() => {
          toggleJob("applied", id);
          if (!applied) track("job_applied", { job: id });
        }}
      >
        <CircleCheck aria-hidden="true" /> <span>{applied ? "Applied" : "Mark applied"}</span>
      </button>
    </>
  );
}

export function JobCard({
  job,
  match,
  locked,
  ready,
  main,
}: {
  job: Job;
  match: Match;
  locked: boolean;
  /** The student has told us their skills, so a score means something. */
  ready: boolean;
  /** The one orange button on the page. */
  main: boolean;
}) {
  const shown = ready && !locked;
  const mode = modeOf(job);
  const facts = [
    job.location,
    mode && !new RegExp(mode, "i").test(job.location ?? "") ? mode : null,
    job.type,
    payText(job),
  ].filter(Boolean);
  const posted = postedText(job.created_at);
  const deadline = deadlineOf(job);
  const isNew = (daysAgo(job.created_at) ?? 99) <= 3;
  return (
    <article className="jb-card" aria-labelledby={`job-${job.id}`}>
      <div className="jb-top">
        <span className="jb-logo" aria-hidden="true">
          {companyMonogram(job.company || job.title)}
        </span>
        <div className="jb-main">
          <h3 id={`job-${job.id}`}>
            <Link to={jobPath(job)}>{job.title}</Link>
            {isNew && <span className="st-tag good">New</span>}
          </h3>
          {job.company && <p className="jb-co">{job.company}</p>}
          <p className="st-small">{facts.join(" · ")}</p>
        </div>
        {ready && (
          <div className="jb-score">
            <ScoreRing match={match} locked={locked} />
            <span className="st-micro">{locked ? "With a pass" : match.label}</span>
          </div>
        )}
      </div>

      {shown && match.caution && (
        <p className="jb-caution">
          <TriangleAlert aria-hidden="true" /> {match.caution}
        </p>
      )}
      {shown ? (
        <SkillChips match={match} limit={6} />
      ) : (
        !!job.skills_required?.length && (
          <ul className="jb-skills plain">
            {job.skills_required.slice(0, 6).map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        )
      )}
      {shown && match.score !== null && (
        <details className="jb-det">
          <summary>Why {match.score}?</summary>
          <ScoreWhy match={match} />
        </details>
      )}

      <div className="jb-foot">
        <KeepButtons id={job.id} />
        <span className="jb-when">
          {deadline ? (
            <>
              <Clock aria-hidden="true" /> {deadline}
            </>
          ) : (
            posted && `Posted ${posted.toLowerCase()}`
          )}
        </span>
        <Link
          to={jobPath(job)}
          className={`st-btn${main ? " main" : ""}`}
          aria-label={`View role: ${job.title}`}
        >
          View role
        </Link>
      </div>
    </article>
  );
}

const TYPES = ["Full-time", "Internship", "Part-time"];
const COMMON = [
  "Java",
  "Python",
  "SQL",
  "C++",
  "JavaScript",
  "React",
  "Data structures",
  "HTML",
  "CSS",
  "Git",
  "Excel",
  "Communication",
];

/** Skills, job type and cities: what the score is worked out from. */
export function ProfileDialog({
  jobs,
  me,
  onClose,
}: {
  jobs: Job[];
  me: JobProfile & { fromResume: string[] };
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const saved = useStudy().jobs;
  const [skills, setSkills] = useState(saved.skills);
  const [types, setTypes] = useState(saved.types);
  const [cities, setCities] = useState(saved.cities);
  const [text, setText] = useState("");
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const resume = new Set(me.fromResume.map(canon));
  // What open roles ask for most, so a tick here moves real scores.
  const suggested = useMemo(() => {
    const names = [...tally(jobs, (j) => j.skills_required ?? []).map(([s]) => s), ...COMMON];
    const seen = new Set<string>();
    return names.filter((s) => {
      const c = canon(s);
      if (s.length > 28 || seen.has(c)) return false;
      seen.add(c);
      return true;
    });
  }, [jobs]);
  const mine = new Set(skills.map(canon));
  const own = skills.filter((s) => !suggested.slice(0, 24).some((x) => canon(x) === canon(s)));
  const toggle = (list: string[], v: string) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
  const flip = (s: string) =>
    setSkills((l) => (mine.has(canon(s)) ? l.filter((x) => canon(x) !== canon(s)) : [...l, s]));
  const add = () => {
    const more = text
      .split(",")
      .map((x) => x.trim().slice(0, 40))
      .filter((x) => x && !mine.has(canon(x)));
    if (more.length) setSkills((l) => [...l, ...more]);
    setText("");
  };
  const cityNames = tally(jobs, citiesOf).map(([c]) => c);

  return (
    <dialog ref={dialog} className="st-dialog jb-dialog" aria-labelledby="jp-h" onClose={onClose}>
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          const typed = text
            .split(",")
            .map((x) => x.trim().slice(0, 40))
            .filter((x) => x && !mine.has(canon(x)));
          saveJobs({ skills: [...skills, ...typed], types, cities });
          track("job_profile_saved", { skills: skills.length + typed.length });
          dialog.current?.close();
        }}
      >
        <div className="jb-dialog-head">
          <h1 id="jp-h">What should we match on?</h1>
          <button
            type="button"
            className="gu-x"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="jb-dialog-body">
          <fieldset>
            <legend>Your skills</legend>
            <p className="st-small">Tick only what you could answer a question on.</p>
            {me.fromResume.length > 0 && (
              <p className="st-small">
                From your resume, always counted: {me.fromResume.slice(0, 12).join(", ")}
                {me.fromResume.length > 12 ? " and more" : ""}.
              </p>
            )}
            <div className="jb-picks">
              {[...own, ...suggested.slice(0, 24)]
                .filter((s) => !resume.has(canon(s)))
                .map((s) => (
                  <label key={s}>
                    <input type="checkbox" checked={mine.has(canon(s))} onChange={() => flip(s)} />
                    <span>{s}</span>
                  </label>
                ))}
            </div>
            <div className="jb-add">
              <label htmlFor="jp-add" className="sr">
                Add another skill
              </label>
              <input
                id="jp-add"
                className="st-input"
                value={text}
                placeholder="Add another, like Django"
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing && text.trim()) {
                    e.preventDefault();
                    add();
                  }
                }}
              />
              <button type="button" className="st-btn" onClick={add} disabled={!text.trim()}>
                <Plus aria-hidden="true" /> Add
              </button>
            </div>
          </fieldset>
          <fieldset>
            <legend>Job type</legend>
            <div className="jb-picks">
              {TYPES.map((t) => (
                <label key={t}>
                  <input
                    type="checkbox"
                    checked={types.includes(t)}
                    onChange={() => setTypes(toggle(types, t))}
                  />
                  <span>{t}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {cityNames.length > 0 && (
            <fieldset>
              <legend>Cities you would move to</legend>
              <p className="st-small">Leave empty for anywhere.</p>
              <div className="jb-picks">
                {[...new Set([...cities, ...cityNames.slice(0, 12)])].map((c) => (
                  <label key={c}>
                    <input
                      type="checkbox"
                      checked={cities.includes(c)}
                      onChange={() => setCities(toggle(cities, c))}
                    />
                    <span>{c}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </div>
        <div className="jb-dialog-foot">
          <button type="submit" className="st-btn main wide">
            Save and update scores
          </button>
        </div>
      </form>
    </dialog>
  );
}
