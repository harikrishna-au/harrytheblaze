import { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Header from "@/components/Header";
import SEO from "@/components/SEO";
import LegalNote from "@/components/LegalNote";
import { useGsapReveal } from "@/hooks/useGsapReveal";
import { COMPANIES, SKILLS, SKILL_IDS } from "@/lib/companies";
import { BTN, DISPLAY, SHEET, WRAP } from "./ui";

const CompaniesIndex = () => {
  const page = useRef<HTMLDivElement>(null);
  useGsapReveal(page);

  return (
    <div ref={page} className="min-h-screen bg-[var(--color-paper)] font-sans text-[var(--color-ink)]">
      <SEO
        title="IT Placement Preparation by Company | Harry The Blaze"
        description="Prepare for TCS, Infosys, Wipro, Accenture, Cognizant, Capgemini and HCLTech placements. See the commonly reported rounds, what to practise and a daily plan."
      />
      <Header />
      <main>
        <section className={`${WRAP} pb-12 pt-28 lg:pt-32`}>
          <p data-intro className="text-base font-medium text-[var(--color-muted)]">Every IT placement, one place</p>
          <h1 data-intro className={`${DISPLAY} mt-3 text-[clamp(2.9rem,7vw,6rem)] leading-[0.92]`}>
            Pick your company.
            <em className="block">Practise the right things.</em>
          </h1>
          <p data-intro className="mt-6 max-w-[56ch] text-lg leading-snug">
            Most IT drives test the same handful of skills in a different order. Choose the company you are facing, see the rounds that are
            commonly reported, and get a daily 20-minute plan that fits the days you have left.
          </p>
          <div data-intro className="mt-8 flex flex-col gap-5 sm:flex-row">
            <Link to="/plan" className={`${BTN} bg-[var(--color-accent)]`}>
              Make my plan <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a href="#companies" className={`${BTN} bg-[var(--color-paper-3)]`}>See companies</a>
          </div>
        </section>

        <section id="companies" className={`${WRAP} pb-16`} aria-label="Companies">
          <ul data-reveal-group className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {COMPANIES.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/companies/${c.id}`}
                  className={`${SHEET} group flex h-full flex-col rounded-[20px] p-6 transition-transform duration-[120ms] hover:-translate-y-0.5`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 className={`${DISPLAY} text-3xl`}>{c.name}</h2>
                    <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 opacity-60 group-hover:opacity-100" aria-hidden />
                  </div>
                  <p className="mt-3 text-[15px] leading-snug">{c.line}</p>
                  <p className="mt-4 text-sm text-[var(--color-muted)]">{c.roles.join(" · ")}</p>
                  <p className="mt-auto pt-5 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                    {c.depth === "deep" ? "Dedicated practice on this site" : "Overview, shared practice tools"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${WRAP} pb-16`} aria-labelledby="skills-title">
          <h2 id="skills-title" data-reveal className={`${DISPLAY} text-[clamp(2rem,4.5vw,3.5rem)]`}>What every drive tests</h2>
          <p data-reveal className="mt-3 max-w-[56ch] text-base leading-snug">
            Whatever the company, preparation comes down to these six skills. The plan weights them by what each company leans on.
          </p>
          <ul data-reveal-group className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SKILL_IDS.map((id) => (
              <li key={id} className={`${SHEET} rounded-[20px] p-5`}>
                <h3 className="text-lg font-semibold">{SKILLS[id].label}</h3>
                <p className="mt-1 text-sm text-[var(--color-muted)]">{SKILLS[id].prompt}</p>
                <Link to={SKILLS[id].practice.to} className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">
                  {SKILLS[id].practice.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <LegalNote className={`${WRAP} pb-12`} />
      </main>
    </div>
  );
};

export default CompaniesIndex;
