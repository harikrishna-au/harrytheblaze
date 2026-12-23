import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowUpRight, Check } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import NextStep from "@/app/NextStep";
import { useNextActions } from "@/app/useNextActions";
import CompanyJobs from "@/components/CompanyJobs";
import PaymentPopup from "@/components/PaymentPopup";
import { formatBestScore } from "@/lib/activityResults";
import { track } from "@/lib/analytics";
import { suggestTarget } from "@/lib/intent";
import { practiceLink, practicePath } from "@/lib/nextAction";
import { usePricing } from "@/lib/passes";
import { payContext } from "@/lib/payContext";
import { COMMUNICATION_ROUND, readTarget, rememberTarget } from "@/lib/targetCompany";
import { COMPANIES, SKILLS, getCompany, type SkillId } from "@/lib/companies";

const CompanyPage = () => {
  const { company: id } = useParams();
  const company = getCompany(id);
  const companyId = company?.id;

  const { actions, plan, results, isPremium } = useNextActions(company);
  const [mine, setMine] = useState(false);
  const [paying, setPaying] = useState(false);
  const { priceLabel } = usePricing();

  useEffect(() => {
    if (!companyId) return;
    suggestTarget(companyId);
    setMine(readTarget()?.id === companyId);
  }, [companyId]);

  if (!company) return <Navigate to="/companies" replace />;

  // Skills this company's rounds touch, heaviest first.
  const touched = new Set<SkillId>(company.rounds.flatMap((r) => r.skills));
  const focus = [...touched].sort((a, b) => (company.weight[b] ?? 1) - (company.weight[a] ?? 1));
  const round = COMMUNICATION_ROUND[company.id];
  // Offer Premium only where it holds something made for this company.
  const offer =
    !isPremium && (round || company.id === "infosys") ? payContext("", company.id) : null;
  const noteFor = (s: SkillId) =>
    [
      plan?.diagnostic ? `${plan.diagnostic.perSkillPercent[s]}% in your check` : null,
      s === "english" && round && results[round] ? formatBestScore(results[round]) : null,
    ]
      .filter(Boolean)
      .join(" · ");
  const chooseCompany = () => {
    rememberTarget(company.id);
    setMine(true);
    track("target_company_selected", { company: company.id, from: "company_page" });
  };
  const others = COMPANIES.filter((c) => c.id !== company.id);

  return (
    <AppShell>
      <SEO
        title={`${company.name} Placement Preparation | you’re selected`}
        description={`How to prepare for ${company.name} fresher hiring: the commonly reported rounds, what to practise, tips and a daily plan. Independent practice, not affiliated with ${company.name}.`}
      />
      <div className="ws-page">
        <p className="ws-kicker">
          <Link to="/companies" className="ws-link">
            All companies
          </Link>
        </p>
        <h1 className="ws-h1">
          Preparing for <em>{company.name}</em>
        </h1>
        <p className="ws-sub">{company.line}</p>
        <ul className="ws-chips" aria-label="Roles">
          {company.roles.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <div className="ws-acts">
          <Link to={`/plan?company=${company.id}`} className="ws-btn">
            Make my {company.name} plan
          </Link>
          {company.freePractice && (
            <Link to={company.freePractice.to} className="ws-btn">
              {company.freePractice.label}
            </Link>
          )}
          {company.hub && (
            <Link to={company.hub.to} className="ws-btn">
              {company.hub.label} <ArrowUpRight aria-hidden />
            </Link>
          )}
          {mine ? (
            <span className="ws-faint inline-flex items-center gap-1">
              <Check size={16} aria-hidden /> Your target company
            </span>
          ) : (
            <button type="button" className="ws-btn" onClick={chooseCompany}>
              Set as my company
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-4">
          <NextStep actions={actions} from="company" />
        </div>

        {offer && (
          <section className="ws-sec" aria-labelledby="offer-title">
            <h2 id="offer-title" className="ws-h2">
              {offer.title}
            </h2>
            <p className="ws-muted">{offer.lead}. The readiness check and your plan stay free.</p>
            <button
              type="button"
              className="ws-btn primary"
              style={{ marginTop: 12 }}
              onClick={() => setPaying(true)}
            >
              See Premium, {priceLabel}
            </button>
            <PaymentPopup isOpen={paying} onClose={() => setPaying(false)} companyId={company.id} />
          </section>
        )}

        <section className="ws-sec" aria-labelledby="rounds-title">
          <h2 id="rounds-title" className="ws-h2">
            The rounds, as commonly reported
          </h2>
          {/* The rounds are stages, so they use the Path's stepwell. */}
          <ol className="ws-path" style={{ marginTop: 12 }}>
            {company.rounds.map((r, i) => (
              <li key={r.name} className="ws-step" style={{ ["--i" as string]: i, minHeight: 0 }}>
                <div className="well" aria-hidden>
                  <span>{i + 1}</span>
                </div>
                <div className="body">
                  <div className="name">
                    <b>{r.name}</b>
                  </div>
                  <p className="what">{r.what}</p>
                  {r.skills.length > 0 && (
                    <ul className="ws-chips" aria-label={`Practise for ${r.name}`}>
                      {r.skills.map((s) => (
                        <li key={s} style={{ padding: 0, border: 0 }}>
                          <Link to={practicePath(s, company, isPremium)}>
                            {SKILLS[s].label}
                            {noteFor(s) && <span className="ws-faint">&nbsp;· {noteFor(s)}</span>}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <p className="ws-note">
            Processes change between years and campuses. Check the official notice for your drive.
          </p>
        </section>

        <section className="ws-sec" aria-labelledby="practice-title">
          <h2 id="practice-title" className="ws-h2">
            What to practise, in order
          </h2>
          <ul className="ws-cards three">
            {focus.map((s) => {
              const w = company.weight[s] ?? 1;
              return (
                <li key={s} className="ws-card">
                  <p className="ws-mono">Weight {w} of 5</p>
                  <span className="ws-bar" role="img" aria-label={`Weight ${w} of 5`}>
                    <i style={{ width: `${w * 20}%` }} />
                  </span>
                  <h3 style={{ fontSize: 17, marginTop: 6 }}>{SKILLS[s].label}</h3>
                  <p className="ws-muted">{SKILLS[s].prompt}</p>
                  <p className="foot">
                    <Link to={practicePath(s, company, isPremium)} className="ws-link">
                      {practiceLink(s, company, isPremium).label}
                    </Link>
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="mt-8">
          <CompanyJobs company={company} />
        </div>

        <section className="ws-sec" aria-labelledby="tips-title">
          <h2 id="tips-title" className="ws-h2">
            Tips
          </h2>
          <ol className="ws-tips">
            {company.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </section>

        <section className="ws-sec" aria-labelledby="faq-title">
          <h2 id="faq-title" className="ws-h2">
            Questions
          </h2>
          <dl className="ws-faq">
            {company.faq.map((f) => (
              <div key={f.q}>
                <dt>{f.q}</dt>
                <dd>{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="ws-sec" aria-labelledby="also-title">
          <h2 id="also-title" className="ws-h2">
            Also preparing for
          </h2>
          <ul className="ws-chips">
            {others.map((c) => (
              <li key={c.id} style={{ padding: 0, border: 0 }}>
                <Link to={`/companies/${c.id}`}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
};

export default CompanyPage;
