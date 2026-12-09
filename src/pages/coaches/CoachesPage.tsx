import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import CoachFace from "@/components/coaches/CoachFace";
import { COACHES, COACH_IDS } from "@/lib/coaches";

/** The front door: three coaches, one page each. */
const CoachesPage = () => (
  <AppShell>
    <SEO
      title="AI coaches: a daily plan, a bounce-back and where to aim | you’re selected"
      description="Three small coaches built on your own numbers: what to practise today, the pattern in the drives you logged, and which companies fit your ratings."
    />
    <div className="ws-page">
      <p className="ws-kicker">AI coaches</p>
      <h1 className="ws-h1">
        Three coaches, <em>one goal</em>
      </h1>
      <p className="ws-sub">
        They work from numbers and choices you give them. They do not know what a company will ask
        and they cannot promise a result. Each note says whether AI or plain rules wrote it.
      </p>
      <div className="coach-cards">
        {COACH_IDS.map((id) => {
          const c = COACHES[id];
          return (
            <Link
              key={id}
              to={`/coaches/${c.slug}`}
              className="coach-card"
              aria-label={`${c.name}: ${c.title}`}
            >
              <CoachFace who={id} size={120} />
              <p className="ws-kicker">{c.role}</p>
              <h2 className="ws-h2">{c.name}</h2>
              <p className="ws-sub">{c.line}</p>
              <span className="ws-link">
                Meet {c.name}{" "}
                <ArrowRight
                  aria-hidden
                  style={{ width: 14, height: 14, display: "inline", verticalAlign: "-2px" }}
                />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  </AppShell>
);

export default CoachesPage;
