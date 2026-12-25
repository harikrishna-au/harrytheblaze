import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import type { Company, Round } from "@/lib/companies";
import { diagnosticPath } from "@/lib/targetCompany";
import { taskFor } from "./store";
import "./rounds.css";

/** Where each reported round can be practised right now. Signed out, only pages that open without an account. */
function practiceFor(
  round: Round,
  company: Company,
  signedIn: boolean,
): { to: string; note: string } {
  if (/resume|shortlist/i.test(round.name))
    return { to: "/forge", note: signedIn ? "Build your resume" : "Resume builder, free account" };
  const skill = round.skills[0];
  if (skill === "coding")
    return { to: `/coding-questions?company=${company.id}`, note: "Free questions" };
  if (signedIn) return { to: taskFor(skill, "").to, note: "Practise free" };
  if (skill === "english") return { to: "/try/communication", note: "Free sample" };
  if (skill === "interview") return { to: "/try/interview", note: "Free question" };
  return { to: diagnosticPath(company.id), note: "Free 5-minute check" };
}

/** A company’s reported rounds, each one a link to practice that opens for this visitor. */
export function RoundLinks({
  company,
  signedIn,
  onOpen,
}: {
  company: Company;
  signedIn: boolean;
  /** The number of the round they opened, from 1. */
  onOpen?: (n: number) => void;
}) {
  return (
    <ol className="rl">
      {company.rounds.map((r, i) => {
        const p = practiceFor(r, company, signedIn);
        return (
          <li key={r.name}>
            <Link to={p.to} onClick={() => onOpen?.(i + 1)}>
              <span className="rl-n" aria-hidden="true">
                {i + 1}
              </span>
              <span className="st-row-main">
                <span className="st-row-t">{r.name}</span>
                <span className="st-small">{p.note}</span>
              </span>
              <ChevronRight aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
