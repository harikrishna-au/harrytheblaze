import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { ArrowRight, X } from "lucide-react";

/**
 * The product tour. It lives in the app shell, so it can walk the student through the real screens: it changes page,
 * waits for the target to appear, spotlights it, and explains it. Start it from the Tour button in the top bar or by
 * dispatching the `htb-start-tour` event. When it ends it dispatches `htb-tour-closed`.
 */
export const START_TOUR_EVENT = "htb-start-tour";
export const TOUR_CLOSED_EVENT = "htb-tour-closed";
const SEEN_KEY = "has_seen_tour_v1";

type Placement = "below" | "above" | "right" | "left";

interface Step {
  id: string;
  chapter: string;
  title: string;
  body: string;
  /** Short hint shown as a key cap, e.g. the shortcut. */
  keys?: string;
  route?: string;
  target?: string;
  /** Used instead of `target` on narrow screens, where the sidebar becomes the bottom bar. */
  targetNarrow?: string;
  placement?: Placement;
  /** Needs a signed-in student: skipped for visitors. */
  private?: boolean;
  desktopOnly?: boolean;
  kind?: "welcome" | "finale";
}

const STEPS: Step[] = [
  { id: "welcome", kind: "welcome", chapter: "Welcome", title: "Let's get you placed", body: "A one-minute walk through every corner of the app. We'll open the real screens as we go." },
  { id: "search", chapter: "Find your way", title: "One search for everything", body: "Problems, games, companies, tools. Type a word and jump straight there.", keys: "/", target: ".ws-search", placement: "below" },
  { id: "nav", chapter: "Find your way", title: "Your map", body: "Five groups: Start here, Practice, Prepare for a company, Interview and Learn. The orange block marks where you are.", target: ".ws-nav", targetNarrow: ".ws-tabs", placement: "right" },
  { id: "collapse", chapter: "Find your way", title: "Need more room?", body: "Collapse the sidebar down to icons. Hover an icon to see its name.", keys: "[", target: ".ws-collapse", placement: "right", desktopOnly: true },
  { id: "today", chapter: "Practice", title: "Keep the flame lit", body: "Today gives you one problem a day. Solve it, tick it, and your streak grows. Small and daily beats big and rare.", route: "/today", target: ".ws-streak", placement: "below" },
  { id: "problems", chapter: "Practice", title: "Every problem, by topic", body: "Easy to hard, with a progress bar per topic. Filter by difficulty and tick off what you've solved.", route: "/coding-questions", target: "#main h1", placement: "below" },
  { id: "games", chapter: "Practice", title: "12 timed games", body: "Modelled on the cognitive rounds big companies use. Your best score is saved on each card, so you can beat it.", route: "/games", private: true, target: "#onboarding-tr-group", placement: "above" },
  { id: "companies", chapter: "Prepare", title: "Pick your company", body: "See what each company tests, the rounds in order, and build a day-by-day plan to your drive date.", route: "/companies", target: "#main h1", placement: "below" },
  { id: "tools", chapter: "Prepare", title: "All tools, one page", body: "Forgot where something is? This page lists every tool by section, from resume builder to job match.", route: "/dashboard", private: true, target: '.ws-nav a[href="/dashboard"]', placement: "right", desktopOnly: true },
  { id: "ai", chapter: "Interview", title: "Mock interview, instant feedback", body: "Answer a live AI interviewer on HR and technical questions and see how you score on clarity and confidence.", route: "/dashboard", private: true, target: "#onboarding-ai-card", placement: "above" },
  { id: "connect", chapter: "Interview", title: "Talk to someone who got in", body: "Book 20 minutes with a senior who recently cleared a similar process. Real answers, not guesses.", route: "/dashboard", private: true, target: "#onboarding-connect-card", placement: "above" },
  { id: "theme", chapter: "Make it yours", title: "Light or dark", body: "Switch the whole app to whatever is easier on your eyes. We remember your choice.", target: '.ws-top button[aria-label*="theme"]', placement: "below" },
  { id: "support", chapter: "Help is here", title: "Stuck? Tap the bubble", body: "A payment that didn't go through, a problem that looks wrong, or just a question: message us from this button in the corner, on any page.", target: "[data-support-fab]", placement: "left" },
  { id: "finale", kind: "finale", chapter: "You're set", title: "That's the whole app", body: "Start with today's problem. One a day is all it takes." },
];

const CARD_W = 400;
const CARD_H = 290;
const PAD = 10;
const GAP = 18;
const CHAPTERS = Array.from(new Set(STEPS.map((s) => s.chapter)));

interface Box { top: number; left: number; width: number; height: number }

const useNarrow = () => {
  const [narrow, set] = useState(() => window.innerWidth < 1024);
  useEffect(() => {
    const on = () => set(window.innerWidth < 1024);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return narrow;
};

const Confetti = () => {
  const bits = useMemo(
    () => Array.from({ length: 44 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.5,
      dur: 1.6 + Math.random() * 1.4,
      size: 6 + Math.random() * 8,
      rot: Math.random() * 360,
      color: ["var(--color-accent)", "var(--color-ink)", "var(--color-agni-text)", "var(--color-paper-2)"][i % 4],
    })),
    [],
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      {bits.map((b, i) => (
        <span key={i} className="htb-confetti" style={{ left: `${b.left}%`, width: b.size, height: b.size * 1.6, background: b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, ["--r" as string]: `${b.rot}deg` }} />
      ))}
    </div>
  );
};

export default function GuidedTour() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const { isSignedIn } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const narrow = useNarrow();
  const nextRef = useRef<HTMLButtonElement>(null);

  const steps = useMemo(
    () => STEPS.filter((s) => !(s.private && !isSignedIn) && !(s.desktopOnly && narrow)),
    [isSignedIn, narrow],
  );
  const step = steps[Math.min(i, steps.length - 1)];

  const close = useCallback((finished: boolean) => {
    setOpen(false);
    try { localStorage.setItem(SEEN_KEY, "true"); } catch { /* storage unavailable */ }
    window.dispatchEvent(new CustomEvent(TOUR_CLOSED_EVENT, { detail: { finished } }));
  }, []);

  // A link like /today?tour=1 opens the tour on load (`&tourStep=4` starts partway), handy for sharing and for checking a step.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("tour") === "1") { setI(Math.max(0, Number(q.get("tourStep")) || 0)); setOpen(true); }
  }, []);

  useEffect(() => {
    const start = () => { setI(0); setBox(null); setOpen(true); };
    window.addEventListener(START_TOUR_EVENT, start);
    return () => window.removeEventListener(START_TOUR_EVENT, start);
  }, []);

  // Change page when the step lives on another one.
  useEffect(() => {
    if (!open || !step?.route) return;
    if (pathname !== step.route) nav(step.route);
  }, [open, step, pathname, nav]);

  // Follow the target every frame: it may not exist yet (page loading), it moves with scroll and animation.
  useEffect(() => {
    if (!open || !step) return;
    const sel = narrow && step.targetNarrow ? step.targetNarrow : step.target;
    let raf = 0;
    let scrolled = "";
    const loop = () => {
      setVp((v) => (v.w === window.innerWidth && v.h === window.innerHeight ? v : { w: window.innerWidth, h: window.innerHeight }));
      const el = sel ? document.querySelector<HTMLElement>(sel) : null;
      const onRoute = !step.route || window.location.pathname === step.route;
      if (el && onRoute) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          if (scrolled !== sel && !el.closest("header, aside, nav") && getComputedStyle(el).position !== "fixed") {
            scrolled = sel!;
            el.scrollIntoView({ block: "center", behavior: "smooth" });
          }
          setBox((b) => (b && b.top === r.top && b.left === r.left && b.width === r.width && b.height === r.height ? b : { top: r.top, left: r.left, width: r.width, height: r.height }));
        } else setBox(null);
      } else setBox(null);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [open, step, narrow]);

  const next = useCallback(() => {
    if (i >= steps.length - 1) close(true);
    else setI(i + 1);
  }, [i, steps.length, close]);
  const back = useCallback(() => setI((n) => Math.max(0, n - 1)), []);

  useEffect(() => {
    if (!open) return;
    nextRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(false);
      else if (e.key === "ArrowRight" || e.key === "Enter") { if (document.activeElement?.tagName !== "BUTTON") next(); }
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, i, next, back, close]);

  if (!open || !step) return null;

  const centered = step.kind === "welcome" || step.kind === "finale" || !box;
  const spot = !centered && box ? { top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 } : null;

  let cardStyle: React.CSSProperties;
  if (centered || vp.w < 640) {
    cardStyle = vp.w < 640
      ? { left: 12, right: 12, bottom: 12 }
      : { left: "50%", top: "50%", width: Math.min(step.kind ? 460 : CARD_W, vp.w - 32), transform: "translate(-50%, -50%)" };
  } else {
    const w = Math.min(CARD_W, vp.w - 32);
    const s = spot!;
    const fits: Record<Placement, React.CSSProperties | null> = {
      below: s.top + s.height + GAP + CARD_H < vp.h ? { top: s.top + s.height + GAP, left: Math.min(Math.max(16, s.left), vp.w - w - 16) } : null,
      above: s.top - GAP - CARD_H > 8 ? { top: s.top - GAP - CARD_H, left: Math.min(Math.max(16, s.left), vp.w - w - 16) } : null,
      right: s.left + s.width + GAP + w < vp.w ? { left: s.left + s.width + GAP, top: Math.min(Math.max(16, s.top), vp.h - CARD_H - 16) } : null,
      left: s.left - GAP - w > 8 ? { left: s.left - GAP - w, top: Math.min(Math.max(16, s.top + s.height - CARD_H), vp.h - CARD_H - 16) } : null,
    };
    const order: Placement[] = [step.placement ?? "below", "below", "above", "right", "left"];
    const pick = order.map((p) => fits[p]).find(Boolean);
    cardStyle = { width: w, ...(pick ?? { left: 16, top: 16 }) };
  }

  const chapterIdx = CHAPTERS.indexOf(step.chapter);
  const last = i === steps.length - 1;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="gt-title" className="fixed inset-0 z-[300]">
      {spot ? (
        <>
          <div
            aria-hidden
            className="pointer-events-none fixed transition-[top,left,width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={{ ...spot, boxShadow: "0 0 0 9999px color-mix(in oklab, var(--color-ink) 68%, transparent)", outline: "3px solid var(--color-accent)", outlineOffset: 2 }}
          />
          <div aria-hidden className="htb-pulse pointer-events-none fixed transition-[top,left,width,height] duration-500 motion-reduce:transition-none" style={spot} />
        </>
      ) : (
        <div aria-hidden className="fixed inset-0" style={{ background: "color-mix(in oklab, var(--color-ink) 68%, transparent)" }} />
      )}

      {step.kind === "finale" && <Confetti />}

      <div
        key={step.id}
        className="htb-card fixed border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] p-6 text-[var(--color-ink)] shadow-[6px_6px_0_var(--color-ink)]"
        style={cardStyle}
      >
        {step.kind === "welcome" && <div aria-hidden className="htb-burst" />}

        <div className="relative flex items-center justify-between gap-4">
          <p className="inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.12em]">
            <span className="bg-[var(--color-accent)] px-2 py-0.5">{step.chapter}</span>
            <span className="tabular-nums text-[var(--color-muted)]">{String(i + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}</span>
          </p>
          <button onClick={() => close(false)} aria-label="Close tour" className="-m-1 p-1 hover:bg-[var(--color-paper-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div id="gt-title" role="heading" aria-level={2} className={`relative mt-4 font-display font-normal uppercase leading-[1.02] ${step.kind ? "text-[2.5rem]" : "text-[1.9rem]"}`}>
          {step.title}
        </div>
        <p className="relative mt-3 text-[15px] leading-relaxed text-[var(--color-ink)]">{step.body}</p>
        {step.keys && (
          <p className="relative mt-3 text-[13px] text-[var(--color-muted)]">
            Shortcut <kbd className="ml-1 inline-flex h-6 min-w-6 items-center justify-center border-2 border-[var(--color-ink)] bg-[var(--color-paper-2)] px-1.5 font-mono text-xs font-bold text-[var(--color-ink)]">{step.keys}</kbd>
          </p>
        )}

        {/* One segment per chapter, filling as you move through the tour. */}
        <div className="relative mt-5 flex gap-1.5" aria-hidden>
          {CHAPTERS.map((c, n) => (
            <span key={c} className="h-1.5 flex-1 bg-[var(--color-rule)]">
              <span className="block h-full bg-[var(--color-accent)] transition-[width] duration-500" style={{ width: n < chapterIdx ? "100%" : n === chapterIdx ? "55%" : "0%" }} />
            </span>
          ))}
        </div>

        <div className="relative mt-5 flex items-center justify-between gap-3">
          <button onClick={() => close(false)} className="text-[14px] font-medium text-[var(--color-muted)] underline decoration-[var(--color-rule)] underline-offset-4 hover:text-[var(--color-ink)]">
            {step.kind === "finale" ? "Close" : "Skip tour"}
          </button>
          <div className="flex items-center gap-2">
            {i > 0 && step.kind !== "finale" && (
              <button onClick={back} className="px-3 py-2 text-[15px] font-medium underline decoration-[var(--color-rule)] underline-offset-4 hover:decoration-[var(--color-ink)]">Back</button>
            )}
            {step.kind === "finale" ? (
              <button
                ref={nextRef}
                onClick={() => { close(true); nav("/today"); }}
                className="inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-5 py-2.5 text-[15px] font-semibold shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:translate-x-px hover:translate-y-px active:translate-x-0.5 active:translate-y-0.5"
              >
                Start with today's problem <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            ) : (
              <button
                ref={nextRef}
                onClick={next}
                className="inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-5 py-2.5 text-[15px] font-semibold shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:translate-x-px hover:translate-y-px active:translate-x-0.5 active:translate-y-0.5"
              >
                {step.kind === "welcome" ? "Start the tour" : last ? "Done" : "Next"} <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
