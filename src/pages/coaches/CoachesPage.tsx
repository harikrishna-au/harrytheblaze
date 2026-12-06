import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import Creature from "@/components/coaches/Creature";
import RecoverySection from "./RecoverySection";
import OpportunitySection from "./OpportunitySection";
import { CREATURES } from "@/lib/coaches";
import { COMPANIES, daysBetween, todayISO } from "@/lib/companies";

/** The plan lives on this device. Read just enough of it to say where the student stands. */
const readPlan = (): { name: string; daysLeft: number } | null => {
  try {
    const p = JSON.parse(localStorage.getItem("htb_plan_v1") ?? "null") as { company?: string; drive?: string } | null;
    const c = COMPANIES.find((x) => x.id === p?.company);
    if (!c || !p?.drive || !/^\d{4}-\d{2}-\d{2}$/.test(p.drive)) return null;
    const daysLeft = daysBetween(todayISO(), p.drive);
    return daysLeft > 0 ? { name: c.name, daysLeft } : null;
  } catch {
    return null;
  }
};

const CoachesPage = () => {
  const plan = readPlan();
  return (
    <AppShell>
      <SEO
        title="AI coaches: a daily plan, a bounce-back and where to aim | you’re selected"
        description="Three small coaches built on your own numbers: what to practise today, the pattern in the drives you logged, and which companies fit your ratings."
      />
      <div className="ws-page">
        <p className="ws-kicker">AI coaches</p>
        <h1 className="ws-h1">Three coaches, <em>one goal</em></h1>
        <p className="ws-sub">
          Pip plans today, Mend learns from your drives, Scout shows where to aim. They work from numbers and choices you give them.
          They do not know what a company will ask and they cannot promise a result. Each note says whether AI or plain rules wrote it.
        </p>

        <section className="ws-coach" aria-labelledby="pip-title" style={{ marginTop: 24 }}>
          <div className="ws-coach-head">
            <Creature kind="pip" size={104} />
            <div>
              <p className="ws-kicker">{CREATURES.pip.role}</p>
              <h2 id="pip-title" className="ws-h2">Pip: what to do today</h2>
              <p className="ws-sub">{CREATURES.pip.line}</p>
            </div>
          </div>
          <div className="ws-coach-body">
            <p>
              {plan
                ? `Your plan for ${plan.name} has ${plan.daysLeft} day${plan.daysLeft === 1 ? "" : "s"} to go. Pip's note sits above your daily list.`
                : "Pip works from your plan: your company, your drive date and how ready you feel. Make a plan first."}
            </p>
            <div className="ws-acts" style={{ marginTop: 0 }}>
              <Link to="/plan" className="ws-btn primary">{plan ? "Open today's note" : "Make my plan"} <ArrowRight aria-hidden /></Link>
            </div>
          </div>
        </section>

        <RecoverySection />
        <OpportunitySection />
      </div>
    </AppShell>
  );
};

export default CoachesPage;
