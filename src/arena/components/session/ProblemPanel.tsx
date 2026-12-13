import React, { useState, useEffect } from "react";
import { useSocket } from "@/arena/context/SocketContext";
import { ArrowRight, Code2, Loader2 } from "lucide-react";

interface ProblemPanelProps {
  difficulty: string;
  roomId?: string;
  initialQuestion?: Question;
  initialQuestionIndex?: number | null;
  variant?: "arena" | "global";
  onStartCoding?: () => void;
}

interface Question {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  category?: string;
  hints?: string[];
  examples?: Array<{
    input: string;
    output: string;
    explanation?: string;
  }>;
  constraints?: string[];
}

const difficultyClass: Record<string, string> = {
  easy: "text-[#FFCB5C] border-[#F4B63F]/40 bg-[#F4B63F]/10",
  medium: "text-[#F4B63F] border-[#F4B63F]/40 bg-[#F4B63F]/10",
  hard: "text-[#FF7A63] border-[#E5432D]/40 bg-[#E5432D]/10",
};

const ProblemPanel: React.FC<ProblemPanelProps> = ({
  difficulty,
  roomId,
  initialQuestion,
  initialQuestionIndex = null,
  variant = "arena",
  onStartCoding,
}) => {
  const [question, setQuestion] = useState<Question | null>(initialQuestion ?? null);
  const [loading, setLoading] = useState(!initialQuestion);
  const [questionIndex, setQuestionIndex] = useState<number | null>(initialQuestionIndex);
  const [showHint, setShowHint] = useState(false);
  const { socket } = useSocket();

  useEffect(() => {
    if (initialQuestion) {
      setQuestion(initialQuestion);
      setQuestionIndex(initialQuestionIndex);
      setShowHint(false);
      setLoading(false);
    }
  }, [initialQuestion, initialQuestionIndex]);

  useEffect(() => {
    if (!socket || !roomId || initialQuestion) return;

    const fetchRoomQuestion = () => {
      socket.emit(
        "getRoomQuestion",
        { roomId },
        (response: {
          success: boolean;
          question?: Question;
          questionIndex?: number;
          error?: string;
        }) => {
          if (response.success && response.question) {
            setQuestion((prev) => prev ?? response.question!);
            setQuestionIndex(response.questionIndex ?? null);
          } else {
            console.error("Failed to fetch room question:", response.error);
            setQuestion({
              id: "default",
              title: "Two Sum",
              description:
                "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
              difficulty,
              examples: [
                {
                  input: "nums = [2,7,11,15], target = 9",
                  output: "[0,1]",
                  explanation: "Because nums[0] + nums[1] == 9, we return [0, 1].",
                },
              ],
              constraints: [
                "2 ≤ nums.length ≤ 10⁴",
                "-10⁹ ≤ nums[i] ≤ 10⁹",
                "-10⁹ ≤ target ≤ 10⁹",
                "Only one valid answer exists.",
              ],
            });
          }
          setLoading(false);
        },
      );
    };

    fetchRoomQuestion();
  }, [socket, roomId, difficulty]);

  if (loading) {
    return (
      <div className="h-full bg-[#0d0d0d] border-r border-white/[0.06] flex items-center justify-center">
        <div className="flex items-center gap-2 text-[#6b7075] text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading question…
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="h-full bg-[#0d0d0d] border-r border-white/[0.06] flex items-center justify-center">
        <span className="text-[#6b7075] text-sm">No question available</span>
      </div>
    );
  }

  const diff = question.difficulty.toLowerCase();
  const badgeCls = difficultyClass[diff] ?? "text-[#8a9099] border-white/20 bg-white/[0.04]";
  const isGlobal = variant === "global";
  const diffLabel = diff.charAt(0).toUpperCase() + diff.slice(1);

  if (isGlobal) {
    return (
      <div className="h-full bg-[var(--surface)] md:border-r border-[var(--line)] overflow-y-auto overscroll-contain">
        <div className="sticky top-0 z-10 px-4 py-3 sm:px-5 sm:py-3.5 bg-[var(--surface)] border-b border-[var(--line)]">
          <div className="flex items-center gap-2.5 mb-1.5">
            <span className="text-[11px] uppercase tracking-[0.16em] font-bold text-[var(--agni-text)]">
              Problem
            </span>
            <span className={`ws-diff ${diffLabel}`}>{question.difficulty}</span>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-[var(--ink)] leading-snug tracking-tight">
            {questionIndex !== null ? `${questionIndex + 1}. ` : ""}
            {question.title}
          </h1>
        </div>

        <div className="p-4 space-y-5 sm:p-5 sm:space-y-6">
          <p className="text-[var(--ink-2)] text-[15px] sm:text-[14px] leading-relaxed whitespace-pre-wrap">
            {question.description}
          </p>

          {question.examples && question.examples.length > 0 && (
            <div className="space-y-3">
              {question.examples.map((example, index) => (
                <div key={index}>
                  <h3 className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-[var(--ink-3)] font-bold mb-2">
                    <span className="w-4 h-px bg-[var(--agni)]" /> Example {index + 1}
                  </h3>
                  <div className="relative bg-[var(--ground)] border border-[var(--line)] p-3.5 text-[13px] sm:text-xs font-mono space-y-2 text-[var(--ink)] overflow-x-auto">
                    <span className="absolute left-0 top-0 bottom-0 w-[2px] bg-[var(--agni)]" />
                    <div className="break-words">
                      <span className="text-[var(--agni-text)] font-semibold">Input </span>
                      <span>{example.input}</span>
                    </div>
                    <div className="break-words">
                      <span className="text-[var(--tulsi)] font-semibold">Output </span>
                      <span>{example.output}</span>
                    </div>
                    {example.explanation && (
                      <div className="pt-1 border-t border-[var(--line)] text-[var(--ink-3)]">
                        <span>Explanation: </span>
                        <span>{example.explanation}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {question.constraints && question.constraints.length > 0 && (
            <div>
              <h3 className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-[var(--ink-3)] font-bold mb-2">
                <span className="w-4 h-px bg-[var(--agni)]" /> Constraints
              </h3>
              <ul className="space-y-1.5">
                {question.constraints.map((constraint, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-[13px] sm:text-xs text-[var(--ink-2)]"
                  >
                    <span className="mt-1.5 w-1.5 h-1.5 bg-[var(--agni)] flex-shrink-0" />
                    <span className="font-mono leading-relaxed break-words">{constraint}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {question.hints && question.hints.length > 0 && (
            <div className="pt-3 border-t border-[var(--line)]">
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="min-h-[36px] text-xs font-semibold text-[var(--agni-text)] underline underline-offset-4 hover:text-[var(--ink)] focus:outline-none"
              >
                {showHint ? "Hide hint" : "Show hint"}
              </button>
              {showHint && (
                <p className="mt-2.5 border border-[var(--line-strong)] bg-[var(--ground)] p-3 text-[13px] sm:text-xs leading-relaxed text-[var(--ink-2)]">
                  {question.hints.join(" ")}
                </p>
              )}
            </div>
          )}

          {onStartCoding && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onStartCoding}
                className="ws-btn primary w-full justify-center"
              >
                <Code2 className="h-4 w-4" />
                Write solution in Code Editor
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-[#15140F] md:border-r border-white/[0.06] overflow-y-auto overscroll-contain scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
      {/* sticky problem header */}
      <div
        className="sticky top-0 z-10 px-4 py-3 sm:px-5 backdrop-blur-md border-b border-white/[0.06]"
        style={{ background: "linear-gradient(180deg, rgba(14,17,20,0.95), rgba(10,12,14,0.85))" }}
      >
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-[#F4B63F]">
            Problem
          </span>
          <span
            className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize ${badgeCls}`}
          >
            {question.difficulty}
          </span>
        </div>
        <h1 className="font-display text-base sm:text-lg font-bold text-[#e8ebee] leading-snug tracking-tight">
          {questionIndex !== null ? `${questionIndex + 1}. ` : ""}
          {question.title}
        </h1>
      </div>

      <div className="p-4 space-y-5 sm:p-5 sm:space-y-6">
        {/* Description */}
        <p className="text-[#a0a6ad] text-[15px] sm:text-[13px] leading-relaxed whitespace-pre-wrap">
          {question.description}
        </p>

        {/* Examples */}
        {question.examples && question.examples.length > 0 && (
          <div className="space-y-3">
            {question.examples.map((example, index) => (
              <div key={index}>
                <h3 className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-[#5c636b] font-bold mb-2">
                  <span className="w-4 h-px bg-[#F4B63F]/50" /> Example {index + 1}
                </h3>
                <div className="relative bg-white/[0.025] border border-white/[0.07] rounded-xl p-3.5 text-[13px] sm:text-xs font-mono space-y-2 text-[#cfd3d6] overflow-x-auto">
                  <span className="absolute left-0 top-0 bottom-0 w-[2px] bg-gradient-to-b from-[#F4B63F] to-[#F4B63F]/0" />
                  <div className="break-words">
                    <span className="text-[#F4B63F] font-semibold">Input </span>
                    <span className="text-[#cfd3d6]">{example.input}</span>
                  </div>
                  <div className="break-words">
                    <span className="text-[#FFCB5C] font-semibold">Output </span>
                    <span className="text-[#cfd3d6]">{example.output}</span>
                  </div>
                  {example.explanation && (
                    <div className="pt-1 border-t border-white/[0.05]">
                      <span className="text-[#5c636b]">Explanation: </span>
                      <span className="text-[#8a9099]">{example.explanation}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Constraints */}
        {question.constraints && question.constraints.length > 0 && (
          <div>
            <h3 className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-[#5c636b] font-bold mb-2">
              <span className="w-4 h-px bg-[#E5432D]/50" /> Constraints
            </h3>
            <ul className="space-y-1.5">
              {question.constraints.map((constraint, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2 text-[13px] sm:text-xs text-[#8a9099]"
                >
                  <span className="mt-1.5 w-1 h-1 rounded-full bg-[#E5432D]/50 flex-shrink-0" />
                  <span className="font-mono leading-relaxed break-words">{constraint}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Hints */}
        {question.hints && question.hints.length > 0 && (
          <div className="pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="min-h-[36px] text-xs font-semibold text-[#FFCB5C] hover:underline focus:outline-none"
            >
              {showHint ? "Hide hint" : "Show hint"}
            </button>
            {showHint && (
              <p className="mt-2 rounded-xl border border-[#F4B63F]/25 bg-[#F4B63F]/[0.06] p-3 text-[13px] sm:text-xs leading-relaxed text-[#cfd3d6]">
                {question.hints.join(" ")}
              </p>
            )}
          </div>
        )}

        {onStartCoding && (
          <div className="pt-2">
            <button
              type="button"
              onClick={onStartCoding}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#04201b] rounded-lg transition-all"
              style={{
                background: "linear-gradient(100deg,#FFCB5C,#F4B63F)",
                boxShadow: "0 4px 16px -4px rgba(244,182,63,0.45)",
              }}
            >
              <Code2 className="h-4 w-4" />
              Open Code Editor
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProblemPanel;
