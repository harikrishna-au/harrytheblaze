import { Crown, Gem, Sparkles, Ticket } from "lucide-react";
import type { Tier } from "@/hooks/usePremiumStatus";

/**
 * Each kind of member looks different:
 * free     → an orange "Get a pass" call to action
 * drive    → green ticket with the days left (red in the last week)
 * season   → gold gem
 * founder  → dark crown on a gold chip ("Founding member": bought lifetime before passes)
 * premium  → plain chip (old monthly plan or a manual unlock)
 */
/** Founding members: real gold, the same in light and dark mode. */
export const GOLD = "linear-gradient(135deg, #fdeeb5 0%, #f3cd63 45%, #dca935 100%)";
export const GOLD_INK = "#4a3300";
export const GOLD_EDGE = "#c8961f";

export const TIER_LOOK: Record<
  Tier,
  { label: string; color: string; bg: string; ring: string; Icon: typeof Ticket }
> = {
  free: {
    label: "Get a pass",
    color: "var(--agni-text)",
    bg: "transparent",
    ring: "var(--line-strong)",
    Icon: Sparkles,
  },
  drive: {
    label: "Drive Pass",
    color: "var(--tulsi)",
    bg: "color-mix(in srgb, var(--tulsi) 12%, transparent)",
    ring: "var(--tulsi)",
    Icon: Ticket,
  },
  season: {
    label: "Season Pass",
    color: "var(--haldi)",
    bg: "color-mix(in srgb, var(--haldi) 14%, transparent)",
    ring: "var(--haldi)",
    Icon: Gem,
  },
  founder: {
    label: "Founding member",
    color: GOLD_INK,
    bg: GOLD,
    ring: GOLD_EDGE,
    Icon: Crown,
  },
  premium: {
    label: "Premium",
    color: "var(--ink)",
    bg: "var(--raised)",
    ring: "var(--line-strong)",
    Icon: Gem,
  },
};

export default function PassBadge({
  tier,
  daysLeft,
  onClick,
  compact,
}: {
  tier: Tier;
  daysLeft: number | null;
  onClick?: () => void;
  compact?: boolean;
}) {
  const look = TIER_LOOK[tier];
  const ending = tier === "drive" && daysLeft !== null && daysLeft <= 7;
  const color = ending ? "var(--sindoor)" : look.color;
  const detail =
    (tier === "drive" || tier === "season") && daysLeft !== null ? `${daysLeft}d left` : null;
  const text = compact && tier !== "free" ? (detail ?? look.label) : look.label;
  const title =
    tier === "free"
      ? "See the passes"
      : `${look.label}${detail ? `, ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left` : tier === "founder" ? ", Season Pass that never ends" : ""}`;
  const style = {
    color,
    background: look.bg,
    borderColor: ending ? "var(--sindoor)" : look.ring,
  };
  const cls =
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[12px] font-semibold leading-none";
  const body = (
    <>
      <look.Icon className="h-3.5 w-3.5" aria-hidden />
      <span>{text}</span>
      {!compact && detail && <span className="opacity-75">· {detail}</span>}
    </>
  );
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={`${cls} hover:opacity-90`}
      style={style}
      title={title}
      aria-label={title}
    >
      {body}
    </button>
  ) : (
    <span className={cls} style={style} title={title}>
      {body}
    </span>
  );
}
