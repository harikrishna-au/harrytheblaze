import { useMemo, useState } from "react";
import { Check, Copy, Download, Flame, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { SKILLS, addDays, type Company, type SkillId } from "@/lib/companies";
import type { ReadinessSummary } from "./diagnostic";

interface Props {
  company: Company;
  daysLeft: number;
  today: string;
  streakCount: number;
  doneDates: string[];
  activityDates: string[];
  summary: ReadinessSummary;
  topGapSkill?: SkillId;
  onClose: () => void;
}

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

async function renderSharePng(data: {
  companyName: string;
  daysLeft: number;
  summary: ReadinessSummary;
  streakCount: number;
  last7: Array<{ label: string; active: boolean }>;
  focusLabel: string;
}): Promise<Blob | null> {
  const w = 1080;
  const h = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Background paper + subtle star-chart dot grid
  ctx.fillStyle = "#F7F5EF";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#CECAC2";
  for (let x = 24; x < w; x += 36) {
    for (let y = 24; y < h; y += 36) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Offset shadow + card frame
  ctx.fillStyle = "#130E0B";
  ctx.fillRect(72, 72, w - 120, h - 120);
  ctx.fillStyle = "#FDFCF9";
  ctx.fillRect(56, 56, w - 120, h - 120);
  ctx.strokeStyle = "#130E0B";
  ctx.lineWidth = 6;
  ctx.strokeRect(56, 56, w - 120, h - 120);

  // Flame top header bar
  ctx.fillStyle = "#F25820";
  ctx.fillRect(56, 56, w - 120, 128);
  ctx.strokeRect(56, 56, w - 120, 128);

  ctx.fillStyle = "#130E0B";
  ctx.font = "bold 28px Inter, system-ui, sans-serif";
  ctx.fillText("WEEKLY PLACEMENT SCORECARD", 104, 114);
  ctx.font = "600 26px Inter, system-ui, sans-serif";
  ctx.fillText("youreselected.in", 104, 154);

  // Target badge
  ctx.fillStyle = "#130E0B";
  ctx.font = "bold 54px Inter, system-ui, sans-serif";
  ctx.fillText(data.companyName, 104, 278);
  ctx.fillStyle = "#564B42";
  ctx.font = "600 32px Inter, system-ui, sans-serif";
  ctx.fillText(`${Math.max(0, data.daysLeft)} days to drive`, 104, 326);

  // Readiness big box
  ctx.fillStyle = "#F7F5EF";
  ctx.fillRect(104, 384, w - 216, 290);
  ctx.lineWidth = 4;
  ctx.strokeRect(104, 384, w - 216, 290);

  ctx.fillStyle = "#564B42";
  ctx.font = "bold 26px Inter, system-ui, sans-serif";
  ctx.fillText("CURRENT READINESS", 140, 442);

  ctx.fillStyle = "#130E0B";
  ctx.font = "800 132px Inter, system-ui, sans-serif";
  ctx.fillText(`${data.summary.current}%`, 140, 576);

  // Tier badge
  ctx.fillStyle = "#F25820";
  ctx.fillRect(140, 602, 260, 46);
  ctx.strokeRect(140, 602, 260, 46);
  ctx.fillStyle = "#130E0B";
  ctx.font = "bold 24px Inter, system-ui, sans-serif";
  ctx.fillText(data.summary.tier.toUpperCase(), 160, 633);

  if (data.summary.baseline !== null) {
    ctx.fillStyle = "#21763C";
    ctx.font = "bold 28px Inter, system-ui, sans-serif";
    const sign = data.summary.delta >= 0 ? "+" : "";
    ctx.fillText(`Baseline ${data.summary.baseline}% (${sign}${data.summary.delta}%)`, 430, 634);
  }

  // Last 7 days strip
  ctx.fillStyle = "#130E0B";
  ctx.font = "bold 28px Inter, system-ui, sans-serif";
  ctx.fillText(`LAST 7 DAYS · ${data.streakCount} DAY STREAK`, 104, 760);

  const cellW = 104;
  const gap = 18;
  data.last7.forEach((d, idx) => {
    const x = 104 + idx * (cellW + gap);
    const y = 796;
    ctx.fillStyle = d.active ? "#F25820" : "#E9E4DA";
    ctx.fillRect(x, y, cellW, 112);
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, cellW, 112);

    ctx.fillStyle = "#130E0B";
    ctx.font = "bold 22px Inter, system-ui, sans-serif";
    ctx.fillText(d.label.toUpperCase(), x + 22, y + 40);
    ctx.font = "bold 36px Inter, system-ui, sans-serif";
    ctx.fillText(d.active ? "✓" : "·", x + 38, y + 88);
  });

  // Next focus
  ctx.fillStyle = "#29231D";
  ctx.font = "bold 26px Inter, system-ui, sans-serif";
  ctx.fillText("NEXT FOCUS", 104, 998);
  ctx.fillStyle = "#130E0B";
  ctx.font = "700 38px Inter, system-ui, sans-serif";
  ctx.fillText(data.focusLabel, 104, 1052);

  // Disclaimer footer
  ctx.fillStyle = "#564B42";
  ctx.font = "500 22px Inter, system-ui, sans-serif";
  ctx.fillText("Independent student placement prep · Built on youreselected.in", 104, h - 110);

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

export default function WeeklyShareCard({
  company,
  daysLeft,
  today,
  streakCount,
  doneDates,
  activityDates,
  summary,
  topGapSkill,
  onClose,
}: Props) {
  const [busy, setBusy] = useState(false);

  const last7 = useMemo(() => {
    const allActive = new Set([...doneDates, ...activityDates]);
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDays(today, i - 6);
      const dayIdx = new Date(`${iso}T00:00:00`).getDay();
      return {
        iso,
        label: WEEKDAY_SHORT[dayIdx],
        active: allActive.has(iso),
      };
    });
  }, [today, doneDates, activityDates]);

  const focusLabel = topGapSkill ? SKILLS[topGapSkill].label : "Mock rounds & revision";
  const shareText = `${company.name} prep check-in: ${summary.current}% readiness (${summary.tier}), ${streakCount}-day streak, ${Math.max(0, daysLeft)} days to go. Next focus: ${focusLabel}. Practicing on youreselected.in`;

  const handleDownload = async () => {
    setBusy(true);
    try {
      const blob = await renderSharePng({
        companyName: company.name,
        daysLeft,
        summary,
        streakCount,
        last7,
        focusLabel,
      });
      if (!blob) throw new Error("Canvas failed");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `readiness-${company.id}-${today}.png`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Readiness card downloaded");
    } catch {
      toast.error("Could not generate PNG card");
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${company.name} Placement Readiness`,
          text: shareText,
        });
        return;
      }
      await navigator.clipboard.writeText(shareText);
      toast.success("Progress summary copied");
    } catch {
      /* user cancelled share */
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-h"
      className="fixed inset-0 z-[260] flex items-center justify-center bg-[var(--ink)]/70 p-4"
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto border-2 border-[var(--line-strong)] bg-[var(--surface)] shadow-[6px_6px_0_var(--line-strong)]">
        <div className="flex items-center justify-between border-b border-[var(--line-strong)] bg-[var(--agni)] px-4 py-3 text-[var(--on-agni)]">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.1em]">
              Weekly progress card
            </p>
            <h2 id="share-card-h" className="font-display text-xl uppercase leading-none">
              {company.name} · {Math.max(0, daysLeft)}d to go
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share card"
            className="flex h-9 w-9 items-center justify-center border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)]"
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="border border-[var(--line)] bg-[var(--ground)] p-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="ws-faint">Current readiness</p>
                <p className="font-display text-5xl leading-none">{summary.current}%</p>
              </div>
              <div className="text-right">
                <span className="inline-block border border-[var(--line-strong)] bg-[var(--agni)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--on-agni)]">
                  {summary.tier}
                </span>
                {summary.baseline !== null && (
                  <p className="mt-1 font-mono text-xs font-semibold text-[var(--tulsi)]">
                    Baseline {summary.baseline}% ({summary.delta >= 0 ? "+" : ""}
                    {summary.delta}%)
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-2 flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--ink-2)]">
                <Flame size={14} className="text-[var(--agni)]" aria-hidden />
                Last 7 days · {streakCount} day streak
              </p>
              <div className="grid grid-cols-7 gap-1.5">
                {last7.map((d) => (
                  <div
                    key={d.iso}
                    className={`flex flex-col items-center justify-center border py-2 text-xs ${
                      d.active
                        ? "border-[var(--line-strong)] bg-[var(--agni)] text-[var(--on-agni)] font-bold"
                        : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink-3)]"
                    }`}
                  >
                    <span className="font-mono text-[10px]">{d.label}</span>
                    <span className="mt-1">
                      {d.active ? <Check size={14} strokeWidth={3} aria-hidden /> : "·"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-3 text-xs text-[var(--ink-2)]">
              <span className="font-semibold text-[var(--ink)]">Next focus:</span> {focusLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownload}
              disabled={busy}
              className="ws-btn primary flex-1 justify-center"
            >
              <Download size={16} aria-hidden />
              {busy ? "Rendering…" : "Download PNG"}
            </button>
            <button type="button" onClick={handleShare} className="ws-btn flex-1 justify-center">
              {typeof navigator !== "undefined" && "share" in navigator ? (
                <Share2 size={16} aria-hidden />
              ) : (
                <Copy size={16} aria-hidden />
              )}
              {typeof navigator !== "undefined" && "share" in navigator
                ? "Share summary"
                : "Copy text"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
