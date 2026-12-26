import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, CheckCircle2, ChevronRight, ExternalLink, Lock, Terminal } from "lucide-react";
import { buildPlan, getCompany, todayISO } from "@/lib/companies";
import { rememberTarget } from "@/lib/targetCompany";
import {
  CODING_TOPICS,
  FREE_COUNT,
  FREE_IDS,
  TOTAL_PROBLEMS,
  type Difficulty,
  type Problem,
  type TopicSection,
} from "@/pages/coding-questions/data";
import { companyPool } from "@/pages/coding-questions/companySets";
import { SkillArt } from "../Art";
import { codingProgress } from "../progress";
import { SearchBox } from "../SearchBox";
import { Short } from "../Short";
import {
  defaultRatings,
  opensCoding,
  planEnd,
  targetCompany,
  toggleSolved,
  useStudy,
} from "../store";
import { usePasses } from "../pricing";
import { Page, PageHeader, Ring, ScoreBar } from "../ui";
import "../coding.css";

const DIFFICULTIES: readonly Difficulty[] = ["Easy", "Medium", "Hard"];
const STATUSES = [
  ["unsolved", "Not solved"],
  ["solved", "Solved"],
] as const;
const PAGE_SIZE = 30;

type LevelFilter = "all" | Difficulty;
type StatusFilter = "all" | "unsolved" | "solved";

interface FlatProblem {
  problem: Problem;
  topic: TopicSection;
  haystack: string;
}

const ALL_FLAT: readonly FlatProblem[] = CODING_TOPICS.flatMap((topic) =>
  topic.problems.map((problem) => ({
    problem,
    topic,
    haystack: `${problem.title} ${topic.title}`.toLowerCase(),
  })),
);

function parseLevel(raw: string | null): LevelFilter {
  if (!raw) return "all";
  const value = raw.trim().toLowerCase();
  if (value === "easy") return "Easy";
  if (value === "medium") return "Medium";
  if (value === "hard") return "Hard";
  return "all";
}

function parseStatus(raw: string | null): StatusFilter {
  if (!raw) return "all";
  const value = raw.trim().toLowerCase();
  if (value === "solved") return "solved";
  if (
    value === "unsolved" ||
    value === "not-solved" ||
    value === "not_solved" ||
    value === "todo"
  ) {
    return "unsolved";
  }
  return "all";
}

function hostLabel(url?: string): string {
  if (!url) return "";
  if (url.includes("leetcode.com")) return "LeetCode";
  if (url.includes("geeksforgeeks.org")) return "GeeksforGeeks";
  return "External";
}

const Level = ({ level }: { level: Difficulty }) => (
  <span className={`st-level ${level.toLowerCase()}`}>{level}</span>
);

function ProblemRow({
  problem,
  inputId,
  solved,
  topicName,
}: {
  problem: Problem;
  inputId: string;
  solved: boolean;
  topicName?: string;
}) {
  const host = hostLabel(problem.link);
  const metaParts = [topicName, host].filter(Boolean);

  return (
    <li className={`st-row${solved ? " st-coding-row-solved" : ""}`}>
      <div className="st-check st-coding-row-check">
        <input
          id={inputId}
          type="checkbox"
          checked={solved}
          onChange={() => toggleSolved(problem.id)}
        />
        <label htmlFor={inputId} className="st-row-main st-coding-row-label">
          <span className="st-row-t">{problem.title}</span>
          <span className="st-small">
            <Level level={problem.difficulty} /> {metaParts.join(" · ")}
          </span>
        </label>
      </div>
      {problem.link && (
        <a
          href={problem.link}
          target="_blank"
          rel="noopener noreferrer"
          className="st-open"
          aria-label={`Open ${problem.title}${host ? ` on ${host}` : ""} in a new tab`}
        >
          Open <ExternalLink aria-hidden="true" />
        </a>
      )}
    </li>
  );
}

function LockedProblemRow({ problem, topicName }: { problem: Problem; topicName: string }) {
  return (
    <li className="st-row st-coding-locked">
      <span className="st-coding-lock-ico" aria-hidden="true">
        <Lock />
      </span>
      <span className="st-row-main">
        <span className="st-row-t">{problem.title}</span>
        <span className="st-small">
          <Level level={problem.difficulty} /> {topicName}
        </span>
      </span>
      <Link to="/full/coding" className="st-tag lock">
        With a pass
      </Link>
    </li>
  );
}

function TopicDetails({ defaultOpen, children }: { defaultOpen: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (defaultOpen && ref.current) ref.current.open = true;
  }, [defaultOpen]);
  return (
    <details ref={ref} className="st-details">
      {children}
    </details>
  );
}

export function CodingQuestions() {
  const passes = usePasses();
  const [params, setParams] = useSearchParams();
  const state = useStudy();
  const hasPass = opensCoding(state);

  const paramCompany = params.get("company") ?? undefined;
  // A link can name a company. Otherwise this is the student's own.
  const linked = getCompany(paramCompany) ?? null;
  const company = linked ?? targetCompany(state);

  useEffect(() => {
    if (linked) rememberTarget(linked.id);
  }, [linked]);

  const urlQ = params.get("q") ?? "";
  const level = parseLevel(params.get("level") ?? params.get("d"));
  const status = parseStatus(params.get("status") ?? params.get("s"));

  const [qInput, setQInput] = useState(urlQ);
  const writtenQs = useRef<string[]>([]);
  const levelsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const idx = writtenQs.current.indexOf(urlQ);
    if (idx !== -1) {
      writtenQs.current.splice(0, idx + 1);
      return;
    }
    writtenQs.current = [];
    setQInput(urlQ);
  }, [urlQ]);

  const updateFilter = (patch: { q?: string; level?: LevelFilter; status?: StatusFilter }) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        // Older links used short names. Carry them over once, so clearing a filter clears it.
        for (const [old, now] of [
          ["d", "level"],
          ["s", "status"],
        ]) {
          const value = next.get(old);
          if (value && !next.has(now)) next.set(now, value);
          next.delete(old);
        }
        if (patch.q !== undefined) {
          if (patch.q) next.set("q", patch.q);
          else next.delete("q");
        }
        if (patch.level !== undefined) {
          if (patch.level !== "all") next.set("level", patch.level.toLowerCase());
          else next.delete("level");
        }
        if (patch.status !== undefined) {
          if (patch.status !== "all") next.set("status", patch.status);
          else next.delete("status");
        }
        return next;
      },
      { replace: true },
    );
  };

  const handleSearchChange = (value: string) => {
    if (value !== urlQ) writtenQs.current.push(value);
    setQInput(value);
    updateFilter({ q: value });
  };

  const clearFilters = () => {
    if (urlQ !== "") writtenQs.current.push("");
    setQInput("");
    updateFilter({ q: "", level: "all", status: "all" });
  };

  const solvedSet = useMemo(() => new Set(state.solved), [state.solved]);
  const isOpen = (id: string) => hasPass || FREE_IDS.has(id);

  const progress = useMemo(() => codingProgress(state.solved, hasPass), [state.solved, hasPass]);

  const levelStats = useMemo(
    () =>
      DIFFICULTIES.map(
        (d) =>
          progress.levels.find((item) => item.level === d) ?? { level: d, total: 0, solved: 0 },
      ),
    [progress.levels],
  );

  const lockedTotal = TOTAL_PROBLEMS - progress.total;

  const query = qInput.trim().toLowerCase();
  const isFiltered = query.length > 0 || level !== "all" || status !== "all";

  const [shown, setShown] = useState(PAGE_SIZE);
  useEffect(() => {
    setShown(PAGE_SIZE);
  }, [query, level, status]);

  // Everything the words find. The buttons then narrow it, and count what each would leave.
  const found = useMemo(() => {
    const terms = query.split(/\s+/).filter(Boolean);
    return ALL_FLAT.filter((item) => terms.every((term) => item.haystack.includes(term))).map(
      (item) => {
        const open = hasPass || FREE_IDS.has(item.problem.id);
        return { ...item, open, solved: open && solvedSet.has(item.problem.id) };
      },
    );
  }, [query, hasPass, solvedSet]);
  const narrow = (l: LevelFilter, s: StatusFilter) =>
    found.filter(
      (x) =>
        (l === "all" || x.problem.difficulty === l) &&
        (s === "all" || x.solved === (s === "solved")),
    );
  const matches = narrow(level, status);
  // The ones they can open come first.
  const allMatches = isFiltered
    ? [...matches.filter((x) => x.open), ...matches.filter((x) => !x.open)]
    : [];

  const visibleMatches = allMatches.slice(0, shown);
  const hasMoreMatches = visibleMatches.length < allMatches.length;

  const matchCountLabel = `${allMatches.length} of ${ALL_FLAT.length} questions`;

  const picks = useMemo(() => (company ? companyPool(company.id) : []), [company]);
  const openPicks = picks.filter(({ p }) => isOpen(p.id));
  const lockedPicks = picks.length - openPicks.length;

  const returnPath = params.toString()
    ? `/coding-questions?${params.toString()}`
    : "/coding-questions";

  // Their company's picks come first, then the rest of the sheet.
  const nextPick = picks.find(({ p }) => isOpen(p.id) && !solvedSet.has(p.id));
  const nextItem = nextPick ? { topic: nextPick.t, problem: nextPick.p } : progress.next;
  const today = todayISO();
  const codedToday =
    !!company &&
    state.planDone.includes(today) &&
    buildPlan(company, state.ratings ?? defaultRatings(), state.planStart, planEnd(state)).find(
      (d) => d.date === today,
    )?.skill === "coding";
  const nextHost = nextItem ? hostLabel(nextItem.problem.link) : "";

  return (
    <Page
      title="Placement Coding Questions by Company and Topic"
      description="Coding practice problems for Infosys, TCS, Accenture, Capgemini and more, by company and topic, linked to public problem pages. 50 free, the full set with a pass."
      wide
    >
      <PageHeader
        back={
          state.user && state.setupDone ? { to: "/practice/coding", label: "Coding" } : undefined
        }
        art={<SkillArt skill="coding" />}
        tone="coding"
        title="Coding questions"
        sub={
          hasPass
            ? `All ${TOTAL_PROBLEMS} practice questions across ${CODING_TOPICS.length} topics, linked to public problem pages.`
            : `${FREE_COUNT} free practice questions across ${CODING_TOPICS.length} topics. A pass opens ${lockedTotal} more (${TOTAL_PROBLEMS} total).`
        }
      />

      {/* Top card: solved ring, Easy/Medium/Hard breakdown, and Up next */}
      <section className="st-coding-top-wrap" aria-label="Coding progress and next question">
        <div className="st-card st-coding-top">
          <div className="st-coding-prog">
            <div className="st-coding-prog-body">
              <Ring
                value={progress.solved}
                max={progress.total}
                display={`${progress.solved}`}
                sub={`of ${progress.total}`}
                label="Coding questions solved"
                valueText={`${progress.solved} of ${progress.total} solved`}
                tone={progress.total > 0 && progress.solved >= progress.total ? "good" : "main"}
              />
              <ul className="st-coding-levels" aria-label="Solved by difficulty">
                {levelStats.map((item) => (
                  <li key={item.level} className="st-coding-level">
                    <div className="st-coding-level-head">
                      <span className="st-coding-level-name">{item.level}</span>
                      <span className="st-coding-level-val">
                        {item.total ? `${item.solved} / ${item.total}` : "With a pass"}
                      </span>
                    </div>
                    {item.total > 0 && (
                      <ScoreBar
                        value={item.solved}
                        max={item.total}
                        label={`${item.level}: ${item.solved} of ${item.total} solved`}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {!state.user && (
              <p className="st-small st-coding-sync-note">
                Saved on this device.{" "}
                <Link to={`/login?return_to=${encodeURIComponent(returnPath)}`} className="st-link">
                  Sign in
                </Link>{" "}
                to keep progress.
              </p>
            )}
          </div>

          <div className="st-coding-next">
            {nextItem ? (
              <>
                <div className="st-coding-next-head">
                  <h2 className="st-coding-kicker">
                    {nextPick && company ? `Up next for ${company.name}` : "Up next"}
                  </h2>
                  <p id="coding-next-title" className="st-coding-next-title">
                    {nextItem.problem.title}
                  </p>
                  <p className="st-small">
                    {[nextItem.topic.title, nextItem.problem.difficulty, nextHost]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="st-actions">
                  {nextItem.problem.link && (
                    <a
                      href={nextItem.problem.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="st-btn main"
                      aria-describedby="coding-next-title"
                    >
                      Open question <ExternalLink aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    className="st-btn"
                    onClick={() => toggleSolved(nextItem.problem.id)}
                  >
                    <Check aria-hidden="true" />
                    Mark solved
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="st-coding-next-head">
                  <h2 className="st-coding-kicker">Up next</h2>
                  <p className="st-coding-next-title st-coding-all-done">
                    <CheckCircle2 aria-hidden="true" />
                    {hasPass
                      ? `All ${progress.total} questions solved`
                      : `All ${progress.total} free questions solved`}
                  </p>
                  <p className="st-small">
                    {hasPass
                      ? "You have solved every question in the sheet. Pick any topic below to revise."
                      : `You have solved every free question. A pass opens ${lockedTotal} more across all ${CODING_TOPICS.length} topics.`}
                  </p>
                </div>
                {!hasPass && (
                  <div className="st-actions">
                    <Link to="/full/coding" className="st-btn">
                      See what is included
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {codedToday ? (
        <div className="st-note st-split" role="status">
          <span>Today’s coding task is done.</span>
          <Link to="/today" className="st-action-link">
            Back to Home
          </Link>
        </div>
      ) : (
        state.user && (
          <Link to="/everyday-india-coding" className="st-hub-card">
            <span className="st-tile st-tile-coding st-tile-md" aria-hidden="true">
              <Terminal />
            </span>
            <span className="st-row-main">
              <span className="st-row-t">Write and run code here instead</span>
              <span className="st-small">
                50 original questions in a built-in editor. Passing the tests counts as today’s
                coding practice.
              </span>
            </span>
          </Link>
        )
      )}

      <form
        className="st-coding-tools"
        role="search"
        aria-label="Coding questions"
        onSubmit={(e) => e.preventDefault()}
      >
        <SearchBox
          value={qInput}
          onChange={handleSearchChange}
          label="Search coding questions"
          placeholder="Title or topic, like Two Sum"
        />
        <div className="st-coding-filters">
          <div ref={levelsRef} role="group" aria-label="Difficulty">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                type="button"
                className={`st-pill st-coding-dot ${d.toLowerCase()}`}
                aria-pressed={level === d}
                onClick={() => updateFilter({ level: level === d ? "all" : d })}
              >
                {d} <small>{narrow(d, status).length}</small>
              </button>
            ))}
          </div>
          <div role="group" aria-label="Progress">
            {STATUSES.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="st-pill"
                aria-pressed={status === id}
                onClick={() => updateFilter({ status: status === id ? "all" : id })}
              >
                {status === id && <Check aria-hidden="true" />}
                {label} <small>{narrow(level, id).length}</small>
              </button>
            ))}
          </div>
          {(level !== "all" || status !== "all") && (
            <button
              type="button"
              className="st-link st-small st-pill-clear"
              onClick={() => {
                updateFilter({ level: "all", status: "all" });
                levelsRef.current?.querySelector("button")?.focus();
              }}
            >
              Clear all
            </button>
          )}
          {/* Always here, so the first count is read out too. */}
          <p className="st-small st-coding-count" role="status">
            {isFiltered ? matchCountLabel : ""}
          </p>
        </div>
      </form>

      {isFiltered ? (
        <section className="st-coding-results" aria-label="Filtered coding questions">
          {allMatches.length === 0 ? (
            <div className="st-card quiet st-coding-empty st-stack">
              <div className="st-tight">
                <h2>No matching questions</h2>
                <p className="st-small">Try another title or topic, or take a filter off.</p>
              </div>
              <div>
                <button type="button" className="st-btn" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            </div>
          ) : (
            <>
              <ul className="st-list st-coding-list-tight">
                {visibleMatches.map(({ problem, topic, open, solved }) =>
                  open ? (
                    <ProblemRow
                      key={problem.id}
                      problem={problem}
                      inputId={`match-${problem.id}`}
                      solved={solved}
                      topicName={topic.title}
                    />
                  ) : (
                    <LockedProblemRow key={problem.id} problem={problem} topicName={topic.title} />
                  ),
                )}
              </ul>

              {hasMoreMatches && (
                <div className="st-coding-more">
                  <p className="st-small">
                    Showing {visibleMatches.length} of {allMatches.length} questions
                  </p>
                  <button
                    type="button"
                    className="st-btn"
                    onClick={() => setShown((n) => n + PAGE_SIZE)}
                  >
                    Show more
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <>
          {company && picks.length > 0 && (
            <section className="st-stack" aria-labelledby="company-picks-h">
              <div className="st-split">
                <div className="st-tight">
                  <h2 id="company-picks-h">Practice picks for {company.name}</h2>
                  <p className="st-small">
                    Common topics reported for {company.name}. For practice, not past papers.
                  </p>
                </div>
                <Link to="/coding-questions" className="st-action-link">
                  Show all topics only
                </Link>
              </div>

              {openPicks.length > 0 ? (
                <Short items={openPicks} n={6} what="picks" first={({ p }) => !solvedSet.has(p.id)}>
                  {(shown) => (
                    <ul className="st-list st-coding-list-tight">
                      {shown.map(({ p, t }) => (
                        <ProblemRow
                          key={p.id}
                          problem={p}
                          inputId={`pick-${p.id}`}
                          solved={solvedSet.has(p.id)}
                          topicName={t.title}
                        />
                      ))}
                    </ul>
                  )}
                </Short>
              ) : (
                <p className="st-small">No free practice picks for this company yet.</p>
              )}

              {lockedPicks > 0 && (
                <p className="st-note">
                  {lockedPicks} more {company.name} practice{" "}
                  {lockedPicks === 1 ? "question opens" : "questions open"} with a pass.{" "}
                  <Link to="/full/coding" className="st-link">
                    See what is included
                  </Link>
                </p>
              )}
            </section>
          )}

          <section className="st-coding-topics-wrap" aria-labelledby="topics-h">
            <h2 id="topics-h">All topics</h2>
            {CODING_TOPICS.length === 0 ? (
              <p className="st-sub st-coding-topic-note">
                No coding topics are available right now.
              </p>
            ) : (
              <Short items={CODING_TOPICS} n={8} what="topics">
                {(shownTopics) => (
                  <ul className="st-list">
                    {shownTopics.map((topic) => {
                      const openProblems = topic.problems.filter((p) => isOpen(p.id));
                      const lockedCount = topic.problems.length - openProblems.length;
                      const topicSolved = openProblems.filter((p) => solvedSet.has(p.id)).length;

                      return (
                        <li key={topic.id}>
                          <TopicDetails defaultOpen={false}>
                            <summary className="st-coding-topic-sum">
                              <ChevronRight aria-hidden="true" />
                              <span className="st-row-main">
                                <span className="st-row-t">{topic.title}</span>
                                <span className="st-small">
                                  {lockedCount > 0
                                    ? `${openProblems.length} free · ${lockedCount} more with a pass`
                                    : `${openProblems.length} questions`}
                                </span>
                              </span>
                              <span className="st-coding-topic-meter">
                                <span className="st-coding-topic-count">
                                  {topicSolved} / {openProblems.length}
                                </span>
                                <ScoreBar
                                  value={topicSolved}
                                  max={openProblems.length}
                                  label={`${topic.title}: ${topicSolved} of ${openProblems.length} solved`}
                                />
                              </span>
                            </summary>

                            {openProblems.length > 0 && (
                              <ul className="st-list st-coding-list-tight">
                                {openProblems.map((problem) => (
                                  <ProblemRow
                                    key={problem.id}
                                    problem={problem}
                                    inputId={`topic-${problem.id}`}
                                    solved={solvedSet.has(problem.id)}
                                  />
                                ))}
                              </ul>
                            )}

                            {lockedCount > 0 && (
                              <p className="st-note st-coding-topic-note">
                                {lockedCount} more {lockedCount === 1 ? "question" : "questions"} in{" "}
                                {topic.title} with a pass.{" "}
                                <Link to="/full/coding" className="st-link">
                                  See what is included
                                </Link>
                              </p>
                            )}
                          </TopicDetails>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Short>
            )}
          </section>
        </>
      )}

      {!hasPass && (
        <section className="st-card quiet st-stack" aria-labelledby="coding-pass-h">
          <div className="st-tight">
            <h2 id="coding-pass-h">Open all {TOTAL_PROBLEMS} coding questions</h2>
            <p className="st-sub">
              A pass opens the other {lockedTotal} questions across all {CODING_TOPICS.length}{" "}
              topics, from ₹{passes.drive.price}.
            </p>
          </div>
          <div className="st-actions">
            <Link to="/full/coding" className="st-btn">
              See what is included
            </Link>
            <Link to="/pass" className="st-btn">
              View passes
            </Link>
          </div>
        </section>
      )}
    </Page>
  );
}
