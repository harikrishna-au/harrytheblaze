import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { ArrowRight, X } from "lucide-react";
import BuntyClip from "@/components/BuntyClip";
import GurujiClip from "@/components/GurujiClip";
import { greeting, type CoachId, type GurujiMood } from "@/lib/guruji";
import type { BuntyMood } from "@/lib/bunty";

/**
 * The product tour. It lives in the app shell, so it can walk the student through the real screens: it changes page,
 * waits for the target to appear, spotlights it, and explains it. Start it from the Tour button in the top bar or by
 * dispatching the `htb-start-tour` event. When it ends it dispatches `htb-tour-closed`.
 */
export const START_TOUR_EVENT = "htb-start-tour";
export const TOUR_CLOSED_EVENT = "htb-tour-closed";
export const TOUR_NAV_EVENT = "htb-tour-nav";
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
  /** Opens the feature page and lets the student use it before continuing. */
  interactive?: boolean;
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

const navSpot = (
  to: string,
): Pick<Step, "route" | "target" | "targetNarrow" | "placement" | "interactive"> => ({
  route: to,
  target: `.ws-nav a[href="${to}"]`,
  targetNarrow: `.ws-sheet a[href="${to}"]`,
  placement: "right",
  interactive: true,
});

const STEPS: Step[] = [
  {
    id: "welcome",
    kind: "welcome",
    chapter: "Welcome",
    title: "Come on, I'll show you around",
    body: "I'm Bunty. This menu is your field guide. I'll show you where each part of your preparation lives, then introduce the crew. Take it at your pace.",
    mood: "wave",
  },
  {
    id: "search",
    chapter: "Find your way",
    title: "Need something? Search here",
    body: "Look for a company, problem, game or tool from one place.",
    keys: "/",
    target: ".ws-search",
    placement: "below",
    mood: "point-up",
  },
  {
    id: "nav",
    chapter: "Find your way",
    title: "Here's your map",
    body: "Open a section to see its tools. The one you're using stays open, and you can switch sections whenever you need. On a phone, the same sections are in the bar at the bottom.",
    target: ".ws-nav",
    targetNarrow: ".ws-sheet",
    placement: "right",
    mood: "point-left",
  },
  {
    id: "today",
    chapter: "Home",
    title: "Start small, keep going",
    body: "Today gives you a daily problem and a streak. Open it when you want one clear thing to do now.",
    ...navSpot("/today"),
    mood: "fire",
  },
  {
    id: "path",
    chapter: "Home",
    title: "Follow your own path",
    body: "My path turns your current goal into a short sequence. Use it when you are unsure what to do after today's practice.",
    private: true,
    ...navSpot("/path"),
    mood: "point-left",
  },
  {
    id: "everyday-india",
    chapter: "Prepare",
    title: "Code right inside the site",
    body: "The Coding practice lab gives you 50 real-world problems based on daily life. Write code in our built-in editor, run examples, and submit every test case.",
    private: true,
    ...navSpot("/everyday-india-coding"),
    mood: "write",
  },
  {
    id: "problems",
    chapter: "Prepare",
    title: "Practise by topic",
    body: "The Company question bank organizes the topic library from easy to hard, with progress saved across sessions.",
    ...navSpot("/coding-questions"),
    mood: "think",
  },
  {
    id: "games",
    chapter: "Prepare",
    title: "Try the timed games",
    body: "Cognitive games help you practise at assessment pace. Repeat one and compare with your own best result.",
    private: true,
    ...navSpot("/games"),
    mood: "stopwatch",
  },
  {
    id: "arena",
    chapter: "Prepare",
    title: "Solve with someone else",
    body: "Compete with friends lets you collaborate, compete in a ranked duel, or invite a friend into a private room.",
    private: true,
    ...navSpot("/arena"),
    mood: "high-five",
  },
  {
    id: "companies",
    chapter: "Prepare",
    title: "Choose the company",
    body: "Start with the company you're facing. See its rounds, then pick the practice that fits your drive.",
    ...navSpot("/companies"),
    mood: "point-up",
  },
  {
    id: "plan",
    chapter: "Prepare",
    title: "Make a plan for your date",
    body: "Study plan uses your company and drive date to shape a daily list you can actually follow.",
    private: true,
    ...navSpot("/plan"),
    mood: "write",
  },
  {
    id: "resume",
    chapter: "Profile",
    title: "Build your resume",
    body: "Resume builder helps you import a draft, review its details and export a cleaner version. Always check the final copy yourself.",
    private: true,
    ...navSpot("/forge"),
    mood: "write",
  },
  {
    id: "radar",
    chapter: "Jobs",
    title: "See where you fit",
    body: "Job match compares your skills with openings and shows gaps to work on. Read each job's details before applying.",
    private: true,
    ...navSpot("/radar"),
    mood: "look-up",
  },
  {
    id: "ai",
    chapter: "Interviews",
    title: "Rehearse the interview",
    body: "AI interview gives you a mock HR or technical conversation and feedback on how clearly you answered.",
    private: true,
    ...navSpot("/ai-interview"),
    mood: "talk",
  },
  {
    id: "connect",
    chapter: "Interviews",
    title: "Talk to someone who's been there",
    body: "Talk to a senior lets you book a short conversation with someone who recently cleared a similar process. Bring your questions.",
    private: true,
    ...navSpot("/connect"),
    mood: "listen",
  },
  {
    id: "coaches-link",
    chapter: "Meet your crew",
    title: "Now meet your crew",
    body: "AI coaches introduces Guruji, Buddy and Captain. They help you plan, recover and decide where to aim.",
    ...navSpot("/coaches"),
    mood: "wave",
  },
  {
    id: "call-guruji",
    chapter: "Meet your crew",
    title: "Guruji, you're up!",
    body: "I have a teacher for the days when you don't know what to practise. Let me introduce you to Guruji.",
    route: "/coaches",
    target: ".coach-card:nth-child(1)",
    placement: "right",
    mood: "wave",
  },
  {
    id: "guruji",
    chapter: "Meet your crew",
    title: "Namaste, I'm Guruji",
    body: "I read your plan and suggest one to three things to practise today, usually in 20 minutes or less. My note sits above your daily list. I can't know the questions a company will ask.",
    route: "/coaches",
    target: ".coach-card:nth-child(1)",
    placement: "right",
    speaker: "guruji",
  },
  {
    id: "call-buddy",
    chapter: "Meet your crew",
    title: "Buddy, come meet them!",
    body: "A drive can be tough. Buddy helps you look at what happened and decide what to work on next.",
    route: "/coaches",
    target: ".coach-card:nth-child(2)",
    placement: "right",
    mood: "heart",
  },
  {
    id: "buddy",
    chapter: "Meet your crew",
    title: "Hey, I'm Buddy",
    body: "Log a drive with a few simple choices. I'll show patterns across your own logs and one thing to fix first. You can delete your logs whenever you want.",
    route: "/coaches",
    target: ".coach-card:nth-child(2)",
    placement: "right",
    speaker: "buddy",
  },
  {
    id: "call-captain",
    chapter: "Meet your crew",
    title: "Captain, take it from here!",
    body: "Once you've practised, you'll want to know where to aim. Captain helps you compare your options.",
    route: "/coaches",
    target: ".coach-card:nth-child(3)",
    placement: "right",
    mood: "point-up",
  },
  {
    id: "captain",
    chapter: "Meet your crew",
    title: "Captain here",
    body: "Give me your skill ratings and I'll rank the three closest company fits, with a reason for each. It's a guide from your ratings, not a prediction of who will hire you.",
    route: "/coaches",
    target: ".coach-card:nth-child(3)",
    placement: "right",
    speaker: "captain",
  },
  {
    id: "support",
    chapter: "Help",
    title: "And I'm here too",
    body: "Use the Tour button to play this guide again. I'm in the corner when you need a hand.",
    target: ".ws-tourbtn",
    placement: "below",
    mood: "thumbs",
  },
  {
    id: "finale",
    kind: "finale",
    chapter: "You're ready",
    title: "Let's get started",
    body: "You know the route and you've met the crew. Start with today's problem, or use the menu to go where you need.",
    mood: "jump",
  },
];

const CARD_W = 440;
const PAD = 10;
const GAP = 18;
const PHONE_EDGE = 12;
const PHONE_HEADER = 64;
const PHONE_TAB = 72;

/** One sheet on phones: beside the spotlight when there is room, otherwise a bottom sheet above the tab bar. */
function phoneCardStyle(
  spot: { top: number; height: number } | null,
  vp: { h: number },
): React.CSSProperties {
  const side = { left: PHONE_EDGE, right: PHONE_EDGE };
  const bottom = "calc(8px + 56px + env(safe-area-inset-bottom))";
  if (!spot) return { ...side, bottom, maxHeight: "min(70dvh, 480px)" };
  const spaceAbove = spot.top - PHONE_HEADER;
  const spaceBelow = vp.h - (spot.top + spot.height) - PHONE_TAB;
  const cap = Math.round(vp.h * 0.46);
  const fit = (room: number) => Math.min(room - 8, cap);
  if (spaceAbove >= 220 && spaceAbove >= spaceBelow) {
    return { ...side, top: PHONE_HEADER, maxHeight: fit(spaceAbove) };
  }
  if (spaceBelow >= 220) return { ...side, bottom, maxHeight: fit(spaceBelow) };
  return { ...side, bottom, maxHeight: "min(46dvh, 360px)" };
}

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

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
    () =>
      Array.from({ length: 44 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        dur: 1.6 + Math.random() * 1.4,
        size: 6 + Math.random() * 8,
        rot: Math.random() * 360,
        color: [
          "var(--color-accent)",
          "var(--color-ink)",
          "var(--color-agni-text)",
          "var(--color-paper-2)",
        ][i % 4],
      })),
    [],
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      {bits.map((b, i) => (
        <span
          key={i}
          className="htb-confetti"
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.size * 1.6,
            background: b.color,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.dur}s`,
            ["--r" as string]: `${b.rot}deg`,
          }}
        />
      ))}
    </div>
  );
};

const TourCharacter = ({ step }: { step: Step }) => {
  const [coachMood, setCoachMood] = useState<GurujiMood>("slide-in");
  const onCoachEnd = () =>
    setCoachMood((m) => (m === "slide-in" ? greeting(step.speaker!) : "idle"));

  return (
    <div className="htb-tour-actor" aria-hidden="true">
      {step.speaker ? (
        <GurujiClip
          who={step.speaker}
          mood={coachMood}
          loop={coachMood === "idle"}
          onEnd={onCoachEnd}
          className="h-full w-full"
        />
      ) : (
        <BuntyClip
          mood={step.mood ?? "talk"}
          loop={step.mood === "talk"}
          className="h-full w-full"
        />
      )}
    </div>
  );
};

export default function GuidedTour() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [compact, setCompact] = useState(false);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const { isSignedIn } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const narrow = useNarrow();
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const navigatedStep = useRef<string | null>(null);

  const steps = useMemo(
    () => STEPS.filter((s) => !(s.private && !isSignedIn) && !(s.desktopOnly && narrow)),
    [isSignedIn, narrow],
  );
  const step = steps[Math.min(i, steps.length - 1)];
  const interactive = Boolean(step?.interactive);
  const chapters = useMemo(() => Array.from(new Set(steps.map((s) => s.chapter))), [steps]);

  const close = useCallback((finished: boolean) => {
    setOpen(false);
    try {
      localStorage.setItem(SEEN_KEY, "true");
    } catch {
      /* storage unavailable */
    }
    window.dispatchEvent(new CustomEvent(TOUR_CLOSED_EVENT, { detail: { finished } }));
  }, []);

  useEffect(() => {
    document.body.classList.toggle("htb-tour-open", open);
    return () => document.body.classList.remove("htb-tour-open");
  }, [open]);

  // A link like /today?tour=1 opens the tour on load (`&tourStep=4` starts partway), handy for sharing and for checking a step.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("tour") === "1") {
      setI(Math.max(0, Number(q.get("tourStep")) || 0));
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    const start = () => {
      setI(0);
      setCompact(false);
      setBox(null);
      setOpen(true);
    };
    window.addEventListener(START_TOUR_EVENT, start);
    return () => window.removeEventListener(START_TOUR_EVENT, start);
  }, []);

  // Change page when the step lives on another one.
  useEffect(() => {
    if (!open) {
      navigatedStep.current = null;
      return;
    }
    if (!step || navigatedStep.current === step.id) return;
    navigatedStep.current = step.id;
    if (!step.route) return;
    if (window.location.pathname !== step.route) {
      nav(step.route);
      window.scrollTo(0, 0);
    }
  }, [open, step, nav]);

  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(
      new CustomEvent(TOUR_NAV_EVENT, {
        detail: {
          open:
            narrow &&
            Boolean(step?.targetNarrow?.startsWith(".ws-sheet")) &&
            (!step?.route || pathname === step.route),
          target: step?.target,
        },
      }),
    );
  }, [open, narrow, step, pathname]);

  // Follow the target every frame: it may not exist yet (page loading), it moves with scroll and animation.
  useEffect(() => {
    if (!open || !step) return;
    const sel = narrow && step.targetNarrow ? step.targetNarrow : step.target;
    let raf = 0;
    let scrolled = "";
    const loop = () => {
      setVp((v) =>
        v.w === window.innerWidth && v.h === window.innerHeight
          ? v
          : { w: window.innerWidth, h: window.innerHeight },
      );
      const el = sel ? document.querySelector<HTMLElement>(sel) : null;
      const onRoute = step.interactive || !step.route || window.location.pathname === step.route;
      if (el && onRoute) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          if (scrolled !== sel) {
            const menu = el.closest<HTMLElement>(".ws-nav, .ws-sheet");
            if (menu) {
              const view = menu.getBoundingClientRect();
              if (r.top < view.top + 8 || r.bottom > view.bottom - 8)
                el.scrollIntoView({ block: "center", behavior: "smooth" });
              scrolled = sel!;
            } else if (
              !el.closest("header, aside, nav") &&
              getComputedStyle(el).position !== "fixed"
            ) {
              scrolled = sel!;
              el.scrollIntoView({ block: "center", behavior: "smooth" });
            }
          }
          setBox((b) =>
            b &&
            b.top === r.top &&
            b.left === r.left &&
            b.width === r.width &&
            b.height === r.height
              ? b
              : { top: r.top, left: r.left, width: r.width, height: r.height },
          );
        } else setBox(null);
      } else setBox(null);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [open, step, narrow]);

  const next = useCallback(() => {
    setCompact(false);
    if (i >= steps.length - 1) close(true);
    else setI(i + 1);
  }, [i, steps.length, close]);
  const back = useCallback(() => {
    setCompact(false);
    setI((n) => Math.max(0, n - 1));
  }, []);

  useEffect(() => {
    if (!open) return;
    headingRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (interactive && !dialogRef.current?.contains(document.activeElement)) return;
      if (e.key === "Tab" && !interactive) {
        const focusable = Array.from(
          dialogRef.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex="0"]',
          ) ?? [],
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first || document.activeElement === headingRef.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      } else if (e.key === "Escape") close(false);
      else if (e.key === "ArrowRight" || e.key === "Enter") {
        if (document.activeElement?.tagName !== "BUTTON") next();
      } else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, i, interactive, next, back, close]);

  if (!open || !step) return null;

  const centered = step.kind === "welcome" || step.kind === "finale" || !box;
  const spot =
    !centered && box
      ? {
          top: box.top - PAD,
          left: box.left - PAD,
          width: box.width + PAD * 2,
          height: box.height + PAD * 2,
        }
      : null;

  let cardStyle: React.CSSProperties;
  if (narrow) {
    cardStyle = compact
      ? {
          left: PHONE_EDGE,
          right: PHONE_EDGE,
          bottom: "calc(8px + 56px + env(safe-area-inset-bottom))",
        }
      : phoneCardStyle(spot, vp);
  } else if (interactive) {
    cardStyle = {
      right: 20,
      bottom: 20,
      width: Math.min(compact ? 360 : 410, vp.w - 32),
      maxHeight: "calc(100dvh - 80px)",
    };
  } else if (centered) {
    cardStyle = {
      left: "50%",
      top: "50%",
      width: Math.min(step.kind ? 460 : CARD_W, vp.w - 32),
      transform: "translate(-50%, -50%)",
    };
  } else {
    const w = Math.min(CARD_W, vp.w - 32);
    const cardH = step.speaker ? 340 : 500;
    const usableH = vp.h;
    const s = spot!;
    const fits: Record<Placement, React.CSSProperties | null> = {
      below:
        s.top + s.height + GAP + cardH < usableH
          ? { top: s.top + s.height + GAP, left: Math.min(Math.max(16, s.left), vp.w - w - 16) }
          : null,
      above:
        s.top - GAP - cardH > 8
          ? { top: s.top - GAP - cardH, left: Math.min(Math.max(16, s.left), vp.w - w - 16) }
          : null,
      right:
        s.left + s.width + GAP + w < vp.w
          ? {
              left: s.left + s.width + GAP,
              top: Math.min(Math.max(16, s.top), usableH - cardH - 16),
            }
          : null,
      left:
        s.left - GAP - w > 8
          ? {
              left: s.left - GAP - w,
              top: Math.min(Math.max(16, s.top + s.height - cardH), usableH - cardH - 16),
            }
          : null,
    };
    const order: Placement[] = [step.placement ?? "below", "below", "above", "right", "left"];
    const pick = order.map((p) => fits[p]).find(Boolean);
    cardStyle = { width: w, ...(pick ?? { left: 16, top: 16 }) };
  }

  const chapterIdx = chapters.indexOf(step.chapter);
  const last = i === steps.length - 1;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal={!interactive}
      aria-labelledby="gt-title"
      className={`fixed inset-0 z-[300]${interactive ? " pointer-events-none" : ""}`}
    >
      {spot ? (
        <>
          <div
            aria-hidden
            className="pointer-events-none fixed transition-[top,left,width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={{
              ...spot,
              boxShadow: interactive
                ? "0 0 0 5px color-mix(in oklab, var(--color-accent) 16%, transparent)"
                : "0 0 0 9999px color-mix(in oklab, var(--color-ink) 68%, transparent)",
              outline: "3px solid var(--color-accent)",
              outlineOffset: 2,
            }}
          />
          <div
            aria-hidden
            className="htb-pulse pointer-events-none fixed transition-[top,left,width,height] duration-500 motion-reduce:transition-none"
            style={spot}
          />
        </>
      ) : !interactive ? (
        <div
          aria-hidden
          className="fixed inset-0"
          style={{ background: "color-mix(in oklab, var(--color-ink) 68%, transparent)" }}
        />
      ) : null}

      {step.kind === "finale" && <Confetti />}

      {step.speaker && !narrow && (
        <div className="htb-tour-character-stage">
          <TourCharacter key={step.speaker} step={step} />
        </div>
      )}

      <div
        key={step.id}
        className={`htb-card fixed z-10 max-h-[calc(100dvh-24px)] overflow-y-auto border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] p-4 text-[var(--color-ink)] shadow-[6px_6px_0_var(--color-ink)] sm:p-6${narrow ? " htb-tour-phone" : ""}${interactive ? " htb-tour-visit pointer-events-auto" : ""}${compact ? " htb-tour-compact" : ""}`}
        style={cardStyle}
      >
        {interactive && compact ? (
          <div className="htb-tour-dock">
            <div className="htb-tour-dock-actor" aria-hidden>
              <TourCharacter step={step} />
            </div>
            <div className="htb-tour-dock-label">
              <small>
                {String(i + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
              </small>
              <strong id="gt-title">{step.title}</strong>
            </div>
            <button
              type="button"
              onClick={() => {
                setCompact(false);
                if (narrow && pathname === step.route)
                  window.dispatchEvent(new CustomEvent(TOUR_NAV_EVENT, { detail: { open: true } }));
              }}
              aria-label="Show Bunty's guide"
            >
              Guide
            </button>
            <button type="button" onClick={next} className="htb-tour-dock-next">
              Next <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        ) : (
          <>
            {step.kind === "welcome" && <div aria-hidden className="htb-burst" />}

            <div className="relative flex items-center justify-between gap-4">
              <p className="inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.12em]">
                <span className="bg-[var(--color-accent)] px-2 py-0.5">{step.chapter}</span>
                <span className="tabular-nums text-[var(--color-muted)]">
                  {String(i + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
                </span>
              </p>
              <button
                onClick={() => close(false)}
                aria-label="Close tour"
                className="htb-tour-close -m-1 inline-flex items-center justify-center p-1 hover:bg-[var(--color-paper-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className={step.speaker && !narrow ? "" : "htb-tour-story"}>
              {(!step.speaker || narrow) && (
                <div className="htb-tour-bunty">
                  <TourCharacter key={step.speaker ?? step.id} step={step} />
                </div>
              )}
              <div className="htb-tour-copy">
                <div
                  ref={headingRef}
                  id="gt-title"
                  role="heading"
                  aria-level={2}
                  tabIndex={-1}
                  className={`relative mt-2.5 font-display font-normal uppercase leading-[1.04] focus:outline-none sm:mt-4 ${step.kind ? "text-[clamp(1.45rem,6.5vw,2.2rem)]" : "text-[clamp(1.25rem,5.2vw,1.75rem)]"}`}
                >
                  {step.title}
                </div>
                <p className="relative mt-2.5 text-[14px] leading-relaxed text-[var(--color-ink)] sm:mt-3 sm:text-[15px]">
                  {step.body}
                </p>
                {interactive && (
                  <p className="relative mt-2.5 text-[12.5px] font-medium text-[var(--color-muted)] sm:mt-3 sm:text-[13px]">
                    This page is open. Try it, then continue when you are ready.
                  </p>
                )}
                {step.keys && !narrow && (
                  <p className="relative mt-2.5 text-[12.5px] text-[var(--color-muted)] sm:mt-3 sm:text-[13px]">
                    Shortcut{" "}
                    <kbd className="ml-1 inline-flex h-6 min-w-6 items-center justify-center border-2 border-[var(--color-ink)] bg-[var(--color-paper-2)] px-1.5 font-mono text-xs font-bold text-[var(--color-ink)]">
                      {step.keys}
                    </kbd>
                  </p>
                )}
              </div>
            </div>

            {/* One segment per chapter, filling as you move through the tour. */}
            <div className="htb-tour-progress relative mt-4 flex gap-1.5 sm:mt-5" aria-hidden>
              {chapters.map((c, n) => (
                <span key={c} className="h-1.5 flex-1 bg-[var(--color-rule)]">
                  <span
                    className="block h-full bg-[var(--color-accent)] transition-[width] duration-500"
                    style={{ width: n < chapterIdx ? "100%" : n === chapterIdx ? "55%" : "0%" }}
                  />
                </span>
              ))}
            </div>

            <div className="htb-tour-actions relative mt-4 flex flex-wrap items-center justify-between gap-2.5 sm:mt-5 sm:gap-3">
              {interactive && (
                <button
                  type="button"
                  onClick={() => {
                    setCompact(true);
                    window.dispatchEvent(
                      new CustomEvent(TOUR_NAV_EVENT, { detail: { open: false } }),
                    );
                  }}
                  className="text-[14px] font-semibold underline decoration-[var(--color-rule)] underline-offset-4 hover:text-[var(--color-accent)]"
                >
                  Explore page
                </button>
              )}
              <button
                onClick={() => close(false)}
                className="text-[14px] font-medium text-[var(--color-muted)] underline decoration-[var(--color-rule)] underline-offset-4 hover:text-[var(--color-ink)]"
              >
                {step.kind === "finale" ? "Close" : "Skip tour"}
              </button>
              <div className="htb-tour-actions-primary ml-auto flex items-center gap-2">
                {i > 0 && step.kind !== "finale" && (
                  <button
                    onClick={back}
                    className="px-3 py-2 text-[15px] font-medium underline decoration-[var(--color-rule)] underline-offset-4 hover:decoration-[var(--color-ink)]"
                  >
                    Back
                  </button>
                )}
                {step.kind === "finale" ? (
                  <button
                    ref={nextRef}
                    onClick={() => {
                      close(true);
                      nav("/today");
                    }}
                    className="inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-4 py-2 text-[14px] font-semibold shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:translate-x-px hover:translate-y-px active:translate-x-0.5 active:translate-y-0.5 sm:px-5 sm:py-2.5 sm:text-[15px]"
                  >
                    Start with today's problem <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                ) : (
                  <button
                    ref={nextRef}
                    onClick={next}
                    className="inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-4 py-2 text-[14px] font-semibold shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:translate-x-px hover:translate-y-px active:translate-x-0.5 active:translate-y-0.5 sm:px-5 sm:py-2.5 sm:text-[15px]"
                  >
                    {step.kind === "welcome" ? "Start the tour" : last ? "Done" : "Next"}{" "}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
