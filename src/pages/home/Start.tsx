import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { track } from "@/lib/analytics";
import { getCompany } from "@/lib/companies";
import { diagnosticPath, rememberTarget } from "@/lib/targetCompany";
import { CompanyPicker } from "@/study/CompanyPicker";
import { RoundLinks } from "@/study/RoundLinks";
import { Face, type GuruMood } from "@/study/guru/Face";
import { CompanyTile } from "@/study/ui";
import "@/study/guru/guru.css";

const FACTS = [
  "No card for the free questions",
  "One payment, no renewal",
  "Works on a phone or laptop",
];

/** The first screen: what this is, one button, and their own company with its rounds one tap away. */
export default function Start({
  isSignedIn,
  id,
  onPick,
}: {
  isSignedIn: boolean;
  /** The chosen company, or an empty string. The plan further down uses it too. */
  id: string;
  onPick: (id: string) => void;
}) {
  const [act, setAct] = useState<{ mood: GuruMood; n: number }>({ mood: "namaste", n: 0 });
  const [tapped, setTapped] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const company = getCompany(id);

  const pick = (next: string) => {
    onPick(next);
    setTapped(true);
    setAct((a) => ({ mood: "happy", n: a.n + 1 }));
    rememberTarget(next);
    track("target_company_selected", { company: next, from: "home" });
  };
  // Their rounds open under the cards. If that is off the screen, bring it just into view.
  useEffect(() => {
    const el = panel.current;
    if (!tapped || !el) return;
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight * 0.72) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({
      top: box.top - window.innerHeight * 0.45,
      behavior: calm ? "auto" : "smooth",
    });
  }, [tapped, id]);

  return (
    <div className="hm">
      <section className="hm-hero">
        <div className="hm-say">
          <h1>
            Practice the <em>placement rounds.</em>
          </h1>
          <p className="hm-lead">
            Your drive is coming. Take a free 5-minute check, see your weak areas and get a plan for
            your company.
          </p>
          <Link to={company ? diagnosticPath(company.id) : "/plan"} className="st-btn main hm-go">
            Check my readiness, free <ArrowRight aria-hidden="true" />
          </Link>
          <ul className="hm-facts">
            {FACTS.map((f) => (
              <li key={f}>
                <Check aria-hidden="true" /> {f}
              </li>
            ))}
          </ul>
        </div>
        <div className="hm-guru">
          <p>
            {company
              ? `${company.name}? ${company.rounds.length} rounds to get ready for. Start with the first.`
              : "Pick your company. I will show you its rounds."}
          </p>
          <Face
            bare
            size={210}
            mood={act.mood}
            nonce={act.n}
            play
            onEnd={() => act.mood !== "idle" && setAct((a) => ({ mood: "idle", n: a.n + 1 }))}
          />
        </div>
      </section>

      <CompanyPicker
        compact
        legend="Which company are you preparing for?"
        value={id}
        onPick={pick}
      />

      {company && (
        <section
          key={company.id}
          ref={panel}
          className="hm-rounds"
          aria-labelledby="hm-rounds-h"
          aria-live="polite"
        >
          <div className="hm-who">
            <span className="ci-play">
              <CompanyTile name={company.name} id={company.id} size="xl" />
            </span>
            <div className="st-tight">
              <h2 id="hm-rounds-h">The {company.name} rounds</h2>
              <p className="st-small hm-line">{company.line}</p>
            </div>
          </div>
          <div className="hm-list">
            <p className="st-small">Rounds students commonly report. Tap one to practise it.</p>
            <RoundLinks
              company={company}
              signedIn={isSignedIn}
              onOpen={(n) =>
                track("job_prep_click", { company: company.id, from: `home_round_${n}` })
              }
            />
            <p className="st-micro">Independent practice, not affiliated with {company.name}.</p>
          </div>
          <div className="hm-more">
            <Link to={diagnosticPath(company.id)} className="st-btn">
              See how ready I am
            </Link>
            <Link to={`/companies/${company.id}`} className="st-action-link">
              All about {company.name}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
