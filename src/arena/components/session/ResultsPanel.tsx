import React, { useState } from "react";
import {
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  Code2,
} from "lucide-react";

export interface TestCaseResult {
  testCaseId: string;
  passed: boolean;
  input?: Record<string, any>;
  expected?: any;
  actual: any;
  error: string | null;
  runtime: number;
  isHidden: boolean;
}

export interface ExecuteResult {
  totalTests: number;
  passed: number;
  failed: number;
  results: TestCaseResult[];
  compilationError: string | null;
  overallRuntime: number;
  /** Client-side only: friendly message for request failures (429 rate limit, 5xx, timeout) */
  serviceError?: string | null;
}

interface ResultsPanelProps {
  isSubmitting: boolean;
  executeResult: ExecuteResult | null;
  variant?: "arena" | "global";
  onBackToCode?: () => void;
}

const TestCaseRow: React.FC<{
  result: TestCaseResult;
  index: number;
  variant?: "arena" | "global";
}> = ({ result, index, variant = "arena" }) => {
  const [expanded, setExpanded] = useState(() => !result.passed && !result.isHidden);
  const isGlobal = variant === "global";

  if (isGlobal) {
    return (
      <div
        className="mb-1.5 overflow-hidden border"
        style={{
          borderColor: result.passed ? "rgba(33,118,60,0.35)" : "rgba(177,42,34,0.35)",
          background: result.passed ? "rgba(33,118,60,0.06)" : "rgba(177,42,34,0.06)",
        }}
      >
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-[var(--raised)]/60 transition-colors"
        >
          <div className="flex items-center gap-2">
            {result.passed ? (
              <CheckCircle className="w-4 h-4 text-[var(--tulsi)] flex-shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-[var(--sindoor)] flex-shrink-0" />
            )}
            <span
              className={`font-medium ${result.passed ? "text-[var(--tulsi)]" : "text-[var(--sindoor)]"}`}
            >
              {result.isHidden ? `Hidden Test ${index + 1}` : `Test Case ${index + 1}`}
            </span>
            {result.error && (
              <span className="text-xs text-[var(--sindoor)] truncate max-w-[130px] sm:max-w-[200px]">
                {result.error}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-[var(--ink-3)] flex items-center gap-1 font-mono">
              <Clock className="w-3 h-3" />
              {result.runtime}ms
            </span>
            {expanded ? (
              <ChevronDown className="w-3 h-3 text-[var(--ink-3)]" />
            ) : (
              <ChevronRight className="w-3 h-3 text-[var(--ink-3)]" />
            )}
          </div>
        </button>
        {expanded && !result.isHidden && (
          <div className="px-3 pb-2.5 space-y-1.5 text-xs border-t border-[var(--line)] pt-2 bg-[var(--surface)]">
            {result.input && (
              <div className="break-words whitespace-pre-wrap">
                <span className="text-[var(--ink-3)]">Input: </span>
                <span className="text-[var(--ink)] font-mono">{JSON.stringify(result.input)}</span>
              </div>
            )}
            <div className="break-words whitespace-pre-wrap">
              <span className="text-[var(--ink-3)]">Expected: </span>
              <span className="text-[var(--ink)] font-mono">{JSON.stringify(result.expected)}</span>
            </div>
            <div className="break-words whitespace-pre-wrap">
              <span className="text-[var(--ink-3)]">Got: </span>
              <span
                className={`font-mono ${result.passed ? "text-[var(--tulsi)]" : "text-[var(--sindoor)]"}`}
              >
                {JSON.stringify(result.actual)}
              </span>
            </div>
            {result.error && (
              <div className="bg-[#b12a22]/10 border border-[#b12a22]/35 p-2 mt-1">
                <span className="text-[var(--sindoor)] font-mono whitespace-pre-wrap">
                  {result.error}
                </span>
              </div>
            )}
          </div>
        )}
        {expanded && result.isHidden && (
          <div className="px-3 pb-2 text-xs border-t border-[var(--line)] pt-2 text-[var(--ink-3)] bg-[var(--surface)]">
            Test case details are hidden.
            {result.error && (
              <div className="bg-[#b12a22]/10 border border-[#b12a22]/35 p-2 mt-1">
                <span className="text-[var(--sindoor)] font-mono whitespace-pre-wrap">
                  {result.error}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="rounded-lg mb-1.5 overflow-hidden border"
      style={{
        borderColor: result.passed ? "rgba(244,182,63,0.22)" : "rgba(229,67,45,0.22)",
        background: result.passed ? "rgba(244,182,63,0.04)" : "rgba(229,67,45,0.04)",
      }}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-white/[0.03] transition-colors"
      >
        <div className="flex items-center gap-2">
          {result.passed ? (
            <CheckCircle className="w-4 h-4 text-[#FFCB5C] flex-shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 text-[#FF7A63] flex-shrink-0" />
          )}
          <span className={`font-medium ${result.passed ? "text-[#FFCB5C]" : "text-[#FF7A63]"}`}>
            {result.isHidden ? `Hidden Test ${index + 1}` : `Test Case ${index + 1}`}
          </span>
          {result.error && (
            <span className="text-xs text-[#FF7A63]/80 truncate max-w-[130px] sm:max-w-[200px]">
              {result.error}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs text-[#5c636b] flex items-center gap-1 font-mono-ct">
            <Clock className="w-3 h-3" />
            {result.runtime}ms
          </span>
          {expanded ? (
            <ChevronDown className="w-3 h-3 text-[#5c636b]" />
          ) : (
            <ChevronRight className="w-3 h-3 text-[#5c636b]" />
          )}
        </div>
      </button>
      {expanded && !result.isHidden && (
        <div className="px-3 pb-2.5 space-y-1.5 text-xs border-t border-white/[0.06] pt-2">
          {result.input && (
            <div className="break-words whitespace-pre-wrap">
              <span className="text-[#5c636b]">Input: </span>
              <span className="text-[#cfd3d6] font-mono-ct">{JSON.stringify(result.input)}</span>
            </div>
          )}
          <div className="break-words whitespace-pre-wrap">
            <span className="text-[#5c636b]">Expected: </span>
            <span className="text-[#cfd3d6] font-mono-ct">{JSON.stringify(result.expected)}</span>
          </div>
          <div className="break-words whitespace-pre-wrap">
            <span className="text-[#5c636b]">Got: </span>
            <span className={`font-mono-ct ${result.passed ? "text-[#FFCB5C]" : "text-[#FF7A63]"}`}>
              {JSON.stringify(result.actual)}
            </span>
          </div>
          {result.error && (
            <div className="bg-red-900/30 border border-red-700 rounded p-2 mt-1">
              <span className="text-red-300 font-mono whitespace-pre-wrap">{result.error}</span>
            </div>
          )}
        </div>
      )}
      {expanded && result.isHidden && (
        <div className="px-3 pb-2 text-xs border-t border-[#3e3e42] pt-2 text-[#888888]">
          Test case details are hidden.
          {result.error && (
            <div className="bg-red-900/30 border border-red-700 rounded p-2 mt-1">
              <span className="text-red-300 font-mono whitespace-pre-wrap">{result.error}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const ResultsPanel: React.FC<ResultsPanelProps> = ({
  isSubmitting,
  executeResult,
  variant = "arena",
  onBackToCode,
}) => {
  const allPassed = executeResult && executeResult.passed === executeResult.totalTests;
  const isGlobal = variant === "global";

  const ratio =
    executeResult && executeResult.totalTests > 0
      ? executeResult.passed / executeResult.totalTests
      : 0;

  if (isGlobal) {
    return (
      <div className="h-full bg-[var(--surface)] border-t border-[var(--line)] flex flex-col">
        <div className="h-9 border-b border-[var(--line)] bg-[var(--ground)] flex items-center justify-between px-4 flex-shrink-0">
          <span className="flex items-center gap-1.5 text-xs font-mono font-semibold text-[var(--ink-2)]">
            <span
              className={`w-1.5 h-1.5 rounded-full ${allPassed ? "bg-[var(--tulsi)]" : executeResult ? "bg-[var(--sindoor)]" : "bg-[var(--ink-3)]"}`}
            />
            test results
          </span>
          <div className="flex items-center gap-3">
            {executeResult && !executeResult.serviceError && (
              <div className="flex items-center gap-2">
                <div className="w-16 sm:w-20 h-1.5 bg-[var(--raised)] overflow-hidden border border-[var(--line)]">
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      width: `${ratio * 100}%`,
                      background: allPassed ? "var(--tulsi)" : "var(--sindoor)",
                    }}
                  />
                </div>
                <span
                  className={`text-xs font-semibold tabular-nums ${allPassed ? "text-[var(--tulsi)]" : "text-[var(--sindoor)]"}`}
                >
                  {executeResult.passed}/{executeResult.totalTests}
                </span>
              </div>
            )}
            {onBackToCode && (
              <button
                type="button"
                onClick={onBackToCode}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--agni-text)] underline underline-offset-2"
              >
                <Code2 className="h-3.5 w-3.5" />
                Edit code
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {isSubmitting && (
            <div className="flex items-center gap-2 text-[var(--ink-2)] text-sm">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--agni)]" />
              <span>Running test cases…</span>
            </div>
          )}

          {!isSubmitting && !executeResult && (
            <div className="text-sm text-[var(--ink-3)]">
              Hit <span className="text-[var(--agni-text)] font-semibold">Run</span> to test the
              visible example, or <span className="text-[var(--ink)] font-semibold">Submit</span> to
              check every test case.
            </div>
          )}

          {!isSubmitting && executeResult?.serviceError && (
            <div className="flex items-start gap-2 text-sm text-[var(--haldi)] bg-[#875a00]/10 border border-[#875a00]/35 p-2.5 mb-3">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{executeResult.serviceError}</span>
            </div>
          )}

          {!isSubmitting && executeResult && !executeResult.serviceError && (
            <>
              {executeResult.compilationError ? (
                <div className="mb-3">
                  <div className="flex items-center gap-2 text-[var(--sindoor)] text-sm font-semibold mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Compilation Error</span>
                  </div>
                  <pre className="bg-[#b12a22]/10 border border-[#b12a22]/35 p-2.5 text-xs text-[var(--sindoor)] font-mono whitespace-pre-wrap overflow-x-auto">
                    {executeResult.compilationError}
                  </pre>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-4 mb-3 text-xs text-[var(--ink-3)]">
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3" />
                      {executeResult.overallRuntime}ms
                    </span>
                    <span
                      className={`font-semibold ${allPassed ? "text-[var(--tulsi)]" : "text-[var(--sindoor)]"}`}
                    >
                      {allPassed ? "✓ All tests passed" : `${executeResult.failed} test(s) failed`}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {executeResult.results.map((r, i) => (
                      <TestCaseRow key={r.testCaseId} result={r} index={i} variant="global" />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-[#15140F] border-t border-white/[0.08] flex flex-col">
      <div
        className="h-9 border-b border-white/[0.08] flex items-center justify-between px-4 flex-shrink-0"
        style={{ background: "linear-gradient(180deg, #0e1114, #15140F)" }}
      >
        <span className="flex items-center gap-1.5 text-xs font-mono-ct font-semibold text-[#9aa1a9]">
          <span
            className={`w-1.5 h-1.5 rounded-full ${allPassed ? "bg-[#F4B63F]" : executeResult ? "bg-[#E5432D]" : "bg-[#5c636b]"}`}
          />
          test results
        </span>
        <div className="flex items-center gap-3">
          {executeResult && !executeResult.serviceError && (
            <div className="flex items-center gap-2">
              <div className="w-16 sm:w-20 h-1 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${ratio * 100}%`,
                    background: allPassed
                      ? "linear-gradient(90deg,#F4B63F,#FFCB5C)"
                      : "linear-gradient(90deg,#E5432D,#FF7A63)",
                  }}
                />
              </div>
              <span
                className={`text-xs font-semibold tabular-nums ${allPassed ? "text-[#FFCB5C]" : "text-[#FF7A63]"}`}
              >
                {executeResult.passed}/{executeResult.totalTests}
              </span>
            </div>
          )}
          {onBackToCode && (
            <button
              type="button"
              onClick={onBackToCode}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFCB5C] hover:underline"
            >
              <Code2 className="h-3.5 w-3.5" />
              Edit code
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {isSubmitting && (
          <div className="flex items-center gap-2 text-[#9aa1a9] text-sm">
            <Loader2 className="w-4 h-4 animate-spin text-[#F4B63F]" />
            <span>Running test cases…</span>
          </div>
        )}

        {!isSubmitting && !executeResult && (
          <div className="text-sm text-[#5c636b]">
            Hit <span className="text-[#FFCB5C] font-semibold">Submit</span> to run your code
            against every test case.
          </div>
        )}

        {!isSubmitting && executeResult?.serviceError && (
          <div className="flex items-start gap-2 text-sm text-yellow-300 bg-yellow-900/30 border border-yellow-700 rounded p-2 mb-3">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{executeResult.serviceError}</span>
          </div>
        )}

        {!isSubmitting && executeResult && !executeResult.serviceError && (
          <>
            {executeResult.compilationError ? (
              <div className="mb-3">
                <div className="flex items-center gap-2 text-red-400 text-sm mb-1">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Compilation Error</span>
                </div>
                <pre className="bg-red-900/30 border border-red-700 rounded p-2 text-xs text-red-300 font-mono whitespace-pre-wrap overflow-x-auto">
                  {executeResult.compilationError}
                </pre>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-4 mb-3 text-xs text-[#5c636b]">
                  <span className="flex items-center gap-1 font-mono-ct">
                    <Clock className="w-3 h-3" />
                    {executeResult.overallRuntime}ms
                  </span>
                  <span
                    className={`font-semibold ${allPassed ? "text-[#FFCB5C]" : "text-[#FF7A63]"}`}
                  >
                    {allPassed ? "✓ All tests passed" : `${executeResult.failed} test(s) failed`}
                  </span>
                </div>
                <div className="space-y-0.5">
                  {executeResult.results.map((r, i) => (
                    <TestCaseRow key={r.testCaseId} result={r} index={i} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ResultsPanel;
