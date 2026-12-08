import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { ArrowRight, Volume2, VolumeX, X } from "lucide-react";
import BuntyClip from "@/components/BuntyClip";
import GurujiClip from "@/components/GurujiClip";
import { COACH_NAME, greeting, type CoachId, type GurujiMood } from "@/lib/guruji";
import type { BuntyMood } from "@/lib/bunty";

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
  speaker?: CoachId;
  mood?: BuntyMood;
}

const STEPS: Step[] = [
  { id: "welcome", kind: "welcome", chapter: "Welcome", title: "Come on, I'll show you around", body: "I'm Bunty. We'll visit the real screens, meet your crew, and find the right place to start. Take it at your pace.", mood: "wave" },
  { id: "search", chapter: "Find your way", title: "Need something? Search here", body: "Look for a company, problem, game or tool from one place. Press slash on your keyboard to jump into search.", keys: "/", target: ".ws-search", placement: "below", mood: "point-up" },
  { id: "nav", chapter: "Find your way", title: "Here's your map", body: "Use these sections to move between practice, company prep and interviews. The highlighted item tells you where you are.", target: ".ws-nav", targetNarrow: ".ws-tabs", placement: "right", mood: "point-left" },
  { id: "today", chapter: "Practice", title: "Start small, keep going", body: "Today gives you a daily problem. Finish it, mark it done and watch your streak grow. A little practice often adds up.", route: "/today", target: ".ws-streak", placement: "below", mood: "fire" },
  { id: "problems", chapter: "Practice", title: "Practise by topic", body: "Here's the coding question library. Filter by difficulty, work through a topic and mark the problems you've solved.", route: "/coding-questions", target: "#main h1", placement: "below", mood: "think" },
  { id: "games", chapter: "Practice", title: "Try the timed games", body: "These games help you get used to the pace of cognitive rounds. Repeat a game to improve your own best score.", route: "/games", private: true, target: "#onboarding-tr-group", placement: "above", mood: "stopwatch" },
  { id: "arena", chapter: "Practice", title: "Solve with someone else", body: "In Arena, choose a friendly collaboration or a ranked duel, then pick a difficulty. You can also invite a friend to a private room.", route: "/arena", private: true, target: "#arena-setup-title", placement: "below", mood: "high-five" },
  { id: "companies", chapter: "Prepare", title: "Choose the company", body: "Start with the company you're facing. You'll see its rounds and the kind of practice to focus on before your drive.", route: "/companies", target: "#main h1", placement: "below", mood: "point-up" },
  { id: "plan", chapter: "Prepare", title: "Make a plan for your date", body: "Tell us the company, your drive date and how ready you feel. Your daily list then has a clear starting point.", route: "/plan", target: "#main h1", placement: "below", mood: "write" },
  { id: "call-guruji", chapter: "Meet your crew", title: "Guruji, you're up!", body: "I have a teacher for the days when you don't know what to practise. Let me introduce you to Guruji.", route: "/coaches", target: ".coach-card:nth-child(1)", placement: "right", mood: "wave" },
  { id: "guruji", chapter: "Meet your crew", title: "Namaste, I'm Guruji", body: "I read your plan and suggest one to three things to practise today, usually in 20 minutes or less. My note sits above your daily list. I can't know the questions a company will ask.", route: "/coaches", target: ".coach-card:nth-child(1)", placement: "right", speaker: "guruji" },
  { id: "call-buddy", chapter: "Meet your crew", title: "Buddy, come meet them!", body: "A drive can be tough. Buddy helps you look at what happened and decide what to work on next.", route: "/coaches", target: ".coach-card:nth-child(2)", placement: "right", mood: "heart" },
  { id: "buddy", chapter: "Meet your crew", title: "Hey, I'm Buddy", body: "Log a drive with a few simple choices. I'll show patterns across your own logs and one thing to fix first. You can delete your logs whenever you want.", route: "/coaches", target: ".coach-card:nth-child(2)", placement: "right", speaker: "buddy" },
  { id: "call-captain", chapter: "Meet your crew", title: "Captain, take it from here!", body: "Once you've practised, you'll want to know where to aim. Captain helps you compare your options.", route: "/coaches", target: ".coach-card:nth-child(3)", placement: "right", mood: "point-up" },
  { id: "captain", chapter: "Meet your crew", title: "Captain here", body: "Give me your skill ratings and I'll rank the three closest company fits, with a reason for each. It's a guide from your ratings, not a prediction of who will hire you.", route: "/coaches", target: ".coach-card:nth-child(3)", placement: "right", speaker: "captain" },
  { id: "tools", chapter: "More tools", title: "Your tools live here", body: "The dashboard brings practice and prep tools together. Come back here when you want to pick up another part of your preparation.", route: "/dashboard", private: true, target: '.ws-nav a[href="/dashboard"]', placement: "right", desktopOnly: true, mood: "point-left" },
  { id: "resume", chapter: "More tools", title: "Build your resume", body: "Forge helps you bring in a resume, review what it found and export a cleaner version. Check every detail before you use it.", route: "/dashboard", private: true, target: "#onboarding-premium-card", placement: "above", mood: "write" },
  { id: "radar", chapter: "More tools", title: "See where you fit", body: "Radar compares your skills with openings and shows matching roles and gaps. Treat its score as a guide, then read the job details yourself.", route: "/dashboard", private: true, target: "#onboarding-radar-card", placement: "above", mood: "look-up" },
  { id: "ai", chapter: "More tools", title: "Rehearse the interview", body: "Try a mock HR or technical interview, answer aloud and review feedback on clarity and confidence.", route: "/dashboard", private: true, target: "#onboarding-ai-card", placement: "above", mood: "talk" },
  { id: "connect", chapter: "More tools", title: "Talk to someone who's been there", body: "Book a conversation with someone who recently cleared a similar process. Bring the questions you want a human to answer.", route: "/dashboard", private: true, target: "#onboarding-connect-card", placement: "above", mood: "listen" },
  { id: "support", chapter: "Help", title: "And I'm here too", body: "Tap me in the corner whenever you need help with the site, a problem or a payment. You can replay this tour from the top bar.", target: "[data-support-bunty]", placement: "left", mood: "thumbs" },
  { id: "finale", kind: "finale", chapter: "You're ready", title: "Let's get started", body: "You know the route and you've met the crew. Start with today's problem, or use the menu to go where you need.", mood: "jump" },
];

const CARD_W = 440;
const CARD_H = 430;
const PAD = 10;
const GAP = 18;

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

const TourCharacter = ({ step }: { step: Step }) => {
  const [coachMood, setCoachMood] = useState<GurujiMood>("slide-in");
  const onCoachEnd = () => setCoachMood((m) => m === "slide-in" ? greeting(step.speaker!) : "idle");

  return (
    <div className="htb-tour-actor" aria-hidden="true">
      {step.speaker
        ? <GurujiClip who={step.speaker} mood={coachMood} loop={coachMood === "idle"} onEnd={onCoachEnd} className="h-full w-full" />
        : <BuntyClip mood={step.mood ?? "talk"} loop={step.mood === "talk"} className="h-full w-full" />}
    </div>
  );
};

export default function GuidedTour() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [narration, setNarration] = useState(false);
  const { isSignedIn } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const narrow = useNarrow();
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const steps = useMemo(
    () => STEPS.filter((s) => !(s.private && !isSignedIn) && !(s.desktopOnly && narrow)),
    [isSignedIn, narrow],
  );
  const step = steps[Math.min(i, steps.length - 1)];
  const chapters = useMemo(() => Array.from(new Set(steps.map((s) => s.chapter))), [steps]);
  const canNarrate = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

  const close = useCallback((finished: boolean) => {
    setOpen(false);
    setNarration(false);
    try { localStorage.setItem(SEEN_KEY, "true"); } catch { /* storage unavailable */ }
    window.dispatchEvent(new CustomEvent(TOUR_CLOSED_EVENT, { detail: { finished } }));
  }, []);

  useEffect(() => {
    document.body.classList.toggle("htb-tour-open", open);
    return () => document.body.classList.remove("htb-tour-open");
  }, [open]);

  useEffect(() => {
    if (!canNarrate || !open || !narration || !step) return;
    const utterance = new SpeechSynthesisUtterance(`${step.speaker ? COACH_NAME[step.speaker] : "Bunty"}. ${step.title}. ${step.body}`);
    utterance.lang = "en-IN";
    utterance.rate = 0.94;
    utterance.pitch = step.speaker === "captain" ? 0.85 : step.speaker === "buddy" ? 1.12 : 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    return () => window.speechSynthesis.cancel();
  }, [canNarrate, open, narration, step]);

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
    headingRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        const focusable = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]') ?? []);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === headingRef.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      } else if (e.key === "Escape") close(false);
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

  const chapterIdx = chapters.indexOf(step.chapter);
  const last = i === steps.length - 1;

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="gt-title" className="fixed inset-0 z-[300]">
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
        className="htb-card fixed max-h-[calc(100dvh-24px)] overflow-y-auto border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] p-5 text-[var(--color-ink)] shadow-[6px_6px_0_var(--color-ink)] sm:p-6"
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

        <div className="relative mt-3 flex items-center gap-4 border-b border-[var(--color-rule)] pb-3">
          <TourCharacter key={step.id} step={step} />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[var(--color-agni-text)]">{step.speaker ? COACH_NAME[step.speaker] : "Bunty"} is showing you around</p>
            <p className="mt-1 text-xs text-[var(--color-muted)]">{step.speaker ? "Your crew" : "Your guide"}</p>
          </div>
        </div>

        <div ref={headingRef} id="gt-title" role="heading" aria-level={2} tabIndex={-1} className={`relative mt-4 font-display font-normal uppercase leading-[1.02] focus:outline-none ${step.kind ? "text-[2.2rem]" : "text-[1.75rem]"}`}>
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
          {chapters.map((c, n) => (
            <span key={c} className="h-1.5 flex-1 bg-[var(--color-rule)]">
              <span className="block h-full bg-[var(--color-accent)] transition-[width] duration-500" style={{ width: n < chapterIdx ? "100%" : n === chapterIdx ? "55%" : "0%" }} />
            </span>
          ))}
        </div>

        <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => close(false)} className="text-[14px] font-medium text-[var(--color-muted)] underline decoration-[var(--color-rule)] underline-offset-4 hover:text-[var(--color-ink)]">
              {step.kind === "finale" ? "Close" : "Skip tour"}
            </button>
            {canNarrate && (
              <button type="button" onClick={() => setNarration((on) => !on)} aria-label={narration ? "Turn off tour narration" : "Listen to tour narration"} aria-pressed={narration} className="inline-flex h-9 w-9 items-center justify-center border border-[var(--color-rule)] hover:bg-[var(--color-paper-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]">
                {narration ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
              </button>
            )}
          </div>
          <div className="ml-auto flex items-center gap-2">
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
