interface DifficultySelectorProps {
  selectedDifficulty: "easy" | "medium" | "hard" | null;
  onDifficultySelect: (difficulty: "easy" | "medium" | "hard") => void;
  disabled?: boolean;
  unavailable?: Array<"easy" | "medium" | "hard">;
}

const levels = [
  { value: "easy" as const, label: "Easy", dots: 1, accent: "var(--teal)" },
  { value: "medium" as const, label: "Medium", dots: 2, accent: "var(--amber)" },
  { value: "hard" as const, label: "Hard", dots: 3, accent: "var(--coral)" },
];

export const DifficultySelector = ({
  selectedDifficulty,
  onDifficultySelect,
  disabled = false,
  unavailable = [],
}: DifficultySelectorProps) => {
  return (
    <div
      className="mx-auto grid w-full max-w-xl grid-cols-3 gap-2"
      role="group"
      aria-label="Choose difficulty"
    >
      {levels.map((lvl) => {
        const active = selectedDifficulty === lvl.value;
        return (
          <button
            key={lvl.value}
            type="button"
            onClick={() => onDifficultySelect(lvl.value)}
            disabled={disabled || unavailable.includes(lvl.value)}
            title={
              unavailable.includes(lvl.value) ? "No Arena questions at this level yet" : undefined
            }
            aria-pressed={active}
            className="relative flex min-h-12 items-center justify-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              background: active ? "var(--fg)" : "var(--panel)",
              border: `2px solid ${active ? "var(--fg)" : "var(--line)"}`,
              color: active ? "var(--panel)" : "var(--fg)",
            }}
          >
            <span className="flex items-center gap-0.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full transition-colors duration-300"
                  style={{
                    background:
                      i < lvl.dots ? (active ? "var(--panel)" : lvl.accent) : "var(--line)",
                  }}
                />
              ))}
            </span>
            {lvl.label}
          </button>
        );
      })}
    </div>
  );
};
