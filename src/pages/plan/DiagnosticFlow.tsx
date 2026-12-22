import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Sparkles, X } from "lucide-react";
import PaymentPopup from "@/components/PaymentPopup";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { SKILLS, type Company, type Ratings } from "@/lib/companies";
import { payContext } from "@/lib/payContext";
import {
  DIAGNOSTIC_QUESTIONS,
  evaluateDiagnostic,
  weakestActionSummary,
  type DiagnosticRecord,
} from "./diagnostic";

interface Props {
  company: Company;
  /** Name of the company whose saved plan this result would replace. */
  replaces?: string;
  onComplete: (ratings: Ratings, diagnostic: DiagnosticRecord) => void;
  onCancel: () => void;
}

const fmtClock = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

/**
 * Guided 10-minute rule-based placement baseline check covering aptitude, reasoning,
 * cognitive speed, coding dry-runs, communication, and interview basics.
 */
export default function DiagnosticFlow({ company, replaces, onComplete, onCancel }: Props) {
  const { isPremium, loading: premiumLoading } = usePremiumStatus();
  const [pay, setPay] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsed, setElapsed] = useState(0);
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    if (reviewing) return;
    const t = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(t);
  }, [reviewing]);

  const total = DIAGNOSTIC_QUESTIONS.length;
  const q = DIAGNOSTIC_QUESTIONS[index];
  const answeredCount = Object.keys(answers).length;
  const pctDone = Math.round(((index + 1) / total) * 100);

  if (reviewing) {
    const result = evaluateDiagnostic(company, answers, elapsed);
    const { diagnostic, ratings } = result;
    const focus = weakestActionSummary(company, ratings).slice(0, 3);
    const missed = DIAGNOSTIC_QUESTIONS.filter((x) => answers[x.id] !== x.correctIndex);
    const offer = payContext("/plan", company.id);
    return (
      <section
        aria-labelledby="diag-result-h"
        className="border-2 border-[var(--line-strong)] bg-[var(--surface)] p-4 shadow-[var(--shadow-widget)] sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-[var(--agni-text)]">
              Baseline complete · {fmtClock(diagnostic.elapsedSeconds)}
            </p>
            <h2 id="diag-result-h" className="ws-h2 mt-1">
              {company.name} baseline score: {diagnostic.baselineReadiness}/100
            </h2>
          </div>
          <span className="border border-[var(--line-strong)] bg-[var(--agni)] px-3 py-1 font-mono text-xs font-bold text-[var(--on-agni)]">
            {diagnostic.overallAccuracy}% accuracy
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(diagnostic.perSkillPercent) as Array<keyof Ratings>).map((skill) => {
            const pct = diagnostic.perSkillPercent[skill];
            const counts = diagnostic.perSkillCorrect[skill];
            return (
              <div key={skill} className="border border-[var(--line)] bg-[var(--ground)] p-3">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span>{SKILLS[skill].label}</span>
                  <span className="font-mono text-[var(--ink-2)]">
                    {counts.right}/{counts.total}
                  </span>
                </div>
                <div className="ws-bar mt-2" aria-hidden>
                  <i style={{ width: `${pct}%` }} />
                </div>
                <p className="ws-faint mt-1.5">
                  Rated {ratings[skill]}/5 ({pct}%)
                </p>
              </div>
            );
          })}
        </div>

        {focus.length > 0 && (
          <div className="mt-5">
            <h3 className="ws-h2">Work on these first</h3>
            <ol className="mt-2 grid list-decimal gap-1 pl-5 text-[14.5px]">
              {focus.map((f) => (
                <li key={f.skill}>{f.label}</li>
              ))}
            </ol>
            <p className="ws-faint mt-2">
              Ordered by your score and how much each skill counts for {company.name}.
            </p>
          </div>
        )}

        {missed.length > 0 && (
          <details className="mt-5 border border-[var(--line)] bg-[var(--ground)]">
            <summary className="cursor-pointer px-4 py-3 text-[14.5px] font-semibold">
              See what went wrong ({missed.length})
            </summary>
            <ol className="grid gap-4 border-t border-[var(--line)] p-4">
              {missed.map((x) => (
                <li key={x.id} className="text-[14px] leading-relaxed">
                  <p className="whitespace-pre-wrap font-medium">{x.prompt}</p>
                  {x.code && (
                    <pre className="mt-2 overflow-x-auto border border-[var(--line)] bg-[var(--surface)] p-3 font-mono text-xs">
                      {x.code}
                    </pre>
                  )}
                  <p className="mt-1 text-[var(--ink-2)]">
                    Your answer:{" "}
                    {answers[x.id] === undefined ? "skipped" : x.options[answers[x.id]]}
                  </p>
                  <p>
                    Correct answer: <b>{x.options[x.correctIndex]}</b>
                  </p>
                  <p className="text-[var(--ink-2)]">{x.explanation}</p>
                </li>
              ))}
            </ol>
          </details>
        )}

        {!premiumLoading && !isPremium && (
          <div className="mt-5 border border-[var(--line)] p-4">
            <p className="text-[14.5px] leading-snug">
              <b>With Premium:</b> {offer.lead}.
            </p>
            <button type="button" onClick={() => setPay(true)} className="ws-btn mt-3">
              See what Premium adds
            </button>
          </div>
        )}
        <PaymentPopup isOpen={pay} onClose={() => setPay(false)} companyId={company.id} />

        {replaces && (
          <p className="ws-faint mt-5">Saving this replaces your current {replaces} plan.</p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-4">
          <button
            type="button"
            onClick={() => onComplete(ratings, diagnostic)}
            className="ws-btn primary"
          >
            <CheckCircle2 size={16} aria-hidden />
            Build my {company.name} plan from this score
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="diag-title"
      className="border-2 border-[var(--line-strong)] bg-[var(--surface)] shadow-[var(--shadow-widget)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--ground)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 bg-[var(--agni)] px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--on-agni)]">
            <Sparkles size={12} aria-hidden />
            {q.sectionLabel}
          </span>
          <span id="diag-title" className="font-mono text-xs font-semibold text-[var(--ink-2)]">
            Question {index + 1} of {total}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--ink-3)]">
            <Clock size={13} aria-hidden />
            {fmtClock(elapsed)}
          </span>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Exit diagnostic"
            className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--line-strong)]"
          >
            <X size={15} aria-hidden />
          </button>
        </div>
      </div>

      <div className="ws-bar" style={{ borderLeft: 0, borderRight: 0 }} aria-hidden>
        <i style={{ width: `${pctDone}%` }} />
      </div>

      <div className="p-4 sm:p-6">
        <p className="text-[15.5px] font-medium leading-relaxed text-[var(--ink)] whitespace-pre-wrap sm:text-[16px]">
          {q.prompt}
        </p>

        {q.code && (
          <pre className="mt-3 overflow-x-auto border border-[var(--line)] bg-[var(--ground)] p-3 font-mono text-xs leading-relaxed text-[var(--ink)]">
            {q.code}
          </pre>
        )}

        <div className="mt-4 grid gap-2.5" role="radiogroup" aria-label={q.prompt}>
          {q.options.map((opt, optIdx) => {
            const chosen = answers[q.id] === optIdx;
            const letter = String.fromCharCode(65 + optIdx);
            return (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={chosen}
                onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                className={`flex min-h-[48px] items-start gap-3 border px-3.5 py-2.5 text-left text-[14px] leading-snug transition-colors ${
                  chosen
                    ? "border-2 border-[var(--line-strong)] bg-[var(--agni)]/15 font-semibold text-[var(--ink)]"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--line-strong)] hover:bg-[var(--raised)]/50"
                }`}
              >
                <span
                  className={`mt-0.5 inline-flex h-6 w-6 flex-none items-center justify-center border font-mono text-xs font-bold ${
                    chosen
                      ? "border-[var(--line-strong)] bg-[var(--agni)] text-[var(--on-agni)]"
                      : "border-[var(--line)] bg-[var(--ground)] text-[var(--ink-3)]"
                  }`}
                >
                  {letter}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIndex((n) => Math.max(0, n - 1))}
              disabled={index === 0}
              className="ws-btn disabled:opacity-40"
            >
              <ArrowLeft size={16} aria-hidden />
              Back
            </button>
            <span className="ws-faint hidden sm:inline">
              {answeredCount}/{total} answered
            </span>
          </div>

          <div className="flex items-center gap-2">
            {index < total - 1 ? (
              <button
                type="button"
                onClick={() => setIndex((n) => n + 1)}
                className="ws-btn primary"
              >
                {answers[q.id] !== undefined ? "Next" : "Skip"}
                <ArrowRight size={16} aria-hidden />
              </button>
            ) : (
              <button type="button" onClick={() => setReviewing(true)} className="ws-btn primary">
                Score my readiness
                <ArrowRight size={16} aria-hidden />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
