import { Link } from "react-router-dom";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { COMPANIES } from "@/lib/companies";
import { COMMUNICATION_ROUND } from "@/lib/targetCompany";
import { CoachNote } from "../CoachNote";
import { companyJobs, dayPlan, isOpen } from "../drive";
import { AskGuru, GuruBanner } from "../guru/Guru";
import { Face } from "../guru/Face";
import { Icon3d, stepArt, type IconName } from "../Icon3d";
import { useJobs } from "../jobs/useJobs";
import { targetCompany, useStudy } from "../store";
import { Page } from "../ui";
import "../company.css";

/** What AI does here, in plain words, with the free part first. */
const STUDIO: Array<{
  to: string;
  art: IconName;
  name: string;
  what: string;
  free: string | null;
  pass: string;
}> = [
  {
    to: "/ai-interview",
    art: "mic",
    name: "Mock interview",
    what: "Speak to an AI interviewer. It asks from your resume and shows better answers.",
    free: "1 question free",
    pass: "Full interviews",
  },
  {
    to: "/game/communication-patterns",
    art: "speaking",
    name: "Speaking round",
    what: "Read, listen, repeat and write. AI scores fluency and grammar.",
    free: "Sample free",
    pass: "Full rounds",
  },
  {
    to: "/forge",
    art: "resume",
    name: "Resume builder",
    what: "Upload yours. AI fills the form and improves each line.",
    free: null,
    pass: "Builder and PDF",
  },
  {
    to: "/hiring",
    art: "jobs",
    name: "Job match",
    what: "Every open role compared with your skills, and what is missing.",
    free: "3 newest free",
    pass: "Every role",
  },
];

const HELPS: Array<{ to: string; art: IconName; name: string; what: string }> = [
  { to: "/plan", art: "plan", name: "Full plan", what: "Day by day" },
  { to: "/progress", art: "progress", name: "Progress", what: "Scores, streak" },
  { to: "/coaches/buddy", art: "result", name: "After a drive", what: "What to fix" },
  { to: "/coaches/captain", art: "compass", name: "Which drive next?", what: "Where you fit" },
  { to: "/check", art: "check", name: "Readiness", what: "10 questions" },
  { to: "/connect", art: "senior", name: "Ask a senior", what: "1:1 call" },
];

/** Guruji's own page: ask him, see today's plan with its reasons, and everything AI does on the site. */
export function GurujiPage() {
  const s = useStudy();
  const { jobs } = useJobs();
  const company = targetCompany(s);
  if (!company) return null;
  const job = companyJobs(jobs, company.id).find((j) => isOpen(j)) ?? null;
  const day = dayPlan(company, s, job);
  const done = day.steps.filter((x) => x.done).length;
  const speaking = COMMUNICATION_ROUND[company.id];
  return (
    <Page title="Guruji" wide>
      <section className="hm-top gp-top">
        <Face size={116} mood="namaste" play bare />
        <div className="st-tight">
          <h1>Namaste{s.user ? `, ${s.user.name.trim().split(" ")[0]}` : ""}</h1>
          <p className="st-desk-sub">{day.say}</p>
        </div>
        <AskGuru />
      </section>

      {day.steps.length > 0 && (
        <section aria-labelledby="gp-today">
          <div className="st-split">
            <h2 id="gp-today">Today for {company.name}</h2>
            <span className="st-small">
              {done} of {day.steps.length} done
            </span>
          </div>
          <ol className="hm-rounds three">
            {day.steps.map((x, i) => (
              <li key={x.id}>
                <Link
                  to={x.to}
                  className={`hm-round${x.done ? " ready" : x === day.next ? " here" : ""}`}
                >
                  <span className="hm-round-pic" aria-hidden="true">
                    <Icon3d name={stepArt(x)} size={64} />
                    <span className="hm-round-n">{x.done ? <Check /> : i + 1}</span>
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

      <section aria-labelledby="gp-ai" data-guru="studio">
        <div className="st-tight">
          <h2 id="gp-ai">Practise with AI</h2>
          <p className="st-small">Say it, write it, and see what to fix.</p>
        </div>
        <ul className="ai-cards">
          {STUDIO.map((x) => (
            <li key={x.to}>
              <Link to={x.art === "speaking" && speaking ? speaking : x.to} className="ai-card">
                <Icon3d name={x.art} />
                <span>
                  <span className="st-row-t">{x.name}</span>
                  <p>{x.what}</p>
                  <span className="ai-tags">
                    {s.pass ? (
                      <span>Open to you</span>
                    ) : (
                      <>
                        {x.free && <span>{x.free}</span>}
                        <span className="lock">{x.pass} with a pass</span>
                      </>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* The server only writes notes for companies it knows. */}
      {COMPANIES.includes(company) && <CoachNote company={company} />}

      <section aria-labelledby="gp-more">
        <h2 id="gp-more">I can also help with</h2>
        <ul className="ap-grid">
          {HELPS.map((h) => (
            <li key={h.to}>
              <Link to={h.to} className="ap">
                <span className="ap-pic">
                  <Icon3d name={h.art} />
                </span>
                <span className="ap-n">{h.name}</span>
                <span className="ap-f">{h.what}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <details className="gp-how">
        <summary>
          <Sparkles aria-hidden="true" /> How I decide, and when AI is used
        </summary>
        <div>
          <p>
            Your three steps come from fixed rules: your scores, your mistakes, your test date and
            what {company.name} tests. No AI, so they are the same every time you look.
          </p>
          <p>
            AI scores your speaking and interviews, writes your note, and answers questions my rules
            do not cover. Those answers say “Written by AI”, because AI can be wrong.
          </p>
        </div>
      </details>

      <GuruBanner
        title="New here?"
        body="I can walk you through the real pages in two minutes. Stop whenever you like."
      />
    </Page>
  );
}
