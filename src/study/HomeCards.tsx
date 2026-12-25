import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  CloudOff,
  ExternalLink,
  Flame,
  History,
  Ticket,
} from "lucide-react";
import { readLastPractice } from "@/app/lastPractice";
import { useOpenJobs } from "@/components/CompanyJobs";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { streak, todayISO, type Company } from "@/lib/companies";
import { FREE_IDS } from "@/pages/coding-questions/data";
import { companyPool } from "@/pages/coding-questions/companySets";
import { passName } from "./pricing";
import { codingProgress } from "./progress";
import { toggleSolved, useStudy } from "./store";
import { SkillTile } from "./ui";
import "./homecards.css";

/** The one thing worth interrupting Home for, most serious first. Nothing to say, nothing shown. */
export function HomeAlert() {
  const s = useStudy();
  const run = streak(s.days, todayISO());
  const passLeft = s.pass?.daysLeft ?? null;
  if (s.syncFailed)
    return (
      <aside className="hc-alert bad" role="status">
        <CloudOff aria-hidden="true" />
        <p>
          <strong>Not saved to your account yet.</strong> Your progress is safe on this device.
        </p>
        <button type="button" className="st-btn" onClick={() => window.location.reload()}>
          Try again
        </button>
      </aside>
    );
  if (s.pass && passLeft !== null && passLeft <= 7)
    return (
      <aside className="hc-alert" aria-label="Your pass">
        <Ticket aria-hidden="true" />
        <p>
          <strong>
            Your {passName(s.pass)} ends{" "}
            {passLeft <= 0 ? "today" : passLeft === 1 ? "tomorrow" : `in ${passLeft} days`}.
          </strong>{" "}
          Finish the full rounds you have not tried yet.
        </p>
        <Link to="/pass" className="st-btn">
          See your pass
        </Link>
      </aside>
    );
  if (run >= 2 && !s.days.includes(todayISO()) && new Date().getHours() >= 17)
    return (
      <aside className="hc-alert" aria-label="Your streak">
        <Flame aria-hidden="true" />
        <p>
          <strong>Your {run}-day run ends tonight.</strong> One short set keeps it.
        </p>
      </aside>
    );
  return null;
}

/** The last practice they opened, one tap away. */
export function ContinueCard() {
  const [last] = useState(readLastPractice);
  if (!last) return null;
  return (
    <Link
      to={last.to}
      className="st-nudge hc-continue"
      onClick={() => track("recommended_action_clicked", { action: "continue", from: "today" })}
    >
      <span className="st-nudge-n" aria-hidden="true">
        <History />
      </span>
      <span className="st-row-main">
        <span className="st-row-t">Continue where you left off</span>
        <span className="st-small">{last.label}</span>
      </span>
      <ChevronRight aria-hidden="true" />
    </Link>
  );
}

/** The next coding question they have not solved: their company’s first, then the rest of the sheet. */
export function CodingToday({ company }: { company: Company }) {
  const { solved, pass } = useStudy();
  // Kept on screen after "Mark solved", so the tick can be seen and undone.
  const [kept, setKept] = useState<{ id: string } | null>(null);
  const pool = companyPool(company.id).filter(({ p }) => pass || FREE_IDS.has(p.id));
  const next = pool.find(({ p }) => (kept ? p.id === kept.id : !solved.includes(p.id)));
  const rest = codingProgress(solved, !!pass).next;
  const item = next ? { problem: next.p, topic: next.t } : rest;
  if (!item?.problem.link) return null;
  const { problem, topic } = item;
  const done = solved.includes(problem.id);
  return (
    <section className="st-card quiet hc-code" aria-labelledby="code-h">
      <SkillTile skill="coding" size="md" />
      <div className="st-tight">
        <p className="st-small">Coding question for {company.name}</p>
        <h2 id="code-h">{problem.title}</h2>
        <p className="st-small">
          <span className={`st-level ${problem.difficulty.toLowerCase()}`}>
            {problem.difficulty}
          </span>{" "}
          · {topic.title}
        </p>
      </div>
      <div className="st-actions">
        <a className="st-btn" href={problem.link} target="_blank" rel="noopener noreferrer">
          Solve it <ExternalLink aria-hidden="true" />
          <span className="sr">(opens in a new tab)</span>
        </a>
        <button
          type="button"
          className="st-btn"
          aria-pressed={done}
          onClick={() => {
            setKept({ id: problem.id });
            toggleSolved(problem.id);
          }}
        >
          <Check aria-hidden="true" /> {done ? "Solved" : "Mark solved"}
        </button>
        <Link to="/coding-questions" className="st-action-link">
          All questions
        </Link>
      </div>
    </section>
  );
}

/** Open roles at the company they are preparing for. */
export function OpenRoles({ company }: { company: Company }) {
  const jobs = useOpenJobs(company);
  if (!jobs.length) return null;
  return (
    <section className="st-card quiet" aria-labelledby="roles-h">
      <div className="st-split">
        <h2 id="roles-h">Open now at {company.name}</h2>
        <Link to="/hiring" className="st-action-link">
          All jobs
        </Link>
      </div>
      <ul className="hc-list">
        {jobs.map((j) => (
          <li key={j.id}>
            <Link to={`/placement/${j.code || j.id}`}>
              <span className="hc-ico" aria-hidden="true">
                <BriefcaseBusiness />
              </span>
              <span className="st-row-main">
                <span className="st-row-t">{j.title}</span>
                <span className="st-small">
                  {[j.location, Number(j.package_lpa) > 0 && `₹${Number(j.package_lpa)} LPA`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <ChevronRight aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface Senior {
  id: string;
  name: string;
  title: string | null;
  company: string | null;
  photo_url: string | null;
  price_inr: number;
  proof_url: string | null;
}

/** Real seniors they can book a call with. Nobody listed, or a slow connection: no card. */
export function Seniors() {
  const [people, setPeople] = useState<Senior[]>([]);
  useEffect(() => {
    let live = true;
    supabase
      .from("experts")
      .select("id, name, title, company, photo_url, price_inr, proof_url")
      .eq("approved", true)
      .order("created_at", { ascending: false })
      .limit(3)
      .then(({ data }) => {
        if (live && Array.isArray(data)) setPeople(data as Senior[]);
      });
    return () => {
      live = false;
    };
  }, []);
  if (!people.length) return null;
  return (
    <section className="st-card quiet" aria-labelledby="seniors-h">
      <div className="st-tight">
        <h2 id="seniors-h">Talk to someone who got placed</h2>
        <p className="st-small">A 20-minute call. Ask what they were really asked.</p>
      </div>
      <ul className="hc-list">
        {people.map((p) => (
          <li key={p.id}>
            <Link to={`/connect/${p.id}`}>
              {p.photo_url ? (
                <img className="hc-ico" src={p.photo_url} alt="" width={40} height={40} />
              ) : (
                <span className="hc-ico" aria-hidden="true">
                  {p.name.charAt(0)}
                </span>
              )}
              <span className="st-row-main">
                <span className="st-row-t">
                  {p.name}
                  {p.proof_url && (
                    <>
                      {" "}
                      <BadgeCheck className="hc-proof" aria-hidden="true" />
                      <span className="sr">, placement proof on file</span>
                    </>
                  )}
                </span>
                <span className="st-small">
                  {[p.title, p.company].filter(Boolean).join(", ") || "Recently placed"}
                </span>
              </span>
              <span className="hc-price">₹{p.price_inr.toLocaleString("en-IN")}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/connect" className="st-action-link">
        See everyone
      </Link>
    </section>
  );
}
