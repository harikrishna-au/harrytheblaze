import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import PaymentPopup from "@/components/PaymentPopup";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { PROMO_PRICE, REGULAR_PRICE, isPromoLive } from "@/lib/promo";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { useGroup } from "./journey";
import { QUESTIONS, firstSteps, skipOnboardingThisSession, useOnboarding, type Answers, type Question } from "./onboarding";

/** Renders the title with its key phrase highlighted in flame. */
const Title = ({ q }: { q: Question }) => {
  const i = q.title.indexOf(q.hl);
  if (i < 0) return <>{q.title}</>;
  return (
    <>
      {q.title.slice(0, i)}
      <mark className="bg-[var(--color-accent)] px-1.5 text-[var(--color-ink)] [box-decoration-break:clone]">{q.hl}</mark>
      {q.title.slice(i + q.hl.length)}
    </>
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
  const advance = useRef<number>();

  // Lift the cookie notice above the stat strip while the questions are on screen, so neither hides the other.
  useEffect(() => {
    document.body.classList.add("htb-welcome");
    return () => document.body.classList.remove("htb-welcome");
  }, []);

  const q = step >= 0 && step < total ? QUESTIONS[step] : null;
  const pct = step < 0 ? 0 : Math.min(100, Math.round((Math.min(step, total) / total) * 100));

  const go = useCallback((to: number) => {
    setDir(to >= step ? 1 : -1);
    setStep(to);
  }, [step]);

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
        const next = id === "unsure" ? (cur.includes("unsure") ? [] : ["unsure"]) : cur.filter((x) => x !== "unsure");
        return { ...a, companies: next.includes(id) ? next.filter((x) => x !== id) : id === "unsure" ? next.concat(id) : [...next, id] };
      });
      return;
    }
    setAnswers((a) => ({ ...a, [q.id]: id }));
    window.clearTimeout(advance.current);
    advance.current = window.setTimeout(() => go(step + 1), 380);
  };

  const canContinue = !q ? true : q.kind === "multi" ? (answers.companies?.length ?? 0) > 0 : q.kind === "text" ? true : !!(answers as Record<string, unknown>)[q.id];
  const next = () => { if (canContinue) go(step + 1); };
  const back = () => { window.clearTimeout(advance.current); go(Math.max(-1, step - 1)); };
  const skipAll = () => { skipOnboardingThisSession(); nav("/today", { replace: true }); };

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
  const lead = { aptitude: 0, speaking: 1, coding: 2, interview: 3, resume: 3 }[answers.worry ?? ""] ?? -1;

  return (
    <div className="relative min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, var(--color-rule) 1px, transparent 1.5px)", backgroundSize: "24px 24px" }}>
      {/* Progress: the one flame bar */}
      <div className="fixed inset-x-0 top-0 z-20">
        <div className="h-2 w-full border-b-2 border-[var(--color-ink)] bg-[var(--color-paper-2)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
          <div className="h-full bg-[var(--color-accent)] transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ width: `${pct}%` }} />
        </div>
        <div className="mx-auto flex max-w-[860px] items-center justify-between px-5 py-4">
          <span className="font-display text-xl uppercase">Harry The Blaze</span>
          {step >= 0 && step < total && (
            <span className="text-[13px] font-bold uppercase tracking-[0.12em] text-[var(--color-muted)]">
              Question {step + 1} of {total}
            </span>
          )}
          {step < total && (
            <button onClick={skipAll} className="text-[14px] font-medium text-[var(--color-muted)] underline decoration-[var(--color-rule)] underline-offset-4 hover:text-[var(--color-ink)]">Skip for now</button>
          )}
        </div>
      </div>

      <main className="mx-auto flex min-h-screen max-w-[860px] flex-col justify-center px-5 pb-40 pt-24">
        <div key={step} className={dir > 0 ? "htb-q-next" : "htb-q-prev"}>
          {step === -1 && (
            <section>
              <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[var(--color-agni-text)]">Welcome{first ? `, ${first}` : ""}</p>
              <h1 className="mt-3 font-display text-[clamp(2.5rem,6vw,4.25rem)] font-normal uppercase leading-[1.15]">
                Let's build <mark className="bg-[var(--color-accent)] px-2 text-[var(--color-ink)] [box-decoration-break:clone]">your plan</mark>
              </h1>
              <p className="mt-5 max-w-[48ch] text-[19px] leading-snug text-[var(--color-muted)]">
                {total} quick questions, about a minute. We'll use your answers to point you at the right things first, so you don't have to hunt.
              </p>
              <button onClick={() => go(0)} className="mt-9 inline-flex items-center gap-3 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-7 py-4 text-[17px] font-semibold shadow-[4px_4px_0_var(--color-ink)] transition-transform hover:translate-x-0.5 hover:translate-y-0.5 active:translate-x-1 active:translate-y-1">
                Start <ArrowRight className="h-5 w-5" aria-hidden />
              </button>
            </section>
          )}

          {q && (
            <section>
              <h1 className="font-['Inter'] text-[clamp(1.9rem,4.4vw,3rem)] font-extrabold normal-case leading-[1.1] tracking-[-0.03em] [text-wrap:balance]" style={{ fontFamily: "Inter, sans-serif" }}>
                <Title q={q} />
              </h1>
              {q.help && <p className="mt-3 text-[15px] text-[var(--color-muted)]">{q.help}</p>}

              {q.kind === "text" ? (
                <textarea
                  autoFocus
                  value={answers.note ?? ""}
                  onChange={(e) => setAnswers((a) => ({ ...a, note: e.target.value.slice(0, 300) }))}
                  rows={4}
                  placeholder="For example: I always run out of time in the aptitude round."
                  className="mt-8 w-full resize-none border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] p-4 text-[17px] leading-relaxed placeholder:text-[var(--color-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
                />
              ) : (
                <div role={q.kind === "multi" ? "group" : "radiogroup"} aria-label={q.title} className={`mt-8 grid gap-3 ${q.kind === "multi" ? "grid-cols-2 sm:grid-cols-3" : "sm:grid-cols-1"}`}>
                  {q.options!.map((o, n) => {
                    const on = q.kind === "multi" ? !!answers.companies?.includes(o.id) : (answers as Record<string, unknown>)[q.id] === o.id;
                    return (
                      <button
                        key={o.id}
                        role={q.kind === "multi" ? "checkbox" : "radio"}
                        aria-checked={on}
                        onClick={() => pick(o.id)}
                        className={`group flex items-center gap-4 border-2 border-[var(--color-ink)] px-4 py-3.5 text-left text-[17px] font-semibold transition-[transform,box-shadow,background-color] duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)] ${on ? "bg-[var(--color-accent)] shadow-[4px_4px_0_var(--color-ink)]" : "bg-[var(--color-paper-3)]"}`}
                      >
                        <span className={`flex h-7 w-7 flex-none items-center justify-center border-2 border-[var(--color-ink)] text-[13px] font-bold ${on ? "bg-[var(--color-ink)] text-[var(--color-paper)]" : "bg-[var(--color-paper-2)]"}`}>
                          {on ? <Check className="h-4 w-4" aria-hidden /> : q.kind === "single" ? n + 1 : ""}
                        </span>
                        <span className="leading-snug">{o.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {(q.kind !== "single" || false) && (
                <div className="mt-6 flex items-center gap-4">
                  <button onClick={next} disabled={!canContinue} className="inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-6 py-3 text-[16px] font-semibold shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:translate-x-px hover:translate-y-px disabled:cursor-not-allowed disabled:opacity-40">
                    {q.kind === "text" && !answers.note ? "Skip this one" : step === total - 1 ? "Build my plan" : "Continue"} <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              )}
            </section>
          )}

          {step === total && (
            <section className="text-center">
              <p className="font-display text-[clamp(2rem,4.5vw,3rem)] uppercase leading-none">Building your plan</p>
              <div className="mx-auto mt-6 h-3 w-64 border-2 border-[var(--color-ink)] bg-[var(--color-paper-2)]"><div className="htb-fill h-full bg-[var(--color-accent)]" /></div>
            </section>
          )}

          {step === total + 1 && (
            <section>
              <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[var(--color-agni-text)]">Your plan{first ? `, ${first}` : ""}</p>
              <h1 className="mt-3 font-display text-[clamp(2.25rem,5vw,3.5rem)] font-normal uppercase leading-none">Start with these three</h1>
              <ol className="mt-7 grid gap-3">
                {steps.map((s, i) => (
                  <li key={s.to}>
                    <Link to={s.to} className="group flex items-start gap-4 border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] p-4 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)]">
                      <span className="flex h-9 w-9 flex-none items-center justify-center bg-[var(--color-accent)] font-display text-xl">{i + 1}</span>
                      <span>
                        <span className="block text-[18px] font-bold leading-tight">{s.label}</span>
                        <span className="mt-1 block text-[15px] text-[var(--color-muted)]">{s.why}</span>
                      </span>
                      <ArrowRight className="ml-auto mt-1 h-5 w-5 flex-none transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ol>

              {!isPremium && (
                <div className="mt-8 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] p-6 shadow-[6px_6px_0_var(--color-ink)]">
                  <p className="text-[12px] font-bold uppercase tracking-[0.14em]">Premium</p>
                  <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
                    <p className="font-display text-[clamp(2rem,4vw,2.75rem)] uppercase leading-none">Go all the way</p>
                    <p className="font-['Inter'] text-[28px] font-extrabold leading-none">₹{price}<span className="ml-2 text-[14px] font-medium">one payment, no subscription</span></p>
                  </div>
                  <ul className="mt-5 grid gap-2.5 text-[15px]">
                    {perks.map((p, i) => (
                      <li key={p} className={`flex items-start gap-3 ${i === lead ? "font-bold" : ""}`}>
                        <Check className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
                        <span>{p}{i === lead && <span className="ml-2 bg-[var(--color-ink)] px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--color-paper)]">Matches your answer</span>}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button onClick={() => setPay(true)} className="inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-ink)] px-6 py-3 text-[16px] font-semibold !text-[var(--color-paper)] transition-transform hover:translate-x-px hover:translate-y-px">
                      Unlock Premium <ArrowRight className="h-4 w-4" aria-hidden />
                    </button>
                    <button onClick={() => nav("/today", { replace: true })} className="px-2 py-3 text-[15px] font-semibold underline underline-offset-4">Continue free for now</button>
                  </div>
                </div>
              )}
              {isPremium && (
                <button onClick={() => nav("/today", { replace: true })} className="mt-8 inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-6 py-3 text-[16px] font-semibold shadow-[3px_3px_0_var(--color-ink)]">
                  Go to Today <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              )}
            </section>
          )}
        </div>
      </main>

      {/* Back, and one encouraging fact for the question on screen */}
      {q && (
        <footer className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-[var(--color-ink)] bg-[var(--color-paper-3)]">
          <div className="mx-auto flex max-w-[860px] items-center gap-5 px-5 py-4">
            <button onClick={back} aria-label="Previous question" className="flex h-11 w-11 flex-none items-center justify-center border-2 border-[var(--color-ink)] hover:bg-[var(--color-paper-2)]">
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </button>
            <div key={q.id} className="htb-q-next flex min-w-0 flex-1 items-center gap-4 border-l-4 border-[var(--color-accent)] pl-4">
              <span className="font-display text-[clamp(1.6rem,3.4vw,2.25rem)] leading-none">{q.stat.big}</span>
              <span className="min-w-0 text-[13.5px] leading-snug">
                {q.stat.text}
                <span className="mt-0.5 block text-[12px] text-[var(--color-muted)]">{q.stat.source}</span>
              </span>
            </div>
          </div>
        </footer>
      )}

      <PaymentPopup isOpen={pay} onClose={() => setPay(false)} />
    </div>
  );
}
