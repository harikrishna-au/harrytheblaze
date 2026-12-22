import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import SEO from "@/components/SEO";
import BuntyClip from "@/components/BuntyClip";
import { track } from "@/lib/analytics";
import { entryGoal, type Goal } from "@/lib/intent";
import { readTarget, rememberTarget } from "@/lib/targetCompany";
import { QUESTIONS, skipOnboardingThisSession, useOnboarding, type Question } from "./onboarding";

type Picks = Partial<Record<Question["id"], string>>;

/** The title with its key phrase highlighted. */
const Title = ({ q }: { q: Question }) => {
  const [before, after] = q.title.split(q.hl);
  return (
    <>
      {before}
      <mark className="whitespace-nowrap bg-[var(--color-accent)] px-1.5 text-[var(--color-ink)] [box-decoration-break:clone]">
        {q.hl}
      </mark>
      {after}
    </>
  );
};

/** First-run questions: at most two, and only what the student's link did not already tell us. */
export default function WelcomePage() {
  const nav = useNavigate();
  const { done, answers, save } = useOnboarding();
  const [picks, setPicks] = useState<Picks>(() => ({
    goal: answers?.goal ?? entryGoal(),
    company: readTarget()?.id ?? answers?.companies?.[0],
  }));
  // Fixed on arrival: someone changing their answers sees both, a new student only the unknown ones.
  const [questions] = useState(() => {
    const unknown = QUESTIONS.filter((q) => !picks[q.id]);
    return done || !unknown.length ? QUESTIONS : unknown;
  });
  const [step, setStep] = useState(0);
  const q = questions[step];
  const picked = picks[q.id];
  const last = step === questions.length - 1;

  useEffect(() => {
    document.body.classList.add("htb-welcome");
    return () => document.body.classList.remove("htb-welcome");
  }, []);

  const next = () => {
    if (!picked) return;
    if (!last) {
      setStep(step + 1);
      window.scrollTo(0, 0);
      return;
    }
    const goal = picks.goal as Goal | undefined;
    const company = picks.company;
    if (company) rememberTarget(company);
    void save({ goal, companies: company ? [company] : [] });
    track("user_goal_selected", { goal: goal ?? "none" });
    track("target_company_selected", { company: company ?? "none", from: "welcome" });
    track("onboarding_completed", { questions: questions.length });
    nav("/today", { replace: true });
  };
  const later = () => {
    skipOnboardingThisSession();
    nav("/today", { replace: true });
  };

  return (
    <div className="welcome-flow min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      <SEO title="Welcome | you’re selected" description="Tell us what you are here for." />
      <header className="welcome-header sticky top-0 z-20 border-b-2 border-[var(--color-ink)] bg-[var(--color-paper)]">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <span className="font-display text-xl uppercase sm:text-2xl">you’re selected</span>
          <span className="flex items-center gap-4 text-sm">
            {questions.length > 1 && (
              <span>
                {step + 1} of {questions.length}
              </span>
            )}
            <button
              type="button"
              onClick={later}
              className="min-h-11 font-semibold underline underline-offset-4"
            >
              {done ? "Cancel" : "Finish later"}
            </button>
          </span>
        </div>
      </header>

      <main className="welcome-layout mx-auto grid max-w-[1180px] gap-8 px-5 pb-16 pt-7 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(290px,350px)] lg:gap-14 lg:pt-12">
        <aside className="welcome-guide lg:order-2 lg:sticky lg:top-32 lg:self-start">
          <div className="welcome-stage" key={q.id}>
            <BuntyClip
              mood={q.id === "goal" ? "wave" : "think"}
              label="Bunty, your guide"
              className="w-full"
            />
          </div>
          <div className="welcome-speech">
            <span className="welcome-speech-name">Bunty</span>
            <p>
              {q.id === "goal"
                ? "Tell me why you came, and I'll put that first."
                : "Pick one, and I'll line up its rounds for you."}
            </p>
          </div>
        </aside>

        <section aria-labelledby="welcome-q">
          <h1
            id="welcome-q"
            className="max-w-[18ch] text-[clamp(2rem,4.5vw,3.2rem)] font-extrabold leading-[1.08] tracking-[-0.035em]"
          >
            <Title q={q} />
          </h1>
          {q.help && <p className="mt-4 text-[var(--color-muted)]">{q.help}</p>}
          <fieldset className="mt-8 grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">{q.title}</legend>
            {q.options.map((o) => (
              <label
                key={o.id}
                className="htb-opt relative flex cursor-pointer items-center gap-4 overflow-hidden border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] px-4 py-3.5 text-[17px] font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-offset-2"
                data-picked={picked === o.id}
              >
                <span className="htb-fillbar" aria-hidden />
                <input
                  type="radio"
                  name={q.id}
                  value={o.id}
                  checked={picked === o.id}
                  onChange={() => setPicks((p) => ({ ...p, [q.id]: o.id }))}
                  className="sr-only"
                />
                <span className="relative z-10 flex-1 leading-snug">{o.label}</span>
                {picked === o.id && <Check className="relative z-10 h-5 w-5" aria-hidden />}
              </label>
            ))}
          </fieldset>
          <div className="mt-8 flex gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex min-h-12 items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] px-4 font-semibold"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden /> Back
              </button>
            )}
            <button
              type="button"
              onClick={next}
              disabled={!picked}
              className="welcome-primary inline-flex min-h-12 items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-6 font-bold shadow-[3px_3px_0_var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {last ? "Show me where to start" : "Continue"}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
