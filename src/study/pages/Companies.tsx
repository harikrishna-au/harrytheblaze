import { Link, useNavigate, useParams } from "react-router-dom";
import { Check, ChevronRight } from "lucide-react";
import {
  COMPANIES,
  SKILL_IDS,
  SKILLS,
  getCompany,
  type Company,
  type SkillId,
} from "@/lib/companies";
import { readTarget, rememberTarget } from "@/lib/targetCompany";
import { CompanyArt, SceneArt } from "../Art";
import { FULL_ITEMS, SHORT_LABEL } from "../data";
import { Offers } from "../Offers";
import { RoundMap } from "../RoundMap";
import { useStudy } from "../store";
import { usePasses } from "../pricing";
import { Page, PageHeader, RowLink, SkillTile } from "../ui";
import { useOpenJobs } from "@/components/CompanyJobs";
import { NotFound } from "./Account";

function priorityText(weight: number) {
  if (weight >= 5) return "High priority";
  if (weight === 4) return "Important";
  if (weight === 3) return "Tested";
  return "Light";
}

function orderedSkills(company: Company): SkillId[] {
  return [...SKILL_IDS].sort((a, b) => (company.weight[b] ?? 1) - (company.weight[a] ?? 1));
}

export function CompanyList() {
  const { company: savedCompany } = useStudy();
  const mine = savedCompany ?? readTarget()?.id ?? null;

  const list = [...COMPANIES].sort((a, b) => Number(b.id === mine) - Number(a.id === mine));

  return (
    <Page
      title="IT Placement Preparation by Company"
      description="Prepare for TCS, Infosys, Wipro, Accenture, Cognizant, Capgemini and HCLTech placements. See the commonly reported rounds, what to practise and a daily plan."
      wide
    >
      <PageHeader
        art={<SceneArt scene="companies" />}
        tone="companies"
        title="Companies"
        sub="Reported rounds, what to practise first, and tips for each drive."
      />

      <section aria-labelledby="companies-list-heading">
        <h2 id="companies-list-heading" className="sr">
          All companies
        </h2>
        <ul className="st-art-grid">
          {list.map((c) => {
            const isTarget = c.id === mine;
            return (
              <li key={c.id} className={isTarget ? "feature" : undefined}>
                <Link
                  to={`/companies/${c.id}`}
                  className={`st-art-card${isTarget ? " target" : ""}`}
                >
                  <CompanyArt id={c.id} />
                  <span className="st-art-body">
                    {isTarget && (
                      <span className="st-small st-art-target">
                        <Check aria-hidden="true" />
                        Your target
                      </span>
                    )}
                    <span className="st-art-name">{c.name}</span>
                    <span className="st-art-desc">{c.line}</span>
                    <span className="st-art-foot">{c.rounds.length} reported rounds</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="st-small">
        Not sure where you stand?{" "}
        <Link to="/check" className="st-link">
          Take the 5-minute readiness check
        </Link>
      </p>
    </Page>
  );
}

export function CompanyPage() {
  const passes = usePasses();
  const { id } = useParams();
  const navigate = useNavigate();
  const state = useStudy();
  const company = getCompany(id);

  if (!company) return <NotFound />;

  const isCurrent = !!(state.user && state.setupDone && state.company === company.id);
  const skills = orderedSkills(company);
  const paidForCompany = FULL_ITEMS.filter((item) => item.company === company.id);

  const handlePrepare = () => {
    rememberTarget(company.id);
    if (!state.user) {
      navigate(`/check?company=${company.id}`);
      return;
    }
    navigate(`/setup?company=${company.id}&return_to=/today`);
  };

  return (
    <Page
      title={`${company.name} Placement Preparation`}
      description={`How to prepare for ${company.name} fresher hiring: the commonly reported rounds, what to practise, tips and a daily plan. Independent practice, not affiliated with ${company.name}.`}
      wide
    >
      <PageHeader
        back={{ to: "/companies", label: "All companies" }}
        art={<CompanyArt id={company.id} />}
        tone="company"
        title={company.name}
        sub={company.line}
        meta={`Typical fresher roles: ${company.roles.join(", ")}`}
      />

      <div className="st-cols">
        <div className="st-col-main">
          <section
            className={`st-card ${isCurrent ? "pine-accent" : "focus"} st-stack`}
            aria-labelledby="co-action-heading"
          >
            {isCurrent ? (
              <>
                <div className="st-tight">
                  <h2 id="co-action-heading">Your target company</h2>
                  <p className="st-sub">
                    Your daily plan and practice order are set for {company.name}.
                  </p>
                </div>
                <div className="st-actions">
                  <Link to="/plan" className="st-btn main">
                    Open your plan
                  </Link>
                  <Link to={`/check?company=${company.id}`} className="st-btn">
                    Take readiness check
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="st-tight">
                  <h2 id="co-action-heading">Prepare for {company.name}</h2>
                  <p className="st-sub">
                    {state.user
                      ? `Set ${company.name} as your target company and choose your test date.`
                      : `Start with a free 5-minute check for ${company.name}. No sign-in needed.`}
                  </p>
                </div>
                <div className="st-actions">
                  <button type="button" className="st-btn main" onClick={handlePrepare}>
                    Prepare for {company.name}
                  </button>
                  {!state.user && (
                    <Link
                      to={`/signup?return_to=${encodeURIComponent("/setup")}`}
                      className="st-btn"
                      onClick={() => rememberTarget(company.id)}
                    >
                      Create free account
                    </Link>
                  )}
                </div>
              </>
            )}
          </section>

          <section aria-labelledby="co-rounds-heading" className="st-stack">
            <div className="st-tight">
              <h2 id="co-rounds-heading">Reported rounds</h2>
              <p className="st-small">
                Processes change by campus and year. Check your drive notice for exact details.
              </p>
            </div>
            <RoundMap
              company={company}
              scores={state.user ? state.scores : null}
              compact={false}
              labelledBy="co-rounds-heading"
            />
          </section>

          <Offers place="company" companyId={company.id} title={`Full ${company.name} practice`} />

          <section aria-labelledby="co-order-heading" className="co-order">
            <div className="st-tight">
              <h2 id="co-order-heading">What to practise in order</h2>
              <p className="st-small">Ordered by how much each skill matters for {company.name}.</p>
            </div>
            <ul className="st-list">
              {skills.map((skill) => {
                const weight = company.weight[skill] ?? 1;
                const to =
                  !state.user && skill === "coding"
                    ? `/coding-questions?company=${company.id}`
                    : `/practice/${skill}`;
                return (
                  <li key={skill}>
                    <RowLink
                      to={to}
                      lead={<SkillTile skill={skill} size="sm" />}
                      title={SHORT_LABEL[skill]}
                      sub={SKILLS[skill].prompt}
                      end={priorityText(weight)}
                    />
                  </li>
                );
              })}
              {paidForCompany.map((item) => (
                <li key={item.id}>
                  <RowLink
                    to={
                      state.pass || (item.id === "coding" && state.infy)
                        ? item.to
                        : `/full/${item.id}`
                    }
                    lead={<SkillTile skill={item.skill} size="sm" />}
                    title={item.name}
                    sub={item.what}
                    end={
                      state.pass || (item.id === "coding" && state.infy)
                        ? "Included in your pass"
                        : `From ₹${passes.drive.price}`
                    }
                  />
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="st-col-side">
          {(company.hub || company.freePractice) && (
            <section className="st-card quiet" aria-labelledby="co-hub-heading">
              <h2 id="co-hub-heading">Made for {company.name}</h2>
              <ul className="st-list">
                {company.freePractice && (
                  <li>
                    <RowLink
                      to={company.freePractice.to}
                      title={company.freePractice.label}
                      sub="Open to everyone"
                    />
                  </li>
                )}
                {company.hub && (
                  <li>
                    <RowLink to={company.hub.to} title={company.hub.label} sub={company.hub.note} />
                  </li>
                )}
              </ul>
            </section>
          )}
          <OpenJobs company={company} />
          <section className="st-card quiet" aria-labelledby="co-tips-heading">
            <h2 id="co-tips-heading">Tips</h2>
            <ul className="st-plain">
              {company.tips.map((tip) => (
                <li key={tip} className="st-small" style={{ color: "var(--ink)" }}>
                  {tip}
                </li>
              ))}
            </ul>
          </section>

          <section className="st-card quiet" aria-labelledby="co-faq-heading">
            <h2 id="co-faq-heading">Common questions</h2>
            <ul className="st-list">
              {company.faq.map((entry) => (
                <li key={entry.q}>
                  <details className="st-details">
                    <summary>
                      <ChevronRight aria-hidden="true" />
                      <span>{entry.q}</span>
                    </summary>
                    <p className="st-small" style={{ paddingInlineStart: 28 }}>
                      {entry.a}
                    </p>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </Page>
  );
}

/** Open roles at this company from the live job list. Nothing when there are none. */
function OpenJobs({ company }: { company: Company }) {
  const jobs = useOpenJobs(company);
  if (!jobs.length) return null;
  return (
    <section className="st-card quiet" aria-labelledby="co-jobs-heading">
      <h2 id="co-jobs-heading">Open now at {company.name}</h2>
      <ul className="st-list">
        {jobs.map((j) => (
          <li key={j.id}>
            <RowLink
              to={`/placement/${j.code || j.id}`}
              title={j.title}
              sub={
                [j.location, j.package_lpa ? `₹${j.package_lpa} LPA` : null]
                  .filter(Boolean)
                  .join(" · ") || undefined
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
