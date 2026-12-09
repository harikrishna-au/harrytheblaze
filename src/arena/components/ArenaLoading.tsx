import type { ReactNode } from "react";
import BackgroundEffects from "@/arena/components/BackgroundEffects";
import BuntyClip from "@/components/BuntyClip";
import type { BuntyMood } from "@/lib/bunty";

type Props = {
  title?: string;
  subtitle?: ReactNode;
  statusText?: string;
  showProgress?: boolean;
  centerpiece?: ReactNode;
  mood?: BuntyMood;
  children?: ReactNode;
};

/** Full-screen waiting scene (queue, countdown): Bunty fidgets nervously while you wait for an opponent. */
const ArenaLoading = ({
  title = "Loading",
  subtitle,
  statusText,
  centerpiece,
  mood = "nervous",
  children,
}: Props) => (
  <div className="relative flex min-h-[calc(100dvh-56px)] flex-col items-center justify-center overflow-hidden px-4 py-10 text-center">
    <BackgroundEffects />
    {centerpiece ?? (
      <div
        className="mb-6 w-44 rounded-[32px] border-2 border-[var(--fg)] bg-[#F0EDE6] p-2"
        style={{ boxShadow: "5px 5px 0 var(--coral)" }}
      >
        <BuntyClip mood={mood} loop className="w-full" label="Bunty waits with you" />
      </div>
    )}
    <h1 className="font-display text-5xl text-[var(--fg)] sm:text-6xl">{title}</h1>
    {subtitle && (
      <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-widest text-[var(--fg-dim)]">
        {subtitle}
      </div>
    )}
    {statusText && (
      <p className="mt-5 font-mono-ct text-xs uppercase tracking-[0.2em] text-[var(--fg-faint)]">
        {statusText}
      </p>
    )}
    {children}
  </div>
);

export default ArenaLoading;
