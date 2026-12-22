import { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import { diagnosticPath, rememberTarget } from "@/lib/targetCompany";
import { COMPANIES, SKILLS, getCompany, type SkillId } from "@/lib/companies";

const CompanyPage = () => {
  const { company: id } = useParams();
  const company = getCompany(id);
  const companyId = company?.id;

  useEffect(() => {
    if (companyId) rememberTarget(companyId);
  }, [companyId]);

  if (!company) return <Navigate to="/companies" replace />;

  // Skills this company's rounds touch, heaviest first.
  const touched = new Set<SkillId>(company.rounds.flatMap((r) => r.skills));
  const focus = [...touched].sort((a, b) => (company.weight[b] ?? 1) - (company.weight[a] ?? 1));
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
          <Link to={diagnosticPath(company.id)} className="ws-btn primary">
            Start free 10-minute check <ArrowRight aria-hidden />
          </Link>
          <Link to={`/plan?company=${company.id}`} className="ws-btn">
            Make my {company.name} plan
          </Link>
          {company.hub && (
            <Link to={company.hub.to} className="ws-btn">
              {company.hub.label} <ArrowUpRight aria-hidden />
            </Link>
          )}
        </div>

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
                  <p className="ws-faint" style={{ margin: 0 }}>
                    Tests: {r.skills.map((s) => SKILLS[s].label).join(", ")}
                  </p>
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
                    <Link to={SKILLS[s].practice.to} className="ws-link">
                      {SKILLS[s].practice.label}
                    </Link>
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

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
