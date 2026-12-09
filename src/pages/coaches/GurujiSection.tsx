import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { COMPANIES, daysBetween, todayISO } from "@/lib/companies";

/** The plan lives on this device. Read just enough of it to say where the student stands. */
const readPlan = (): { name: string; daysLeft: number } | null => {
  try {
    const p = JSON.parse(localStorage.getItem("htb_plan_v1") ?? "null") as {
      company?: string;
      drive?: string;
    } | null;
    const c = COMPANIES.find((x) => x.id === p?.company);
    if (!c || !p?.drive || !/^\d{4}-\d{2}-\d{2}$/.test(p.drive)) return null;
    const daysLeft = daysBetween(todayISO(), p.drive);
    return daysLeft > 0 ? { name: c.name, daysLeft } : null;
  } catch {
    return null;
  }
};

/** Guruji's work lives on the study plan page. This points there and says where the student stands. */
const GurujiSection = () => {
  const plan = readPlan();
  return (
    <section className="ws-coach" aria-labelledby="guruji-title">
      <div className="ws-coach-body">
        <h2 id="guruji-title" className="ws-h2">
          Today's note
        </h2>
        <p>
          {plan
            ? `Your plan for ${plan.name} has ${plan.daysLeft} day${plan.daysLeft === 1 ? "" : "s"} to go. Guruji's note sits above your daily list.`
            : "Guruji works from your plan: your company, your drive date and how ready you feel. Make a plan first."}
        </p>
        <div className="ws-acts" style={{ marginTop: 0 }}>
          <Link to="/plan" className="ws-btn primary">
            {plan ? "Open today's note" : "Make my plan"} <ArrowRight aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default GurujiSection;
