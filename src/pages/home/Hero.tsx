import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, PencilLine } from "lucide-react";
import { track } from "@/lib/analytics";
import { COMPANIES, GENERAL, getCompany } from "@/lib/companies";
import { diagnosticPath, rememberTarget } from "@/lib/targetCompany";
import { COMPANY_ICON } from "@/study/companyIcons";
import { Roll } from "./Roll";

export function CompanyArt({ id }: { id: string }) {
  const icon = COMPANY_ICON[id];
  return (
    <span className="ld-art" style={{ background: icon?.bg ?? "var(--raised)" }} aria-hidden="true">
      {icon ? <svg viewBox="0 0 64 64">{icon.art}</svg> : <Building2 />}
    </span>
  );
}

/** Where the one orange button goes: three questions of their company, before any account. */
export const startAt = (signedIn: boolean, id: string) =>
  signedIn ? "/today" : `/prepare/${id || GENERAL.id}`;

export default function Hero({
  isSignedIn,
  id,
  onPick,
  name,
  onName,
}: {
  isSignedIn: boolean;
  id: string;
  onPick: (id: string) => void;
  name: string;
  onName: (name: string) => void;
}) {
  const [turn, setTurn] = useState(0);
  const company = id ? getCompany(id) : undefined;
  const pick = (next: string) => {
    onPick(next);
    setTurn((n) => n + 1);
    if (next === GENERAL.id) return;
    rememberTarget(next);
    track("target_company_selected", { company: next, from: "home" });
  };
  const known = company && company.id !== GENERAL.id ? company : null;

  return (
    <section className="hero">
      <Roll name={name} onName={onName} turn={turn} />
      <p className="hero-note">
        <PencilLine aria-hidden="true" /> Sample list. Type your name on it.
      </p>

      <div className="hero-say">
        <h1>Get your name on the list.</h1>
        <p className="hero-lead">
          Pick your company. See its rounds, practise them on your phone and get a short plan for
          every day until the drive.
        </p>
      </div>

      <fieldset className="hero-cos">
        <legend className="sr">Which company are you preparing for?</legend>
        {[...COMPANIES, GENERAL].map((c) => (
          <label key={c.id} className="cp-card co">
            <input
              type="radio"
              className="sr"
              name="landing-company"
              value={c.id}
              checked={id === c.id}
              onChange={() => pick(c.id)}
            />
            <CompanyArt id={c.id} />
            <span>{c.id === GENERAL.id ? "Any other" : c.name}</span>
          </label>
        ))}
      </fieldset>

      <div className="hero-go">
        <Link
          to={startAt(isSignedIn, id)}
          className="st-btn main ld-go"
          onClick={() => track("landing_start", { company: id || "none" })}
        >
          {isSignedIn
            ? "Open my plan"
            : known
              ? `Try 3 ${known.name} questions`
              : "Try 3 questions"}
          <ArrowRight aria-hidden="true" />
        </Link>
        <Link to={known ? diagnosticPath(known.id) : "/plan"} className="st-action-link">
          Or take the 5-minute readiness check
        </Link>
      </div>
      <p className="hero-free">Free to start. No card, no sign-up for these.</p>
    </section>
  );
}
