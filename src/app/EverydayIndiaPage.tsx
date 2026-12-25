import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  FileText,
  History,
  Loader2,
  Terminal,
} from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import SEO from "@/components/SEO";
import BuntyClip from "@/components/BuntyClip";
import BuntyStatus from "@/components/BuntyStatus";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import ProblemPanel from "@/arena/components/session/ProblemPanel";
import EditorPanel, { type SupportedLanguage } from "@/arena/components/session/EditorPanel";
import ResultsPanel, { type ExecuteResult } from "@/arena/components/session/ResultsPanel";
import { API_ENDPOINTS } from "@/arena/lib/api";
import { track } from "@/lib/analytics";
import { trackMetaCustom } from "@/lib/meta-pixel";
import type { Difficulty } from "@/pages/coding-questions/data";
import AppShell from "./AppShell";
import { recordLabSolve } from "@/study/store";
import { missingFunction, openingCode } from "./practiceCode";
import { Short } from "@/study/Short";
import { ProblemFilters, ProblemTable, type CatalogRow } from "./ProblemCatalog";

type Language = SupportedLanguage;
type Summary = {
  id: string;
  position: number;
  title: string;
  difficulty: string;
  category: string;
};
type Question = Summary & {
  description: string;
  constraints: string[];
  hints: string[];
  examples: { input: string; output: string }[];
  starter_code: Record<Language, string>;
};
type Progress = {
  question_id: string;
  attempts: number;
  solved: boolean;
  last_submitted_at: string;
};
type Submission = {
  id: string;
  language: Language;
  passed: number;
  total_tests: number;
  source_code: string | null;
  submitted_at: string;
};

const storageKey = (id: string, lang: Language) => `everyday-india:${id}:${lang}`;

export default function EverydayIndiaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { getToken } = useAuth();
  const [questions, setQuestions] = useState<Summary[]>([]);
  const [progressById, setProgressById] = useState<Record<string, Progress>>({});
  const [loadingList, setLoadingList] = useState(true);
  const [question, setQuestion] = useState<Question | null>(null);
  const [language, setLanguage] = useState<Language>("javascript");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<ExecuteResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [celebrating, setCelebrating] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<Submission[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [questionRetry, setQuestionRetry] = useState(0);
  const [isWide, setIsWide] = useState(() =>
    typeof window === "undefined" ? true : window.innerWidth >= 900,
  );
  const [mobileTab, setMobileTab] = useState<"problem" | "code" | "results">("problem");

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const onChange = () => setIsWide(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!isWide && mobileTab === "code") {
      const idRaf = requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
      return () => cancelAnimationFrame(idRaf);
    }
  }, [isWide, mobileTab]);

  const getJson = useCallback(
    async (url: string, options?: RequestInit, timeoutMs = 45_000) => {
      const token = await getToken({ skipCache: true });
      if (!token) throw new Error("Please sign in again.");
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(url, {
          ...options,
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...options?.headers,
          },
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok)
          throw new Error(payload.error || payload.message || "Could not reach practice server");
        return payload;
      } catch (err) {
        if (controller.signal.aborted) {
          throw new Error(
            options?.method === "POST"
              ? "The submission took too long. Your code is safe. Check Submissions before trying again."
              : "The practice server took too long. Please try again.",
          );
        }
        throw err;
      } finally {
        window.clearTimeout(timeout);
      }
    },
    [getToken],
  );

  useEffect(() => {
    if (id) return;
    let live = true;
    setError("");
    getJson(API_ENDPOINTS.PRACTICE)
      .then((payload) => {
        if (live) {
          setQuestions(payload.questions);
          track("coding_list_loaded", {
            set: "everyday-india-50",
            count: payload.questions.length,
          });
          setProgressById(
            Object.fromEntries(
              ((payload.progress ?? []) as Progress[]).map((item) => [item.question_id, item]),
            ),
          );
        }
      })
      .catch((err) => {
        if (live) setError(err.message);
      })
      .finally(() => {
        if (live) setLoadingList(false);
      });
    return () => {
      live = false;
    };
  }, [getJson, id]);

  useEffect(() => {
    if (!id) {
      setQuestion(null);
      return;
    }
    let live = true;
    setQuestion(null);
    setError("");
    setResult(null);
    setCelebrating(false);
    setHistoryOpen(false);
    setMobileTab("problem");
    getJson(`${API_ENDPOINTS.PRACTICE}/${encodeURIComponent(id)}`)
      .then((payload) => {
        if (live) {
          setQuestion(payload.question);
          track("coding_problem_loaded", { set: "everyday-india-50", question_id: id });
          if (payload.progress)
            setProgressById((current) => ({ ...current, [id]: payload.progress }));
        }
      })
      .catch((err) => {
        if (live) setError(err.message);
      });
    return () => {
      live = false;
    };
  }, [getJson, id, questionRetry]);

  useEffect(() => {
    if (!question) return;
    try {
      setCode(
        openingCode(
          localStorage.getItem(storageKey(question.id, language)),
          question.starter_code[language],
          language,
        ),
      );
    } catch {
      setCode(question.starter_code[language]);
    }
    setResult(null);
  }, [question, language]);

  const updateCode = useCallback(
    (value: string) => {
      setCode(value);
      if (question) {
        try {
          localStorage.setItem(storageKey(question.id, language), value);
        } catch {
          /* storage can be unavailable */
        }
      }
    },
    [question, language],
  );

  const openHistory = async () => {
    if (!question) return;
    setHistoryOpen(true);
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const payload = await getJson(`${API_ENDPOINTS.PRACTICE}/${question.id}/submissions`);
      setHistory(payload.submissions);
      getJson(`${API_ENDPOINTS.PRACTICE}/${question.id}`)
        .then((latest) => {
          if (latest.progress)
            setProgressById((current) => ({ ...current, [question.id]: latest.progress }));
        })
        .catch(() => {
          /* Submission history is still useful if progress refresh fails. */
        });
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : "Could not load submissions");
    } finally {
      setHistoryLoading(false);
    }
  };

  const execute = async (visibleOnly: boolean) => {
    if (!question || busy) return;
    const missing = missingFunction(code, question.starter_code[language]);
    if (missing) {
      toast.error(`Name your function ${missing}. The tests call it by that name.`);
      return;
    }
    const wasSolved = progressById[question.id]?.solved ?? false;
    setBusy(true);
    setError("");
    setResult(null);
    if (!isWide) setMobileTab("results");
    try {
      const payload = await getJson(
        `${API_ENDPOINTS.PRACTICE}/${question.id}/execute`,
        {
          method: "POST",
          body: JSON.stringify({ code, language, visibleOnly }),
        },
        75_000,
      );
      const execResult: ExecuteResult = payload.results;
      setResult(execResult);
      track(visibleOnly ? "coding_run" : "coding_submit", {
        set: "everyday-india-50",
        question_id: question.id,
        language,
        passed: execResult.passed,
        total: execResult.totalTests,
      });
      if (!visibleOnly && payload.progress) {
        setProgressById((current) => ({ ...current, [question.id]: payload.progress }));
        if (execResult.totalTests > 0 && execResult.passed === execResult.totalTests)
          recordLabSolve(question.id);
        if (!wasSolved && payload.progress.solved && execResult.totalTests > 0) {
          track("question_done", { set: "everyday-india-50", question_id: question.id });
          trackMetaCustom("CodingProblemSolved", { set: "everyday-india-50" });
        }
      }
      if (execResult.compilationError) {
        toast.error("Compilation error");
      } else if (execResult.totalTests > 0 && execResult.passed === execResult.totalTests) {
        toast.success(
          `${visibleOnly ? "Run" : "Submit"}: ${execResult.passed}/${execResult.totalTests} passed!`,
        );
        if (!visibleOnly) {
          setCelebrating(true);
        }
      } else {
        toast.error(`${execResult.passed}/${execResult.totalTests} test cases passed`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Execution failed";
      setResult({
        totalTests: 0,
        passed: 0,
        failed: 0,
        results: [],
        compilationError: null,
        overallRuntime: 0,
        serviceError: message,
      });
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  const search = params.get("q") ?? "";
  const topics = useMemo(
    () =>
      [...new Set(questions.map((item) => item.category))].map((title) => ({ id: title, title })),
    [questions],
  );
  const rawTopic = params.get("topic") ?? "all";
  const topic = topics.some((item) => item.id === rawTopic) ? rawTopic : "all";
  const rawDifficulty = params.get("d") ?? "All";
  const difficulty = (
    ["Easy", "Medium", "Hard"].includes(rawDifficulty) ? rawDifficulty : "All"
  ) as "All" | Difficulty;
  const setFilter = (key: string, value: string, defaultValue: string) => {
    const next = new URLSearchParams(params);
    if (!value || value === defaultValue) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };
  const filteredRows: CatalogRow[] = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return questions
      .filter(
        (item) =>
          (topic === "all" || item.category === topic) &&
          (difficulty === "All" || item.difficulty.toLowerCase() === difficulty.toLowerCase()) &&
          (!needle ||
            item.title.toLowerCase().includes(needle) ||
            item.category.toLowerCase().includes(needle)),
      )
      .map((item) => ({
        done: progressById[item.id]?.solved ?? false,
        id: item.id,
        title: item.title,
        topic: item.category,
        source: progressById[item.id]?.attempts
          ? `${progressById[item.id].attempts} submission${progressById[item.id].attempts === 1 ? "" : "s"}`
          : "In-site editor",
        difficulty: (item.difficulty[0].toUpperCase() + item.difficulty.slice(1)) as Difficulty,
        href: `/everyday-india-coding/${item.id}`,
        status: progressById[item.id]?.solved ? (
          <span
            className="ws-tick"
            data-on="true"
            role="img"
            aria-label={`Problem ${item.position} solved`}
          >
            <Check strokeWidth={3} aria-hidden />
          </span>
        ) : (
          <span className="ws-faint" aria-label={`Problem ${item.position}`}>
            {String(item.position).padStart(2, "0")}
          </span>
        ),
      }));
  }, [questions, progressById, topic, difficulty, search]);

  if (!id) {
    return (
      <AppShell>
        <SEO
          title="Everyday India Coding 50 | you’re selected"
          description="Fifty coding challenges based on familiar daily situations."
        />
        <div className="ws-page">
          <p className="ws-sub">
            <Link className="ws-link" to="/coding-questions">
              Coding questions
            </Link>{" "}
            / Everyday India Coding 50
          </p>
          <h1 className="ws-h1">Everyday India Coding 50</h1>
          <p className="ws-sub">
            A separate set of 50 coding challenges. Run the visible example, then submit to check
            all test cases.
          </p>
          {error && questions.length > 0 && (
            <p role="alert" className="ws-empty">
              {error}
            </p>
          )}
          {loadingList && questions.length === 0 ? (
            <BuntyStatus
              state="loading"
              title="Loading your questions"
              description="Bunty is getting the practice set ready."
            />
          ) : error && questions.length === 0 ? (
            <BuntyStatus
              state="error"
              title="Questions did not load"
              description={error}
              action={
                <button type="button" onClick={() => window.location.reload()} className="ws-btn">
                  Try again
                </button>
              }
            />
          ) : (
            <>
              <div className="ws-bar-top">
                <span>
                  <b>{Object.values(progressById).filter((item) => item.solved).length}</b> solved
                  of {questions.length} questions
                </span>
              </div>
              <ProblemFilters
                query={search}
                onQueryChange={(value) => setFilter("q", value, "")}
                topic={topic}
                onTopicChange={(value) => setFilter("topic", value, "all")}
                topics={topics}
                difficulty={difficulty}
                onDifficultyChange={(value) => setFilter("d", value, "All")}
              />
              <Short
                items={filteredRows}
                n={10}
                what="questions"
                first={(row) => !progressById[row.id]?.solved}
              >
                {(rows) => (
                  <ProblemTable
                    label="Everyday India coding problems"
                    firstColumnLabel="Number"
                    rows={rows}
                    emptyMessage={
                      loadingList
                        ? "Loading questions…"
                        : error
                          ? "Questions could not be loaded."
                          : questions.length === 0
                            ? "No practice questions are available yet."
                            : "No questions match these filters. Clear a filter or change the search."
                    }
                  />
                )}
              </Short>
            </>
          )}
        </div>
      </AppShell>
    );
  }

  if (!question) {
    return (
      <AppShell>
        <SEO
          title="Everyday India Coding 50 | you’re selected"
          description="Fifty coding challenges based on familiar daily situations."
        />
        <div className="flex min-h-[calc(100dvh-112px)] flex-col items-center justify-center px-4 text-center">
          {error ? (
            <BuntyStatus
              state="error"
              title="Challenge did not load"
              description={error}
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    className="ws-btn primary"
                    onClick={() => setQuestionRetry((attempt) => attempt + 1)}
                  >
                    Try again
                  </button>
                  <Link to="/everyday-india-coding" className="ws-btn">
                    <ArrowLeft className="h-3.5 w-3.5" /> Back to all 50
                  </Link>
                </div>
              }
            />
          ) : (
            <BuntyStatus
              state="loading"
              title="Loading your challenge"
              description="Bunty is getting the editor ready."
            />
          )}
        </div>
      </AppShell>
    );
  }

  const diffLabel = question.difficulty[0].toUpperCase() + question.difficulty.slice(1);
  const progress = progressById[question.id];
  const nextId =
    question.position < 50 ? `EIC-${String(question.position + 1).padStart(2, "0")}` : null;

  return (
    <AppShell>
      <SEO
        title={`${question.title} | Everyday India Coding 50`}
        description="Fifty coding challenges based on familiar daily situations."
      />
      <div className="flex flex-col bg-[var(--surface)] border-b border-[var(--line)]">
        {/* ── Sub-header inside the global shell ── */}
        <div className="flex items-center justify-between gap-3 px-4 h-12 border-b border-[var(--line)] bg-[var(--surface)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/everyday-india-coding"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] ws-link shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All 50</span>
            </Link>
            <span className="inline-flex sm:hidden items-center gap-1.5 text-xs">
              <span className="font-mono font-bold text-[var(--agni-text)]">
                #{question.position}
              </span>
              <span className={`ws-diff ${diffLabel}`}>{question.difficulty}</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-2.5 text-xs">
              <span className="px-2 py-0.5 font-semibold border border-[var(--line)] bg-[var(--ground)] text-[var(--agni-text)]">
                Coding practice lab
              </span>
              <span className={`ws-diff ${diffLabel}`}>{question.difficulty}</span>
              <span className="text-[var(--ink-3)] truncate max-w-[200px]">
                {question.category}
              </span>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-[var(--ink)] truncate max-w-[38vw]">
            <span className="font-mono text-[var(--agni-text)]">#{question.position}</span>
            <span className="truncate">{question.title}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0 text-xs font-semibold">
            {progress?.solved && (
              <span className="inline-flex items-center gap-1 text-[var(--agni-text)]">
                <Check className="h-3.5 w-3.5" /> Solved
              </span>
            )}
            <button
              type="button"
              className="ws-link inline-flex items-center gap-1.5"
              onClick={openHistory}
            >
              <History className="h-3.5 w-3.5" /> Submissions
              {progress?.attempts ? ` (${progress.attempts})` : ""}
            </button>
          </div>
        </div>

        {/* ── Split-pane IDE on desktop, full-height tabbed workspace on mobile ── */}
        {isWide ? (
          <div className="h-[calc(100dvh-105px)] min-h-[540px] flex min-w-0">
            <ResizablePanelGroup direction="horizontal" className="flex-1">
              <ResizablePanel order={1} defaultSize={34} minSize={22}>
                <ProblemPanel
                  variant="global"
                  difficulty={question.difficulty}
                  initialQuestion={question}
                  initialQuestionIndex={question.position - 1}
                />
              </ResizablePanel>

              <ResizableHandle withHandle />

              <ResizablePanel order={2} defaultSize={66}>
                <div className="flex flex-col h-full">
                  <div className="flex-1 overflow-hidden">
                    <ResizablePanelGroup direction="vertical">
                      <ResizablePanel defaultSize={70} minSize={42}>
                        <EditorPanel
                          variant="global"
                          soloMode
                          exitTitle="Back to Coding practice lab"
                          code={code}
                          setCode={updateCode}
                          isSubmitting={busy}
                          onRun={() => execute(true)}
                          onSubmit={() => execute(false)}
                          onLanguageChange={(lang) => setLanguage(lang)}
                          language={language}
                          handleExitSession={() => navigate("/everyday-india-coding")}
                        />
                      </ResizablePanel>

                      <ResizableHandle withHandle />

                      <ResizablePanel defaultSize={30} minSize={20}>
                        <ResultsPanel variant="global" isSubmitting={busy} executeResult={result} />
                      </ResizablePanel>
                    </ResizablePanelGroup>
                  </div>
                </div>
              </ResizablePanel>
            </ResizablePanelGroup>
          </div>
        ) : (
          <div className="flex flex-col h-[calc(100dvh-164px-env(safe-area-inset-bottom))] min-h-[440px] min-w-0">
            <div
              role="tablist"
              aria-label="Coding workspace views"
              className="grid grid-cols-3 border-b border-[var(--line)] bg-[var(--ground)] shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === "problem"}
                onClick={() => setMobileTab("problem")}
                className={`flex items-center justify-center gap-1.5 min-h-[42px] text-xs font-semibold transition-colors ${
                  mobileTab === "problem"
                    ? "bg-[var(--surface)] text-[var(--ink)] border-b-2 border-[var(--agni)]"
                    : "text-[var(--ink-3)]"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Question
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === "code"}
                onClick={() => setMobileTab("code")}
                className={`flex items-center justify-center gap-1.5 min-h-[42px] text-xs font-semibold transition-colors ${
                  mobileTab === "code"
                    ? "bg-[var(--surface)] text-[var(--ink)] border-b-2 border-[var(--agni)]"
                    : "text-[var(--ink-3)]"
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Code
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === "results"}
                onClick={() => setMobileTab("results")}
                className={`flex items-center justify-center gap-1.5 min-h-[42px] text-xs font-semibold transition-colors ${
                  mobileTab === "results"
                    ? "bg-[var(--surface)] text-[var(--ink)] border-b-2 border-[var(--agni)]"
                    : "text-[var(--ink-3)]"
                }`}
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--agni)]" />
                ) : (
                  <Terminal className="h-3.5 w-3.5" />
                )}
                Results
                {!busy && result && !result.serviceError && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-mono font-bold ${
                      result.passed === result.totalTests
                        ? "bg-[var(--tulsi)]/15 text-[var(--tulsi)]"
                        : "bg-[var(--sindoor)]/15 text-[var(--sindoor)]"
                    }`}
                  >
                    {result.passed}/{result.totalTests}
                  </span>
                )}
              </button>
            </div>

            <div className={mobileTab === "problem" ? "flex-1 min-h-0" : "hidden"}>
              <ProblemPanel
                variant="global"
                difficulty={question.difficulty}
                initialQuestion={question}
                initialQuestionIndex={question.position - 1}
                onStartCoding={() => setMobileTab("code")}
              />
            </div>

            <div className={mobileTab === "code" ? "flex-1 min-h-0" : "hidden"}>
              <EditorPanel
                variant="global"
                soloMode
                exitTitle="Back to Coding practice lab"
                code={code}
                setCode={updateCode}
                isSubmitting={busy}
                onRun={() => execute(true)}
                onSubmit={() => execute(false)}
                onLanguageChange={(lang) => setLanguage(lang)}
                language={language}
                handleExitSession={() => navigate("/everyday-india-coding")}
              />
            </div>

            <div className={mobileTab === "results" ? "flex-1 min-h-0" : "hidden"}>
              <ResultsPanel
                variant="global"
                isSubmitting={busy}
                executeResult={result}
                onBackToCode={() => setMobileTab("code")}
              />
            </div>
          </div>
        )}
      </div>
      <Dialog open={celebrating} onOpenChange={setCelebrating}>
        <DialogContent className="max-w-md border-2 border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-widget)]">
          <BuntyClip
            mood="trophy"
            label="Bunty celebrates your solved question"
            className="mx-auto w-40 sm:w-48"
          />
          <DialogTitle className="text-center text-2xl">You solved it!</DialogTitle>
          <DialogDescription className="text-center text-[var(--ink-2)]">
            All tests passed. Your code is saved, and this counts as today&apos;s coding practice.
          </DialogDescription>
          <div className="flex flex-col justify-center gap-2 pt-2 sm:flex-row">
            {nextId && (
              <button
                type="button"
                className="ws-btn primary"
                onClick={() => {
                  setCelebrating(false);
                  navigate(`/everyday-india-coding/${nextId}`);
                }}
              >
                Next question <ArrowRight aria-hidden />
              </button>
            )}
            <button
              type="button"
              className="ws-btn"
              onClick={() => {
                setCelebrating(false);
                navigate("/today");
              }}
            >
              Back to Home
            </button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-h-[85dvh] max-w-2xl overflow-y-auto border-2 border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)]">
          <DialogTitle>Your submissions</DialogTitle>
          <DialogDescription className="text-[var(--ink-2)]">
            Your 20 most recent full submissions for this question. Runs of the visible example are
            not saved.
          </DialogDescription>
          {historyLoading ? (
            <BuntyStatus state="loading" title="Loading submissions" compact />
          ) : historyError ? (
            <BuntyStatus
              state="error"
              title="Submissions did not load"
              description={historyError}
              compact
            />
          ) : history.length === 0 ? (
            <BuntyStatus
              state="empty"
              title="No submissions yet"
              description="Your attempts will appear here after you submit a solution."
              compact
            />
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <details key={item.id} className="border border-[var(--line)] p-3">
                  <summary className="cursor-pointer font-semibold">
                    {item.passed === item.total_tests && item.total_tests > 0
                      ? "Solved"
                      : "Attempted"}{" "}
                    · {item.passed}/{item.total_tests} tests · {item.language} ·{" "}
                    {new Date(item.submitted_at).toLocaleString()}
                  </summary>
                  {item.source_code ? (
                    <pre className="mt-3 max-h-64 overflow-auto bg-[var(--ground)] p-3 text-xs whitespace-pre-wrap break-words">
                      {item.source_code}
                    </pre>
                  ) : (
                    <p className="mt-2 text-sm text-[var(--ink-3)]">
                      Code was not saved for this older submission.
                    </p>
                  )}
                </details>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
