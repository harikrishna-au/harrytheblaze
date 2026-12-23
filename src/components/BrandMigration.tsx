import { useEffect, useState } from "react";
import { ArrowRight, Pause, Play, Sparkles, X } from "lucide-react";
import BuntyClip from "@/components/BuntyClip";
import { buntyReact, type BuntyMood } from "@/lib/bunty";

const NEW_ORIGIN = "https://www.youreselected.in";
const MIGRATION_QUERY_KEY = "migrated";
const MIGRATION_QUERY_VAL = "harrytheblaze";
const NOTICE_SESSION_KEY = "htb_migrated_notice_shown";
const REDIRECT_MS = 3200;

/**
 * True when running on the legacy harrytheblaze.site domain (or when ?preview-migration=1
 * is explicitly passed on any host for testing).
 */
export function isLegacyBrandHost(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  if (host === "harrytheblaze.site" || host.endsWith(".harrytheblaze.site")) return true;
  return new URLSearchParams(window.location.search).get("preview-migration") === "1";
}

export function buildMigratedUrl(): string {
  const url = new URL(
    window.location.pathname + window.location.search + window.location.hash,
    NEW_ORIGIN,
  );
  url.searchParams.delete("preview-migration");
  url.searchParams.set(MIGRATION_QUERY_KEY, MIGRATION_QUERY_VAL);
  return url.toString();
}

/**
 * Full-screen transition shown on harrytheblaze.site with animated Bunty clips explaining
 * the rebrand to you're selected (youreselected.in) before automatically navigating there.
 */
export function BrandMigrationGate() {
  const targetUrl = buildMigratedUrl();
  const [mood, setMood] = useState<BuntyMood>("wave");
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => setMood("jump"), 1400);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (paused) return;
    const stepMs = 50;
    const started = Date.now() - (progress / 100) * REDIRECT_MS;
    const timer = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - started) / REDIRECT_MS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        window.location.replace(targetUrl);
      }
    }, stepMs);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, targetUrl]);

  return (
    <div
      className="fixed inset-0 z-[500] flex min-h-dvh flex-col items-center justify-center overflow-y-auto px-4 py-8 text-[#130E0B]"
      style={{
        backgroundColor: "#F7F5EF",
        backgroundImage: "radial-gradient(circle at 1px 1px, #CECAC2 1px, transparent 1.5px)",
        backgroundSize: "24px 24px",
      }}
    >
      <div className="w-full max-w-lg border-2 border-[#130E0B] bg-[#FDFCF9] p-5 shadow-[6px_6px_0_#130E0B] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CECAC2] pb-3">
          <span className="inline-flex items-center gap-1.5 border border-[#130E0B] bg-[#F25820] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#130E0B]">
            <Sparkles className="h-3 w-3" aria-hidden />
            We moved to a new home
          </span>
          <span className="font-mono text-xs font-semibold text-[#564B42]">
            harrytheblaze.site → youreselected.in
          </span>
        </div>

        <div className="mt-5 flex flex-col items-center gap-4 text-center">
          <button
            type="button"
            onClick={() => setMood((m) => (m === "high-five" ? "jump" : "high-five"))}
            aria-label="Bunty celebrates our move to you're selected"
            className="w-36 sm:w-44 cursor-pointer select-none border-2 border-[#130E0B] bg-white p-1 shadow-[4px_4px_0_#130E0B] overflow-hidden"
          >
            <BuntyClip
              mood={mood}
              loop
              label="Bunty welcomes you to you’re selected"
              className="w-full"
            />
          </button>

          <div
            role="status"
            aria-live="polite"
            className="inline-block rounded-2xl bg-[#15140F] px-3.5 py-2 text-xs sm:text-[13px] font-medium text-[#F7F5EF]"
          >
            <span className="mr-1.5 font-bold uppercase tracking-wider text-[#F4B63F]">Bunty:</span>
            Harry the Blaze has a new name — follow me to <b>youreselected.in</b>!
          </div>

          <h1 className="font-display text-[clamp(1.65rem,6vw,2.5rem)] font-normal uppercase leading-[1.04]">
            Harry the Blaze is now{" "}
            <span className="inline-block bg-[#F25820] px-1.5 text-[#130E0B]">you’re selected</span>
          </h1>

          <p className="max-w-md text-[14.5px] leading-relaxed text-[#29231D]">
            We changed our brand name and migrated from <b>harrytheblaze.site</b> to{" "}
            <b>youreselected.in</b>. Your account, coding progress, streak, and placement plan stay
            intact.
          </p>
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] font-semibold text-[#564B42]">
            <span>{paused ? "Auto-redirect paused" : "Redirecting to youreselected.in…"}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div
            className="h-2.5 w-full overflow-hidden border border-[#130E0B] bg-[#E9E4DA]"
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Redirect progress to youreselected.in"
          >
            <div
              className="h-full bg-[#F25820] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <a
            href={targetUrl}
            onClick={(e) => {
              e.preventDefault();
              window.location.replace(targetUrl);
            }}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 border-2 border-[#130E0B] bg-[#F25820] px-5 py-2.5 text-sm font-bold text-[#130E0B] shadow-[3px_3px_0_#130E0B] hover:brightness-105"
          >
            Continue to youreselected.in <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#130E0B] bg-[#FDFCF9] px-3.5 py-2 text-xs font-semibold text-[#130E0B] hover:bg-[#E9E4DA]"
          >
            {paused ? (
              <Play className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <Pause className="h-3.5 w-3.5" aria-hidden />
            )}
            {paused ? "Resume" : "Pause"}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Dismissible notice displayed on youreselected.in when a visitor arrives from harrytheblaze.site
 * (via ?migrated=harrytheblaze or referrer) so they immediately understand the rebrand.
 */
export function BrandMigratedNotice() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      if (sessionStorage.getItem(NOTICE_SESSION_KEY) === "dismissed") return false;
      const params = new URLSearchParams(window.location.search);
      const fromParam = params.get(MIGRATION_QUERY_KEY) === MIGRATION_QUERY_VAL;
      const fromRef = document.referrer.toLowerCase().includes("harrytheblaze");
      const activeFlag = sessionStorage.getItem(NOTICE_SESSION_KEY) === "active";
      return fromParam || fromRef || activeFlag;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(NOTICE_SESSION_KEY, "active");
      const url = new URL(window.location.href);
      if (url.searchParams.has(MIGRATION_QUERY_KEY)) {
        url.searchParams.delete(MIGRATION_QUERY_KEY);
        window.history.replaceState({}, "", url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore URL/storage restrictions */
    }
    const timer = window.setTimeout(() => {
      buntyReact("wave", "Welcome to you’re selected — formerly Harry the Blaze!");
    }, 900);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(NOTICE_SESSION_KEY, "dismissed");
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      role="region"
      aria-label="Brand migration notice"
      className="fixed left-3 right-3 top-3 z-[220] mx-auto max-w-xl border-2 border-[#130E0B] bg-[#FDFCF9] p-3 text-[#130E0B] shadow-[4px_4px_0_#130E0B] sm:p-4"
    >
      <div className="flex items-start gap-3">
        <div className="h-14 w-14 shrink-0 overflow-hidden border border-[#130E0B] bg-white">
          <BuntyClip mood="thumbs" loop label="Bunty confirms our migration" className="w-full" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="inline-block bg-[#F25820] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#130E0B]">
            Brand updated
          </p>
          <p className="mt-1 text-sm font-bold leading-snug">
            Harry the Blaze is now you’re selected (youreselected.in)
          </p>
          <p className="mt-0.5 text-xs leading-snug text-[#564B42]">
            We rebranded and migrated here—your account, plan, and solved problems stay the same.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss migration notice"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[#130E0B] bg-[#F7F5EF] text-[#130E0B] hover:bg-[#E9E4DA]"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
