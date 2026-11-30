import { useRef } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Header from "@/components/Header";
import SEO from "@/components/SEO";
import LegalNote from "@/components/LegalNote";
import { useGsapReveal } from "@/hooks/useGsapReveal";
import { COMPANIES, SKILLS, getCompany, type SkillId } from "@/lib/companies";
import { BTN, DISPLAY, SHEET, WRAP } from "./ui";

const CompanyPage = () => {
  const { company: id } = useParams();
  const company = getCompany(id);
  const page = useRef<HTMLDivElement>(null);
  useGsapReveal(page, [id]);

  if (!company) return <Navigate to="/companies" replace />;

  // Skills this company's rounds touch, heaviest first.
  const touched = new Set<SkillId>(company.rounds.flatMap((r) => r.skills));
  const focus = [...touched].sort((a, b) => (company.weight[b] ?? 1) - (company.weight[a] ?? 1));
  const others = COMPANIES.filter((c) => c.id !== company.id);

  return (
    <div ref={page} className="min-h-screen bg-[var(--color-paper)] font-sans text-[var(--color-ink)]">
      <SEO
        title={`${company.name} Placement Preparation | Harry The Blaze`}
        description={`How to prepare for ${company.name} fresher hiring: the commonly reported rounds, what to practise, tips and a daily plan. Independent practice, not affiliated with ${company.name}.`}
      />
      <Header />
      <main>
        <section className={`${WRAP} pb-12 pt-28 lg:pt-32`}>
          <Link to="/companies" className="text-sm font-semibold underline underline-offset-4">All companies</Link>
          <h1 data-intro className={`${DISPLAY} mt-4 text-[clamp(2.9rem,7vw,6rem)] leading-[0.92]`}>
            Preparing for {company.name}
          </h1>
          <p data-intro className="mt-5 max-w-[56ch] text-lg leading-snug">{company.line}</p>
          <ul data-intro className="mt-5 flex flex-wrap gap-2" aria-label="Roles">
            {company.roles.map((r) => (
              <li key={r} className="rounded-full bg-[var(--color-paper-3)] px-3.5 py-1.5 text-sm font-semibold">{r}</li>
            ))}
          </ul>
          <div data-intro className="mt-8 flex flex-col gap-5 sm:flex-row">
            <Link to={`/plan?company=${company.id}`} className={`${BTN} bg-[var(--color-accent)]`}>
              Make my {company.name} plan <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            {company.hub && (
              <Link to={company.hub.to} className={`${BTN} bg-[var(--color-paper-3)]`}>
                {company.hub.label} <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            )}
          </div>
        </section>

        <section className={`${WRAP} pb-14`} aria-labelledby="rounds-title">
          <h2 id="rounds-title" data-reveal className={`${DISPLAY} text-[clamp(2rem,4.5vw,3.5rem)]`}>The rounds, as commonly reported</h2>
          <ol data-reveal-group className="mt-8 grid gap-4 lg:grid-cols-2">
            {company.rounds.map((r, i) => (
              <li key={r.name} className={`${SHEET} rounded-[20px] p-6`}>
                <p className="font-display text-4xl leading-none text-[var(--color-accent)]">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 text-xl font-semibold">{r.name}</h3>
                <p className="mt-2 text-[15px] leading-snug">{r.what}</p>
                <p className="mt-3 text-sm text-[var(--color-muted)]">Tests: {r.skills.map((s) => SKILLS[s].label).join(", ")}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-[var(--color-muted)]">
            Processes change between years and campuses. Check the official notice for your drive.
          </p>
        </section>

        <section className={`${WRAP} pb-14`} aria-labelledby="practice-title">
          <h2 id="practice-title" data-reveal className={`${DISPLAY} text-[clamp(2rem,4.5vw,3.5rem)]`}>What to practise, in order</h2>
          <ul data-reveal-group className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {focus.map((s) => (
              <li key={s} className={`${SHEET} rounded-[20px] p-5`}>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                  Weight {company.weight[s] ?? 1} of 5
                </p>
                <h3 className="mt-1 text-lg font-semibold">{SKILLS[s].label}</h3>
                <p className="mt-1 text-sm text-[var(--color-muted)]">{SKILLS[s].prompt}</p>
                <Link to={SKILLS[s].practice.to} className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">
                  {SKILLS[s].practice.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${WRAP} pb-14`} aria-labelledby="tips-title">
          <h2 id="tips-title" data-reveal className={`${DISPLAY} text-[clamp(2rem,4.5vw,3.5rem)]`}>Tips</h2>
          <ul data-reveal-group className="mt-6 grid max-w-[70ch] gap-3">
            {company.tips.map((t) => (
              <li key={t} className="border-l-4 border-[var(--color-accent)] pl-4 text-base leading-snug">{t}</li>
            ))}
          </ul>
        </section>

        <section className={`${WRAP} pb-14`} aria-labelledby="faq-title">
          <h2 id="faq-title" data-reveal className={`${DISPLAY} text-[clamp(2rem,4.5vw,3.5rem)]`}>Questions</h2>
          <dl data-reveal-group className="mt-6 grid max-w-[70ch] gap-5">
            {company.faq.map((f) => (
              <div key={f.q}>
                <dt className="text-base font-semibold">{f.q}</dt>
                <dd className="mt-1 text-[15px] leading-snug">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${WRAP} pb-14`} aria-label="Other companies">
          <h2 className="text-lg font-semibold">Also preparing for</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {others.map((c) => (
              <li key={c.id}>
                <Link to={`/companies/${c.id}`} className="inline-block rounded-full bg-[var(--color-paper-3)] px-4 py-2 text-sm font-semibold">{c.name}</Link>
              </li>
            ))}
          </ul>
        </section>

        <LegalNote className={`${WRAP} pb-12`} />
      </main>
    </div>
  );
};

export default CompanyPage;
