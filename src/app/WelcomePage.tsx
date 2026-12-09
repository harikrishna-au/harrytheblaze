import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import PaymentPopup from "@/components/PaymentPopup";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { PROMO_PRICE, REGULAR_PRICE, isPromoLive } from "@/lib/promo";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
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

export default function WelcomePage() {
  const nav = useNavigate();
  const { user } = useUser();
  const { save } = useOnboarding();
  const { setGroup } = useGroup();
  const { isPremium } = usePremiumStatus();

  // -1 = intro, 0..n-1 = questions, n = building the plan, n+1 = result
  const total = QUESTIONS.length;
  const [step, setStep] = useState(-1);
  const [dir, setDir] = useState(1);
  const [answers, setAnswers] = useState<Answers>({});
  const [pay, setPay] = useState(false);
  const [reaction, setReaction] = useState("");
  const advance = useRef<number>();

  // Lift the cookie notice above the stat strip while the questions are on screen, so neither hides the other.
  useEffect(() => {
    document.body.classList.add("htb-welcome");
    return () => document.body.classList.remove("htb-welcome");
  }, []);

  const q = step >= 0 && step < total ? QUESTIONS[step] : null;
  const pct = step < 0 ? 0 : Math.min(100, Math.round((Math.min(step, total) / total) * 100));

  const go = useCallback(
    (to: number) => {
      setReaction("");
      setDir(to >= step ? 1 : -1);
      setStep(to);
    },
    [step],
  );

  // Building the plan: a short pause so it feels considered, then save and show it.
  useEffect(() => {
    if (step !== total) return;
    const stage = QUESTIONS[0].options?.find((o) => o.id === answers.stage);
    if (stage?.group) setGroup(stage.group);
    void save(answers);
    const t = window.setTimeout(() => go(total + 1), 1500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const pick = (id: string) => {
    if (!q) return;
    if (q.kind === "multi") {
      setAnswers((a) => {
        const cur = a.companies ?? [];
        const next =
          id === "unsure"
            ? cur.includes("unsure")
              ? []
              : ["unsure"]
            : cur.filter((x) => x !== "unsure");
        return {
          ...a,
          companies: next.includes(id)
            ? next.filter((x) => x !== id)
            : id === "unsure"
              ? next.concat(id)
              : [...next, id],
        };
      });
      return;
    }
    setAnswers((a) => ({ ...a, [q.id]: id }));
    setReaction(q.options?.find((o) => o.id === id)?.reaction ?? "");
    window.clearTimeout(advance.current);
    advance.current = window.setTimeout(() => go(step + 1), 1150);
  };

  const canContinue = !q
    ? true
    : q.kind === "multi"
      ? (answers.companies?.length ?? 0) > 0
      : q.kind === "text"
        ? true
        : !!(answers as Record<string, unknown>)[q.id];
  const next = () => {
    if (canContinue) go(step + 1);
  };
  const back = () => {
    window.clearTimeout(advance.current);
    go(Math.max(-1, step - 1));
  };
  const skipAll = () => {
    skipOnboardingThisSession();
    nav("/today", { replace: true });
  };

  // Number keys choose, Enter continues, Backspace-free: arrow left goes back.
  useEffect(() => {
    if (!q) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      const n = Number(e.key);
      if (q.options && n >= 1 && n <= q.options.length) pick(q.options[n - 1].id);
      else if (e.key === "Enter") next();
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, answers, step]);

  const steps = useMemo(() => firstSteps(answers), [answers]);
  const first = user?.firstName;
  const price = isPromoLive() ? PROMO_PRICE : REGULAR_PRICE;
  const perks = [
    "Levels 3 to 6 in Matrix Flow and Hidden Maze, and every Balloon Math round",
    "Full communication rounds (Accenture and Cognizant patterns)",
    `All ${TOTAL_PROBLEMS} Infosys SP and DSE coding questions, not just the first ${FREE_COUNT}`,
    "AI mock interview, resume builder and Job Match",
  ];
  const lead =
    { aptitude: 0, speaking: 1, coding: 2, interview: 3, resume: 3 }[answers.worry ?? ""] ?? -1;

  return (
    <div
      className="relative min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]"
      style={{
        backgroundImage:
          "radial-gradient(circle at 1px 1px, var(--color-rule) 1px, transparent 1.5px)",
        backgroundSize: "24px 24px",
      }}
    >
      {/* Progress: the one flame bar */}
      <div className="fixed inset-x-0 top-0 z-20 border-b border-[var(--color-rule)] bg-[var(--color-paper)]/95 backdrop-blur-sm">
        <div
          className="h-2 w-full border-b-2 border-[var(--color-ink)] bg-[var(--color-paper-2)]"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Setup progress"
        >
          <div
            className="h-full bg-[var(--color-accent)] transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mx-auto flex max-w-[860px] items-center justify-between gap-2 px-4 py-3 sm:px-5 sm:py-4">
          <span className="font-display text-lg uppercase sm:text-xl">you’re selected</span>
          {step >= 0 && step < total && (
            <span className="text-[13px] font-bold uppercase tracking-[0.12em] text-[var(--color-muted)]">
              Question {step + 1} of {total}
            </span>
          )}
          {step < total && (
            <button
              onClick={skipAll}
              className="text-[14px] font-medium text-[var(--color-muted)] underline decoration-[var(--color-rule)] underline-offset-4 hover:text-[var(--color-ink)]"
            >
              Skip for now
            </button>
          )}
        </div>
      </div>

      <main className="mx-auto flex min-h-screen max-w-[860px] flex-col justify-center px-4 pb-36 pt-24 sm:px-5 sm:pb-40">
        <div key={step} className={dir > 0 ? "htb-q-next" : "htb-q-prev"}>
          {step === -1 && (
            <section>
              <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[var(--color-agni-text)]">
                Welcome{first ? `, ${first}` : ""}
              </p>
              <h1 className="mt-3 font-display text-[clamp(1.85rem,6.8vw,4.25rem)] font-normal uppercase leading-[1.15]">
                Let's build{" "}
                <mark className="bg-[var(--color-accent)] px-2 text-[var(--color-ink)] [box-decoration-break:clone]">
                  your plan
                </mark>
              </h1>
              <p className="mt-5 max-w-[48ch] text-[19px] leading-snug text-[var(--color-muted)]">
                {total} quick questions, about a minute. We'll use your answers to point you at the
                right things first, so you don't have to hunt.
              </p>
              <button
                onClick={() => go(0)}
                className="mt-9 inline-flex items-center gap-3 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-7 py-4 text-[17px] font-semibold shadow-[4px_4px_0_var(--color-ink)] transition-transform hover:translate-x-0.5 hover:translate-y-0.5 active:translate-x-1 active:translate-y-1"
              >
                Start <ArrowRight className="h-5 w-5" aria-hidden />
              </button>
            </section>
          )}

          {q && (
            <section>
              <h1
                className="font-['Inter'] text-[clamp(1.9rem,4.4vw,3rem)] font-extrabold normal-case leading-[1.1] tracking-[-0.03em] [text-wrap:balance]"
                style={{ fontFamily: "Inter, sans-serif" }}
              >
                <Title q={q} />
              </h1>
              {q.help && <p className="mt-3 text-[15px] text-[var(--color-muted)]">{q.help}</p>}

              {q.kind === "text" ? (
                <textarea
                  autoFocus
                  value={answers.note ?? ""}
                  onChange={(e) =>
                    setAnswers((a) => ({ ...a, note: e.target.value.slice(0, 300) }))
                  }
                  rows={4}
                  placeholder="For example: I always run out of time in the aptitude round."
                  className="mt-8 w-full resize-none border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] p-4 text-[17px] leading-relaxed placeholder:text-[var(--color-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
                />
              ) : (
                <Options
                  q={q}
                  picked={(answers as Record<string, string | undefined>)[q.id]}
                  multi={answers.companies ?? []}
                  onPick={pick}
                />
              )}

              {/* The moment you pick, the app answers back. */}
              <p
                className="mt-5 min-h-[28px] text-[17px] font-semibold text-[var(--color-agni-text)]"
                aria-live="polite"
              >
                {reaction && (
                  <span key={reaction} className="htb-react">
                    {reaction}
                  </span>
                )}
              </p>

              {(q.kind !== "single" || false) && (
                <div className="mt-6 flex items-center gap-4">
                  <button
                    onClick={next}
                    disabled={!canContinue}
                    className="inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-6 py-3 text-[16px] font-semibold shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:translate-x-px hover:translate-y-px disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {q.kind === "text" && !answers.note
                      ? "Skip this one"
                      : step === total - 1
                        ? "Build my plan"
                        : "Continue"}{" "}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              )}
            </section>
          )}

          {step === total && (
            <section className="text-center">
              <p className="font-display text-[clamp(2rem,4.5vw,3rem)] uppercase leading-none">
                Building your plan
              </p>
              <div className="mx-auto mt-6 h-3 w-64 border-2 border-[var(--color-ink)] bg-[var(--color-paper-2)]">
                <div className="htb-fill h-full bg-[var(--color-accent)]" />
              </div>
            </section>
          )}

          {step === total + 1 && (
            <section>
              <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[var(--color-agni-text)]">
                Your plan{first ? `, ${first}` : ""}
              </p>
              <h1 className="mt-3 font-display text-[clamp(2.25rem,5vw,3.5rem)] font-normal uppercase leading-none">
                Start with these three
              </h1>
              <ol className="mt-7 grid gap-3">
                {steps.map((s, i) => (
                  <li key={s.to}>
                    <Link
                      to={s.to}
                      className="group flex items-start gap-4 border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] p-4 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)]"
                    >
                      <span className="flex h-9 w-9 flex-none items-center justify-center bg-[var(--color-accent)] font-display text-xl">
                        {i + 1}
                      </span>
                      <span>
                        <span className="block text-[18px] font-bold leading-tight">{s.label}</span>
                        <span className="mt-1 block text-[15px] text-[var(--color-muted)]">
                          {s.why}
                        </span>
                      </span>
                      <ArrowRight
                        className="ml-auto mt-1 h-5 w-5 flex-none transition-transform group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </Link>
                  </li>
                ))}
              </ol>

              {!isPremium && (
                <div className="mt-8 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] p-4 shadow-[6px_6px_0_var(--color-ink)] sm:p-6">
                  <p className="text-[12px] font-bold uppercase tracking-[0.14em]">Premium</p>
                  <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
                    <p className="font-display text-[clamp(1.65rem,6vw,2.75rem)] uppercase leading-none">
                      Go all the way
                    </p>
                    <p className="font-['Inter'] text-[28px] font-extrabold leading-none">
                      ₹{price}
                      <span className="ml-2 text-[14px] font-medium">
                        one payment, no subscription
                      </span>
                    </p>
                  </div>
                  <ul className="mt-5 grid gap-2.5 text-[15px]">
                    {perks.map((p, i) => (
                      <li
                        key={p}
                        className={`flex items-start gap-3 ${i === lead ? "font-bold" : ""}`}
                      >
                        <Check className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
                        <span>
                          {p}
                          {i === lead && (
                            <span className="ml-2 bg-[var(--color-ink)] px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--color-paper)]">
                              Matches your answer
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => setPay(true)}
                      className="inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-ink)] px-6 py-3 text-[16px] font-semibold !text-[var(--color-paper)] transition-transform hover:translate-x-px hover:translate-y-px"
                    >
                      Unlock Premium <ArrowRight className="h-4 w-4" aria-hidden />
                    </button>
                    <button
                      onClick={() => nav("/today", { replace: true })}
                      className="px-2 py-3 text-[15px] font-semibold underline underline-offset-4"
                    >
                      Continue free for now
                    </button>
                  </div>
                </div>
              )}
              {isPremium && (
                <button
                  onClick={() => nav("/today", { replace: true })}
                  className="mt-8 inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-6 py-3 text-[16px] font-semibold shadow-[3px_3px_0_var(--color-ink)]"
                >
                  Go to Today <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              )}
            </section>
          )}
        </div>
      </main>

      {/* Back, and one encouraging fact for the question on screen */}
      {q && (
        <footer className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex max-w-[860px] items-center gap-3 px-4 py-3 sm:gap-5 sm:px-5 sm:py-4">
            <button
              onClick={back}
              aria-label="Previous question"
              className="flex h-11 w-11 flex-none items-center justify-center border-2 border-[var(--color-ink)] hover:bg-[var(--color-paper-2)]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </button>
            <div
              key={q.id}
              className="htb-q-next flex min-w-0 flex-1 items-center gap-3 border-l-4 border-[var(--color-accent)] pl-3 sm:gap-4 sm:pl-4"
            >
              <span className="font-display text-[clamp(1.35rem,4.5vw,2.25rem)] leading-none">
                {q.stat.big}
              </span>
              <span className="min-w-0 text-[12.5px] leading-snug sm:text-[13.5px]">
                {q.stat.text}
                <span className="mt-0.5 block text-[12px] text-[var(--color-muted)]">
                  {q.stat.source}
                </span>
              </span>
            </div>
          </div>
        </footer>
      )}

      <PaymentPopup isOpen={pay} onClose={() => setPay(false)} />
    </div>
  );
}
