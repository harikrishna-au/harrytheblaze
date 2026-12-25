import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardList,
  Compass,
  Mic,
  TrendingUp,
} from "lucide-react";
import { CoachNote } from "../CoachNote";
import { companyJobs, dayPlan, isOpen } from "../drive";
import { AskGuru, GuruBanner } from "../guru/Guru";
import { Face } from "../guru/Face";
import { COMPANIES } from "@/lib/companies";
import { useJobs } from "../jobs/useJobs";
import { targetCompany, useStudy } from "../store";
import { Page, RowLink } from "../ui";
import "../company.css";

const HELPS = [
  {
    to: "/plan",
    icon: CalendarDays,
    title: "Your full plan",
    sub: "Every day until your test",
  },
  {
    to: "/ai-interview",
    icon: Mic,
    title: "Mock interview",
    sub: "Speak your answers and see what to fix",
  },
  {
    to: "/coaches/buddy",
    icon: ClipboardList,
    title: "After a drive",
    sub: "Log how it went and what to fix first",
  },
  {
    to: "/coaches/captain",
    icon: Compass,
    title: "Which drive next?",
    sub: "Where your skills fit best right now",
  },
  {
    to: "/progress",
    icon: TrendingUp,
    title: "Your progress",
    sub: "Scores, streak and milestones",
  },
];

/** Guruji's own page: what he has planned today and why, and everything else he helps with. */
export function GurujiPage() {
  const s = useStudy();
  const { jobs } = useJobs();
  const company = targetCompany(s);
  if (!company) return null;
  const job = companyJobs(jobs, company.id).find((j) => isOpen(j)) ?? null;
  const day = dayPlan(company, s, job);
  return (
    <Page title="Guruji">
      <section className="hm-top gp-top">
        <Face size={96} mood="namaste" play />
        <div className="st-tight">
          <h1>Namaste{s.user ? `, ${s.user.name.trim().split(" ")[0]}` : ""}</h1>
          <p className="st-desk-sub">{day.say}</p>
        </div>
        <AskGuru />
      </section>

      {day.steps.length > 0 && (
        <section aria-labelledby="gp-today">
          <h2 id="gp-today">Today for {company.name}</h2>
          <ol className="hm-rounds">
            {day.steps.map((x, i) => (
              <li key={x.id}>
                <Link
                  to={x.to}
                  className={`hm-round${x.done ? " ready" : x === day.next ? " here" : ""}`}
                >
                  <span className="hm-round-n" aria-hidden="true">
                    {x.done ? <Check /> : i + 1}
                  </span>
                  <span className="st-row-main">
                    <span className="st-row-t">{x.title}</span>
                    <span className="st-small">{x.why}</span>
                  </span>
                  <span className="hm-round-s">
                    {x.done ? "Done" : <ArrowRight aria-hidden="true" size={18} />}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* The server only writes notes for companies it knows. */}
      {COMPANIES.includes(company) && <CoachNote company={company} />}

      <section aria-labelledby="gp-more">
        <h2 id="gp-more">I can also help with</h2>
        <ul className="st-list">
          {HELPS.map((h) => (
            <li key={h.to}>
              <RowLink
                to={h.to}
                lead={
                  <span className="st-tile st-tile-pine st-tile-md" aria-hidden="true">
                    <h.icon />
                  </span>
                }
                title={h.title}
                sub={h.sub}
              />
            </li>
          ))}
        </ul>
      </section>

      <GuruBanner
        title="New here?"
        body="I can walk you through the real pages in two minutes. Stop whenever you like."
      />
    </Page>
  );
}
