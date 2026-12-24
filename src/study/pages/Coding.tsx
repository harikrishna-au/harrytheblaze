import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Lock,
  Search,
  Terminal,
  X,
} from "lucide-react";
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
import { defaultRatings, planEnd, targetCompany, toggleSolved, useStudy } from "../store";
import { usePasses } from "../pricing";
import { Page, PageHeader, Ring, ScoreBar } from "../ui";
import "../coding.css";

const DIFFICULTIES: readonly Difficulty[] = ["Easy", "Medium", "Hard"];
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
  const hasPass = Boolean(state.pass);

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
  const searchInputRef = useRef<HTMLInputElement>(null);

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

  const clearSearch = () => {
    handleSearchChange("");
    searchInputRef.current?.focus();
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

  const allMatches = useMemo(() => {
    if (!isFiltered) return [];
    const terms = query ? query.split(/\s+/).filter(Boolean) : [];
    const openMatches: Array<FlatProblem & { open: boolean; solved: boolean }> = [];
    const lockedMatches: Array<FlatProblem & { open: boolean; solved: boolean }> = [];

    for (const item of ALL_FLAT) {
      if (terms.length > 0) {
        const matchesQuery =
          item.haystack.includes(query) || terms.every((term) => item.haystack.includes(term));
        if (!matchesQuery) continue;
      }
      if (level !== "all" && item.problem.difficulty !== level) continue;

      const open = hasPass || FREE_IDS.has(item.problem.id);
      const solved = open && solvedSet.has(item.problem.id);

      if (status === "solved" && !solved) continue;
      if (status === "unsolved" && solved) continue;

      const entry = { ...item, open, solved };
      if (open) openMatches.push(entry);
      else lockedMatches.push(entry);
    }

    return [...openMatches, ...lockedMatches];
  }, [isFiltered, query, level, status, hasPass, solvedSet]);

  const visibleMatches = useMemo(() => allMatches.slice(0, shown), [allMatches, shown]);
  const hasMoreMatches = visibleMatches.length < allMatches.length;

  const matchCountLabel = `${allMatches.length} ${allMatches.length === 1 ? "question" : "questions"}`;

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

      {/* Tools row: search, difficulty, status */}
      <div className="st-coding-tools-wrap">
        <form
          className="st-coding-tools"
          role="search"
          aria-label="Filter coding questions"
          onSubmit={(e) => e.preventDefault()}
        >
          <div className="st-field st-coding-search-field">
            <label htmlFor="coding-q">Search</label>
            <div className="st-coding-search-box">
              <Search className="st-coding-search-ico" aria-hidden="true" />
              <input
                ref={searchInputRef}
                id="coding-q"
                name="q"
                type="search"
                className="st-input st-coding-search-input"
                placeholder="Title or topic, e.g. Two Sum"
                value={qInput}
                onChange={(e) => handleSearchChange(e.target.value)}
                autoComplete="off"
              />
              {qInput.length > 0 && (
                <button
                  type="button"
                  className="st-coding-clear-btn"
                  aria-label="Clear search"
                  onClick={clearSearch}
                >
                  <X aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="st-field st-coding-filter-field">
            <label htmlFor="coding-level">Difficulty</label>
            <div className="st-coding-select-wrap">
              <select
                id="coding-level"
                name="level"
                className="st-input st-coding-select"
                value={level}
                onChange={(e) => updateFilter({ level: parseLevel(e.target.value) })}
              >
                <option value="all">All</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
              <ChevronDown className="st-coding-select-ico" aria-hidden="true" />
            </div>
          </div>

          <div className="st-field st-coding-filter-field">
            <label htmlFor="coding-status">Status</label>
            <div className="st-coding-select-wrap">
              <select
                id="coding-status"
                name="status"
                className="st-input st-coding-select"
                value={status}
                onChange={(e) => updateFilter({ status: parseStatus(e.target.value) })}
              >
                <option value="all">All</option>
                <option value="unsolved">Not solved</option>
                <option value="solved">Solved</option>
              </select>
              <ChevronDown className="st-coding-select-ico" aria-hidden="true" />
            </div>
          </div>
        </form>

        <div className={`st-coding-status-bar${isFiltered ? " active" : ""}`}>
          <p
            className="st-small st-coding-count"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {isFiltered ? matchCountLabel : ""}
          </p>
          {isFiltered && allMatches.length > 0 && (
            <button type="button" className="st-link st-coding-clear-link" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {isFiltered ? (
        <section className="st-coding-results" aria-label="Filtered coding questions">
          {allMatches.length === 0 ? (
            <div className="st-card quiet st-coding-empty st-stack">
              <div className="st-tight">
                <h2>No matching questions</h2>
                <p className="st-small">
                  No coding questions match your current search and filters.
                </p>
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
                <ul className="st-list st-coding-list-tight">
                  {openPicks.map(({ p, t }) => (
                    <ProblemRow
                      key={p.id}
                      problem={p}
                      inputId={`pick-${p.id}`}
                      solved={solvedSet.has(p.id)}
                      topicName={t.title}
                    />
                  ))}
                </ul>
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
              <ul className="st-list">
                {CODING_TOPICS.map((topic, idx) => {
                  const openProblems = topic.problems.filter((p) => isOpen(p.id));
                  const lockedCount = topic.problems.length - openProblems.length;
                  const topicSolved = openProblems.filter((p) => solvedSet.has(p.id)).length;

                  return (
                    <li key={topic.id}>
                      <TopicDetails defaultOpen={!company && idx === 0}>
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
