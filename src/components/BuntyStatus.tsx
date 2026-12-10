import type { ReactNode } from "react";
import BuntyClip from "@/components/BuntyClip";
import type { BuntyMood } from "@/lib/bunty";

type State = "loading" | "error" | "offline" | "empty" | "not-found";

type Props = {
  state: State;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
};

const moods: Record<State, BuntyMood> = {
  loading: "think",
  error: "sad",
  offline: "nervous",
  empty: "look-center",
  "not-found": "shock",
};

/** Shared state for waiting, network trouble and missing content. No voice or sound. */
export default function BuntyStatus({
  state,
  title,
  description,
  action,
  compact = false,
  className = "",
}: Props) {
  const mood = moods[state];
  return (
    <div
      role={state === "error" || state === "offline" ? "alert" : "status"}
      aria-live={state === "error" || state === "offline" ? "assertive" : "polite"}
      className={`flex flex-col items-center justify-center text-center text-[var(--color-ink)] ${compact ? "gap-2 py-4" : "min-h-[300px] gap-4 px-5 py-12"} ${className}`}
    >
      <div
        className={`rounded-full ${compact ? "w-20" : "w-36 sm:w-44"}`}
        style={{
          background:
            "radial-gradient(circle, white 15%, rgba(255,255,255,.84) 43%, transparent 73%)",
        }}
      >
        <BuntyClip
          mood={mood}
          loop={state === "loading" || state === "offline"}
          label={`Bunty ${mood.replace(/-/g, " ")}`}
          className="w-full"
        />
      </div>
      <h2
        className={`${compact ? "text-base" : "text-2xl sm:text-3xl"} font-display uppercase leading-tight`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`max-w-[40ch] text-[var(--color-muted)] ${compact ? "text-sm" : "text-base"}`}
        >
          {description}
        </p>
      )}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
