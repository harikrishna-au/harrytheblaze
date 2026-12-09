import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import { COMPANIES, SKILLS, SKILL_IDS } from "@/lib/companies";

const CompaniesIndex = () => (
  <AppShell>
    <SEO
      title="IT Placement Preparation by Company | you’re selected"
      description="Prepare for TCS, Infosys, Wipro, Accenture, Cognizant, Capgemini and HCLTech placements. See the commonly reported rounds, what to practise and a daily plan."
    />
    <div className="ws-page">
      <p className="ws-kicker">Every IT placement, one place</p>
      <h1 className="ws-h1">
        Pick your company. <em>Practise the right things.</em>
      </h1>
      <p className="ws-sub">
        Most IT drives test the same handful of skills in a different order. Choose the company you
        are facing, see the rounds that are commonly reported, and get a daily 20-minute plan that
        fits the days you have left.
      </p>
      <div className="ws-acts">
        <Link to="/plan" className="ws-btn primary">
          Make my plan <ArrowRight aria-hidden />
        </Link>
        <a href="#skills" className="ws-btn">
          What every drive tests
        </a>
      </div>

      <section className="ws-sec" aria-labelledby="co-title">
        <h2 id="co-title" className="ws-h2">
          Companies
        </h2>
        <ul className="ws-cards three">
          {COMPANIES.map((c) => (
            <li key={c.id}>
              <Link to={`/companies/${c.id}`} className="ws-card">
                <h3>
                  {c.name}
                  <ArrowUpRight aria-hidden />
                </h3>
                <p>{c.line}</p>
                <p className="ws-faint">{c.roles.join(" · ")}</p>
                <p className="foot ws-mono">
                  {c.depth === "deep"
                    ? "Dedicated practice on this site"
                    : "Overview, shared practice tools"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="skills"
        className="ws-sec"
        aria-labelledby="skills-title"
        style={{ scrollMarginTop: 72 }}
      >
        <h2 id="skills-title" className="ws-h2">
          What every drive tests
        </h2>
        <p className="ws-sub" style={{ marginBottom: 12 }}>
          Whatever the company, preparation comes down to these six skills. The plan weights them by
          what each company leans on.
        </p>
        <ul className="ws-cards three">
          {SKILL_IDS.map((id) => (
            <li key={id} className="ws-card">
              <h3 style={{ fontSize: 17 }}>{SKILLS[id].label}</h3>
              <p className="ws-muted">{SKILLS[id].prompt}</p>
              <p className="foot">
                <Link to={SKILLS[id].practice.to} className="ws-link">
                  {SKILLS[id].practice.label}
                </Link>
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  </AppShell>
);

export default CompaniesIndex;
