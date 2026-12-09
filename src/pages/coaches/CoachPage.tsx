import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import CoachHero from "@/components/coaches/CoachHero";
import { COACHES, COACH_IDS } from "@/lib/coaches";
import type { CoachId } from "@/lib/guruji";
import GurujiSection from "./GurujiSection";
import RecoverySection from "./RecoverySection";
import OpportunitySection from "./OpportunitySection";

/** One coach's own page: who they are, what they do and do not do, and the coach itself. */
const CoachPage = ({ who }: { who: CoachId }) => {
  const c = COACHES[who];
  const others = COACH_IDS.filter((id) => id !== who);
  return (
    <AppShell>
      <SEO
        title={`${c.name}: ${c.title} | AI coaches | you’re selected`}
        description={`${c.name} is the ${c.role.toLowerCase()}. ${c.line}`}
      />
      <div className="ws-page">
        <p className="ws-kicker">
          <Link to="/coaches" className="ws-link">
            <ArrowLeft
              aria-hidden
              style={{ width: 14, height: 14, display: "inline", verticalAlign: "-2px" }}
            />{" "}
            AI coaches
          </Link>
        </p>
        <div className="coach-page-head">
          <CoachHero who={who} />
          <div>
            <p className="ws-kicker">{c.role}</p>
            <h1 className="ws-h1">
              {c.name}: <em>{c.title.toLowerCase()}</em>
            </h1>
            <p className="ws-sub">{c.line}</p>
            <div className="coach-lists">
              <div>
                <h2 className="ws-h2">{c.name} does</h2>
                <ul>
                  {c.does.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="ws-h2">{c.name} does not</h2>
                <ul>
                  {c.doesNot.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 24 }}>
          {who === "guruji" && <GurujiSection />}
          {who === "buddy" && <RecoverySection hideHead />}
          {who === "captain" && <OpportunitySection hideHead />}
        </div>

        <p className="ws-sub" style={{ marginTop: 24 }}>
          Meet the others:{" "}
          {others.map((id, i) => (
            <span key={id}>
              {i ? " and " : ""}
              <Link to={`/coaches/${COACHES[id].slug}`} className="ws-link">
                {COACHES[id].name}
              </Link>
            </span>
          ))}
          . Each note says whether AI or plain rules wrote it.
        </p>
      </div>
    </AppShell>
  );
};

export default CoachPage;
