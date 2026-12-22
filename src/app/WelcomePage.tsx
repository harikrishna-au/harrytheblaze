import { useEffect, useMemo, useState } from "react";
import { usePricing } from "@/lib/passes";
import { Link, useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import BuntyClip from "@/components/BuntyClip";
import type { BuntyMood } from "@/lib/bunty";
import PaymentPopup from "@/components/PaymentPopup";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { readTarget } from "@/lib/targetCompany";
import { useGroup } from "./journey";
import {
  QUESTIONS,
  firstSteps,
  skipOnboardingThisSession,
  useOnboarding,
  type Answers,
  type Question,
} from "./onboarding";

/** Renders the title with its key phrase highlighted in flame. */
const Title = ({ q }: { q: Question }) => {
  const i = q.title.indexOf(q.hl);
  if (i < 0) return <>{q.title}</>;
  return (
    <>
      {q.title.slice(0, i)}
      <mark className="bg-[var(--color-accent)] px-1.5 text-[var(--color-ink)] [box-decoration-break:clone]">
        {q.hl}
      </mark>
      {q.title.slice(i + q.hl.length)}
    </>
  );
};

/** A burst of sparks from a picked option. Vectors are fixed per mount, so a pick always looks a little different. */
const Sparks = () => {
  const bits = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + Math.random() * 0.5,
          d = 38 + Math.random() * 40;
        return {
          dx: Math.cos(a) * d,
          dy: Math.sin(a) * d,
          s: 5 + Math.random() * 5,
          c: i % 3 === 0 ? "var(--color-ink)" : "var(--color-accent)",
        };
      }),
    [],
  );
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-20">
      {bits.map((b, i) => (
        <i
          key={i}
          className="htb-spark"
          style={{
            width: b.s,
            height: b.s,
            background: b.c,
            ["--dx" as string]: `${b.dx}px`,
            ["--dy" as string]: `${b.dy}px`,
          }}
        />
      ))}
    </span>
  );
};

interface OptsProps {
  q: Question;
  picked: string | undefined;
  multi: string[];
  onPick: (id: string) => void;
}

/** Each question gets its own way of choosing, so the six screens never feel like the same form. */
const Options = ({ q, picked, multi, onPick }: OptsProps) => {
  const opts = q.options ?? [];
  const idx = Math.max(
    0,
    opts.findIndex((o) => o.id === picked),
  );

  // Stairs: seven steps up to "placed". The flame climbs to the step you stand on.
  if (q.layout === "stairs") {
    return (
      <div className="relative mt-8 grid gap-2.5" role="radiogroup" aria-label={q.title}>
        {opts.map((o, i) => {
          const on = picked === o.id;
          return (
            <button
              key={o.id}
              role="radio"
              aria-checked={on}
              onClick={() => onPick(o.id)}
              data-picked={on}
              data-dim={!!picked && !on}
              className="htb-opt htb-stair group relative flex items-center gap-4 overflow-hidden border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] px-4 py-3 text-left text-[16px] font-semibold sm:text-[17px]"
              style={{ ["--i" as string]: i, ["--n" as string]: opts.length }}
            >
              <span className="htb-fillbar" aria-hidden />
              <span
                className={`relative z-10 flex h-7 w-7 flex-none items-center justify-center border-2 border-[var(--color-ink)] font-display text-base ${on ? "bg-[var(--color-ink)] text-[var(--color-paper)]" : "bg-[var(--color-paper-2)]"}`}
              >
                {i + 1}
              </span>
              <span className="relative z-10 leading-snug">{o.label}</span>
              {on && <Sparks />}
            </button>
          );
        })}
        <span
          aria-hidden
          className="pointer-events-none absolute -top-5 right-0 hidden text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--color-agni-text)] sm:block"
        >
          Placed ↑
        </span>
        {picked && <span aria-hidden className="htb-flame" style={{ ["--k" as string]: idx }} />}
      </div>
    );
  }

  // Bubbles: company names float as stamps; picking one makes it pop and tilt.
  if (q.layout === "bubbles") {
    return (
      <div className="mt-8 flex flex-wrap gap-3" role="group" aria-label={q.title}>
        {opts.map((o, i) => {
          const on = multi.includes(o.id);
          return (
            <button
              key={o.id}
              role="checkbox"
              aria-checked={on}
              onClick={() => onPick(o.id)}
              data-picked={on}
              className="htb-bubble relative border-2 border-[var(--color-ink)] px-5 py-3 text-[17px] font-bold"
              style={{
                ["--r" as string]: `${((i * 37) % 7) - 3}deg`,
                ["--d" as string]: `${i * 60}ms`,
                background: on ? "var(--color-accent)" : "var(--color-paper-3)",
              }}
            >
              {o.label}
              {on && (
                <span className="htb-stamp" aria-hidden>
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  // Track: time runs left to right; the flame slides to the date you pick.
  if (q.layout === "track") {
    const pos = picked ? idx / Math.max(1, opts.length - 1) : 0;
    return (
      <div className="mt-12" role="radiogroup" aria-label={q.title}>
        <div className="relative mx-4 h-2 border-2 border-[var(--color-ink)] bg-[var(--color-paper-2)]">
          <span
            className="absolute inset-y-0 left-0 bg-[var(--color-accent)] transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${pos * 100}%` }}
          />
          <span
            aria-hidden
            className="htb-marker"
            style={{ left: `${pos * 100}%`, opacity: picked ? 1 : 0.35 }}
          />
        </div>
        <div
          className="mt-5 grid"
          style={{ gridTemplateColumns: `repeat(${opts.length}, minmax(0,1fr))` }}
        >
          {opts.map((o, i) => {
            const on = picked === o.id;
            return (
              <button
                key={o.id}
                role="radio"
                aria-checked={on}
                onClick={() => onPick(o.id)}
                data-picked={on}
                className="group flex flex-col items-center gap-2 px-1 py-2 text-center"
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center border-2 border-[var(--color-ink)] font-display text-lg transition-all duration-300 ${on ? "scale-125 bg-[var(--color-accent)] shadow-[3px_3px_0_var(--color-ink)]" : "bg-[var(--color-paper-3)] group-hover:-translate-y-1"}`}
                >
                  {i + 1}
                </span>
                <span
                  className={`text-[12.5px] leading-tight sm:text-[14px] ${on ? "font-bold" : "font-medium text-[var(--color-muted)]"}`}
                >
                  {o.short ?? o.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Bars: like signal strength, the more time you give, the more bars light up.
  if (q.layout === "bars") {
    return (
      <div
        className="mt-10 grid grid-cols-4 items-end gap-3 sm:gap-5"
        role="radiogroup"
        aria-label={q.title}
      >
        {opts.map((o, i) => {
          const on = picked === o.id;
          const lit = picked ? i <= idx && picked !== "vary" : false;
          const h = 56 + i * 44;
          return (
            <button
              key={o.id}
              role="radio"
              aria-checked={on}
              onClick={() => onPick(o.id)}
              data-picked={on}
              className="group flex flex-col items-stretch gap-2 text-center"
            >
              <span
                className={`htb-bar relative block border-2 border-[var(--color-ink)] ${lit || on ? "bg-[var(--color-accent)]" : "bg-[var(--color-paper-3)] group-hover:bg-[var(--color-paper-2)]"} ${o.id === "vary" && on ? "htb-wiggle" : ""}`}
                style={{ height: h }}
              >
                {on && <Sparks />}
              </span>
              <span
                className={`text-[13px] leading-tight sm:text-[15px] ${on ? "font-bold" : "font-medium text-[var(--color-muted)]"}`}
              >
                {o.short ?? o.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  // Cards (default): the picked card floods with flame from the left while the rest step back.
  return (
    <div className="mt-8 grid gap-3" role="radiogroup" aria-label={q.title}>
      {opts.map((o, i) => {
        const on = picked === o.id;
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={on}
            onClick={() => onPick(o.id)}
            data-picked={on}
            data-dim={!!picked && !on}
            className="htb-opt group relative flex items-center gap-4 overflow-hidden border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] px-4 py-3.5 text-left text-[17px] font-semibold"
          >
            <span className="htb-fillbar" aria-hidden />
            <span
              className={`relative z-10 flex h-7 w-7 flex-none items-center justify-center border-2 border-[var(--color-ink)] text-[13px] font-bold ${on ? "bg-[var(--color-ink)] text-[var(--color-paper)]" : "bg-[var(--color-paper-2)]"}`}
            >
              {on ? <Check className="h-4 w-4" aria-hidden /> : i + 1}
            </span>
            <span className="relative z-10 leading-snug">{o.label}</span>
            {on && <Sparks />}
          </button>
        );
      })}
    </div>
  );
};

/** Someone who came from a company or job page has already told us one company. */
const startingAnswers = (): Answers => {
  const target = readTarget();
  return target ? { companies: [target.id] } : {};
};

type WelcomeDraft = { step: number; answers: Answers };
const draftKey = (userId: string) => `htb_onboarding_draft_v1:${userId}`;

function readDraft(userId?: string): WelcomeDraft | null {
  if (!userId) return null;
  try {
    const value = JSON.parse(localStorage.getItem(draftKey(userId)) ?? "null");
    if (
      !value ||
      typeof value.step !== "number" ||
      value.step < 0 ||
      value.step >= QUESTIONS.length ||
      !value.answers ||
      typeof value.answers !== "object"
    )
      return null;
    return value as WelcomeDraft;
  } catch {
    return null;
  }
}

const buntyMoments = [
  {
    mood: "think",
    line: "First, tell me where you are. I’ll use it to find a good starting point.",
  },
  { mood: "listen", line: "Pick the part that feels hardest. We can practise that first." },
  { mood: "point-down", line: "Choose any companies you’re curious about. Unsure is fine too." },
  { mood: "stopwatch", line: "A rough date is enough. Your plan can change later." },
  { mood: "bounce", line: "Be honest about your time. A small routine you can keep is better." },
  { mood: "write", line: "Anything I missed? You can leave this blank and still get a plan." },
] as const;

export default function WelcomePage() {
  const nav = useNavigate();
  const { user } = useUser();
  const { save } = useOnboarding();
  const { setGroup } = useGroup();
  const { isPremium } = usePremiumStatus();
  const total = QUESTIONS.length;
  const initialDraft = useMemo(() => readDraft(user?.id), [user?.id]);
  const [step, setStep] = useState(() => initialDraft?.step ?? -1);
  const [dir, setDir] = useState(1);
  const [answers, setAnswers] = useState<Answers>(() => initialDraft?.answers ?? startingAnswers());
  const [ownerId, setOwnerId] = useState(user?.id);
  const [pay, setPay] = useState(false);
  const [reaction, setReaction] = useState("");
  const [reactionNonce, setReactionNonce] = useState(0);

  useEffect(() => {
    document.body.classList.add("htb-welcome");
    return () => document.body.classList.remove("htb-welcome");
  }, []);

  useEffect(() => {
    const draft = readDraft(user?.id);
    setStep(draft?.step ?? -1);
    setAnswers(draft?.answers ?? startingAnswers());
    setOwnerId(user?.id);
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || ownerId !== user.id || step < 0 || step >= total) return;
    try {
      localStorage.setItem(draftKey(user.id), JSON.stringify({ step, answers }));
    } catch {
      /* The flow still works when browser storage is unavailable. */
    }
  }, [user?.id, ownerId, step, answers, total]);

  const go = (to: number) => {
    setReaction("");
    setDir(to >= step ? 1 : -1);
    setStep(to);
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  useEffect(() => {
    if (step !== total) return;
    let current = true;
    const stage = QUESTIONS[0].options?.find((o) => o.id === answers.stage);
    if (stage?.group) setGroup(stage.group);
    void Promise.all([
      save(answers),
      new Promise((resolve) => window.setTimeout(resolve, 1200)),
    ]).then(() => {
      if (!current) return;
      if (user?.id) {
        try {
          localStorage.removeItem(draftKey(user.id));
        } catch {
          /* Keep the saved account copy. */
        }
      }
      setDir(1);
      setStep(total + 1);
    });
    return () => {
      current = false;
    };
    // The answers are final once the processing screen is entered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const q = step >= 0 && step < total ? QUESTIONS[step] : null;
  const selected = q ? (answers as Record<string, string | undefined>)[q.id] : undefined;
  const canContinue =
    !q ||
    q.kind === "text" ||
    (q.kind === "multi" ? (answers.companies?.length ?? 0) > 0 : !!selected);

  const pick = (id: string) => {
    if (!q) return;
    if (q.kind === "multi") {
      setAnswers((current) => {
        const companies = current.companies ?? [];
        if (id === "unsure") return { ...current, companies: companies.includes(id) ? [] : [id] };
        const others = companies.filter((company) => company !== "unsure");
        return {
          ...current,
          companies: others.includes(id)
            ? others.filter((company) => company !== id)
            : [...others, id],
        };
      });
      setReaction("Got it. We’ll keep your company choices in mind.");
    } else {
      setAnswers((current) => ({ ...current, [q.id]: id }));
      setReaction(q.options?.find((option) => option.id === id)?.reaction ?? "Good choice.");
    }
    setReactionNonce((value) => value + 1);
  };

  const skipAll = () => {
    skipOnboardingThisSession();
    nav("/today", { replace: true });
  };

  const first = user?.firstName;
  const steps = useMemo(() => firstSteps(answers, isPremium), [answers, isPremium]);
  const pricing = usePricing();
  const price = pricing.fromPrice;
  const progress = step < 0 ? 0 : Math.round((Math.min(step, total) / total) * 100);
  const moment = q ? buntyMoments[step] : null;
  const mood: BuntyMood =
    step < 0
      ? "wave"
      : step === total
        ? "write"
        : step > total
          ? "clap"
          : reaction
            ? "high-five"
            : (moment?.mood ?? "idle-breathe");
  const buntyLine =
    step < 0
      ? `Hey${first ? `, ${first}` : ""}! I’m Bunty. Let’s find your first useful move.`
      : step === total
        ? "Putting your answers together. This will only take a moment."
        : step > total
          ? "Your plan is ready. Pick a first move, and I’ll see you inside."
          : reaction || moment?.line || "Let’s get started.";

  if (ownerId !== user?.id) return null;

  return (
    <div className="welcome-flow min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      <header className="welcome-header sticky top-0 z-20 border-b-2 border-[var(--color-ink)] bg-[var(--color-paper)]">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <span className="font-display text-xl uppercase sm:text-2xl">you’re selected</span>
          {q && (
            <span className="text-sm font-semibold text-[var(--color-muted)]">
              {step + 1} of {total}
            </span>
          )}
          {step < total && (
            <button
              type="button"
              onClick={skipAll}
              className="text-sm font-semibold underline underline-offset-4 hover:text-[var(--color-agni-text)] focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              Finish later
            </button>
          )}
        </div>
        <div
          className="h-1.5 bg-[var(--color-paper-2)]"
          role="progressbar"
          aria-label="Welcome progress"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[var(--color-accent)] transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <main className="welcome-layout mx-auto grid max-w-[1180px] gap-8 px-5 pb-16 pt-7 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(290px,350px)] lg:gap-14 lg:pt-12">
        <aside
          className="welcome-guide lg:order-2 lg:sticky lg:top-32 lg:self-start"
          aria-label="Bunty's guidance"
        >
          <div className="welcome-stage" key={mood}>
            <BuntyClip
              mood={mood}
              nonce={reactionNonce}
              label={`Bunty ${mood.replace(/-/g, " ")}`}
              className="w-full"
            />
          </div>
          <div className="welcome-speech" aria-live="polite">
            <span className="welcome-speech-name">Bunty</span>
            <p key={buntyLine} className="htb-react">
              {buntyLine}
            </p>
          </div>
        </aside>

        <div key={step} className={`min-w-0 lg:order-1 ${dir > 0 ? "htb-q-next" : "htb-q-prev"}`}>
          {step === -1 && (
            <section className="welcome-intro">
              <h1 className="font-display text-[clamp(2.7rem,7vw,5.4rem)] uppercase leading-[0.98]">
                A good start begins here.
              </h1>
              <p className="mt-6 max-w-[48ch] text-lg leading-relaxed text-[var(--color-muted)]">
                Answer six quick questions. Bunty will turn them into three useful next steps for
                your placement prep.
              </p>
              <div className="welcome-intro-note mt-7 border-l-4 border-[var(--color-accent)] pl-4 text-sm leading-relaxed text-[var(--color-muted)]">
                Your answers stay with your account. You can revisit this flow and change them
                later.
              </div>
              <button
                type="button"
                onClick={() => go(0)}
                className="welcome-primary mt-9 inline-flex items-center gap-3 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-6 py-4 text-base font-bold shadow-[4px_4px_0_var(--color-ink)]"
              >
                Build my plan <ArrowRight className="h-5 w-5" aria-hidden />
              </button>
            </section>
          )}

          {q && (
            <section aria-labelledby="welcome-question-title">
              <p className="mb-4 text-sm font-semibold text-[var(--color-agni-text)]">
                Your plan · Question {step + 1}
              </p>
              <h1
                id="welcome-question-title"
                className="max-w-[18ch] text-[clamp(2rem,4.5vw,3.2rem)] font-extrabold leading-[1.08] tracking-[-0.035em]"
              >
                <Title q={q} />
              </h1>
              {q.help && <p className="mt-3 text-base text-[var(--color-muted)]">{q.help}</p>}
              {q.kind === "text" ? (
                <>
                  <label htmlFor="welcome-note" className="sr-only">
                    Anything else we should know?
                  </label>
                  <textarea
                    id="welcome-note"
                    value={answers.note ?? ""}
                    onChange={(event) =>
                      setAnswers((current) => ({
                        ...current,
                        note: event.target.value.slice(0, 300),
                      }))
                    }
                    rows={4}
                    maxLength={300}
                    placeholder="For example: I run out of time in aptitude tests."
                    className="mt-7 w-full resize-none border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] p-4 text-base placeholder:text-[var(--color-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
                  />
                  <p className="mt-1 text-right text-xs text-[var(--color-muted)]">
                    {answers.note?.length ?? 0} / 300
                  </p>
                </>
              ) : (
                <Options q={q} picked={selected} multi={answers.companies ?? []} onPick={pick} />
              )}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => go(step - 1)}
                  className="inline-flex min-h-12 items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden /> Back
                </button>
                <button
                  type="button"
                  onClick={() => canContinue && go(step + 1)}
                  disabled={!canContinue}
                  className="welcome-primary inline-flex min-h-12 items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-6 font-bold shadow-[3px_3px_0_var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {step === total - 1
                    ? "Show my plan"
                    : q.kind === "text" && !answers.note
                      ? "Skip this question"
                      : "Continue"}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </section>
          )}

          {step === total && (
            <section className="welcome-building" role="status" aria-live="polite">
              <h1 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] uppercase leading-none">
                Making your plan
              </h1>
              <p className="mt-5 text-lg text-[var(--color-muted)]">
                Bunty is picking your first three moves.
              </p>
              <div className="welcome-loading mt-8 h-2 max-w-sm overflow-hidden bg-[var(--color-paper-2)]">
                <span className="block h-full bg-[var(--color-accent)]" />
              </div>
            </section>
          )}

          {step > total && (
            <section className="welcome-result">
              <p className="text-sm font-semibold text-[var(--color-agni-text)]">
                Your starting plan{first ? `, ${first}` : ""}
              </p>
              <h1 className="mt-3 font-display text-[clamp(2.5rem,6vw,4.5rem)] uppercase leading-none">
                Three good moves.
              </h1>
              <p className="mt-4 max-w-[48ch] text-base text-[var(--color-muted)]">
                Start with the one that fits today. You can come back to the others whenever you’re
                ready.
              </p>
              <ol className="mt-8 grid gap-3">
                {steps.map((item, index) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className={`welcome-step flex items-start gap-4 border-2 border-[var(--color-ink)] p-4 focus-visible:outline-2 focus-visible:outline-offset-2 ${index === 0 ? "bg-[var(--color-accent)]" : "bg-[var(--color-paper-3)]"}`}
                    >
                      <span className="flex h-9 w-9 flex-none items-center justify-center border-2 border-[var(--color-ink)] bg-[var(--color-paper)] font-display text-xl">
                        {index + 1}
                      </span>
                      <span className="flex-1">
                        <strong className="block text-lg leading-tight">{item.label}</strong>
                        <span className="mt-1 block text-sm text-[var(--color-muted)]">
                          {item.why}
                        </span>
                      </span>
                      <ArrowRight className="mt-1 h-5 w-5 flex-none" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ol>
              <button
                type="button"
                onClick={() => nav("/today", { replace: true })}
                className="welcome-primary mt-7 inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-ink)] px-6 py-3.5 font-bold text-[var(--color-paper)]"
              >
                Go to Today <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
              {!isPremium && (
                <div className="mt-12 border-t border-[var(--color-rule)] pt-5">
                  <p className="text-sm text-[var(--color-muted)]">
                    Want more practice later? Premium unlocks the full question set, interviews, and
                    resume tools {pricing.live ? "from" : "for"} ₹{price}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPay(true)}
                    className="mt-2 text-sm font-semibold underline underline-offset-4"
                  >
                    See Premium options
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      </main>
      <PaymentPopup isOpen={pay} onClose={() => setPay(false)} />
    </div>
  );
}
