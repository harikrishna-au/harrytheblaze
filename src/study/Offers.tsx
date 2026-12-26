import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Check, Ticket, type LucideIcon } from "lucide-react";
import { useSeAccess } from "@/hooks/useSeAccess";
import { track } from "@/lib/analytics";
import { GENERAL, type Company, type SkillId } from "@/lib/companies";
import { rest, resting } from "@/lib/feedback";
import { SE_PRICE } from "@/lib/sePremium";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { SE_GUIDE } from "@/pages/infosys-se/data";
import { fullItemsFor, mainFullItem } from "./data";
import { passName, usePasses } from "./pricing";
import { useStudy } from "./store";
import { ScoreBar } from "./ui";

export const PLAYBOOK = "/playbook";

interface Offer {
  tone: "playbook" | "drive";
  icon: LucideIcon;
  name: string;
  who: string;
  price: number;
  term: string;
  points: string[];
  to: string;
  action: string;
}

function OfferCard({ offer }: { offer: Offer }) {
  return (
    <article className={`st-offer st-offer-${offer.tone}`}>
      <div className="st-offer-top">
        <offer.icon aria-hidden="true" />
        <div>
          <h3>{offer.name}</h3>
          <p className="st-small">{offer.who}</p>
        </div>
      </div>
      <p className="st-offer-price">
        <span className="st-num">₹{offer.price}</span>{" "}
        <span className="st-small">{offer.term}</span>
      </p>
      <ul className="st-offer-points">
        {offer.points.map((point) => (
          <li key={point}>
            <Check aria-hidden="true" /> {point}
          </li>
        ))}
      </ul>
      <Link
        to={offer.to}
        className="st-btn wide"
        onClick={() => track("offer_click", { offer: offer.tone })}
      >
        {offer.action}
      </Link>
    </article>
  );
}

/** What a student can buy for this company. Infosys has a small pack of its own beside the pass. */
function useOffers(companyId: string | null): Offer[] {
  const { drive } = usePasses();
  const infosys = companyId === "infosys";
  const featured = mainFullItem(companyId);
  return [
    ...(infosys
      ? [
          {
            tone: "playbook" as const,
            icon: BookOpen,
            name: "Infosys SE Playbook",
            who: "Only facing the System Engineer test",
            price: SE_PRICE,
            term: "once, yours to keep",
            points: [
              `${SE_GUIDE.pages}-page PDF, emailed to you`,
              "Full 54-question timed mock",
              "24 interview answers",
            ],
            to: PLAYBOOK,
            action: `Get the Playbook, ₹${SE_PRICE}`,
          },
        ]
      : []),
    {
      tone: "drive",
      icon: Ticket,
      name: drive.name,
      who: infosys ? "Also want coding, interviews and other companies" : drive.note,
      price: drive.price,
      term: `for ${drive.days} days`,
      points: infosys
        ? ["Everything in the Playbook", "All coding questions", "AI mock interviews"]
        : [
            ...new Set([
              featured.name,
              "AI mock interviews",
              "All practice sets, coding questions and game levels",
            ]),
          ],
      to: "/pass?plan=drive",
      action: `Get the ${drive.name}, ₹${drive.price}`,
    },
  ];
}

/**
 * The pass that fits this student, inside Home's top card. Free students only. `main` makes its button
 * the orange one, for when the day has no next step of its own.
 */
export function PassStrip({ company, main }: { company: Company; main: boolean }) {
  const { ready, pass, infy } = useStudy();
  const { drive, infy: infyPass, sellsInfy, loading: pricing } = usePasses();
  const { access, infyUntil, loading: checking } = useSeAccess();
  const loading = pricing || checking;
  const infosys = company.id === "infosys";
  const forInfosys = infosys && sellsInfy;
  const plan = forInfosys ? infyPass : drive;
  const free = ready && !pass && !infy && !infyUntil && !(infosys && access);
  const showing = free && !loading;
  useEffect(() => {
    if (showing) track("offer_view", { place: "home_top" });
  }, [showing]);
  if (!free) return null;
  return (
    // Its space is kept while we check what they own, so the page does not jump.
    <aside className={`hm-pass${loading ? " wait" : ""}`} aria-label="Get a pass">
      <Ticket aria-hidden="true" />
      <div>
        <p className="st-row-t">
          Unlock full {company.id === GENERAL.id ? "practice" : `${company.name} practice`}
        </p>
        <p className="st-small">
          {TOTAL_PROBLEMS - FREE_COUNT} more coding questions and{" "}
          {forInfosys ? "the full SE mock" : "AI mock interviews"}, for {plan.days} days
        </p>
      </div>
      <Link
        to={`/pass?plan=${forInfosys ? "infy" : "drive"}`}
        className={`st-btn${main ? " main" : ""}`}
        onClick={() => track("offer_click", { offer: "home_top" })}
      >
        Get {plan.name}, ₹{plan.price}
      </Link>
    </aside>
  );
}

/** One quiet line under a finished practice: what the full version adds to what they just did. */
export function OfferLine({ skill }: { skill: SkillId }) {
  const { pass, company } = useStudy();
  const { drive } = usePasses();
  const item = fullItemsFor(skill, company)[0];
  if (pass || !item) return null;
  return (
    <section className="st-offer st-offer-drive st-offer-line" aria-label="Full practice">
      <div>
        <p className="st-row-t">Ready for the full version?</p>
        <p className="st-small">
          {item.name}: {item.what.charAt(0).toLowerCase() + item.what.slice(1)} {item.result}
        </p>
      </div>
      <Link
        to={`/full/${item.id}`}
        className="st-btn"
        onClick={() => track("offer_click", { offer: "after_practice" })}
      >
        See inside, from ₹{drive.price}
      </Link>
    </section>
  );
}

/** Offer cards for a free student. A member sees what they have and how long it lasts. */
export function Offers({
  companyId,
  title,
  place,
}: {
  companyId: string | null;
  title: string;
  /** On Home the student can put the offer away for three days. A one-line link stays. */
  place: "home" | "company";
}) {
  const { pass, infy } = useStudy();
  const [away, setAway] = useState(() => place === "home" && resting("offer_home"));
  const { season } = usePasses();
  const offers = useOffers(companyId);
  const playbook = useSeAccess();
  const infosys = companyId === "infosys";
  const owned = infosys && playbook.access;
  const showing = !pass && !owned && !away && !(infosys && playbook.loading);
  useEffect(() => {
    if (showing) track("offer_view", { place });
  }, [showing, place]);
  // Wait for the answer, so a buyer never sees a price for something they own.
  if (infosys && playbook.loading) return null;

  if (pass || owned)
    return (
      <section className="st-card quiet st-stack" aria-labelledby="offers-h">
        <h2 id="offers-h">What you have</h2>
        {pass && (
          <div className="st-tight">
            <p>
              <strong>{passName(pass)}</strong>
              {pass.daysLeft !== null &&
                `, ${pass.daysLeft} ${pass.daysLeft === 1 ? "day" : "days"} left`}
            </p>
            {pass.daysLeft !== null && (pass.id === "drive" || pass.id === "season") && (
              <ScoreBar
                value={pass.daysLeft}
                max={pass.id === "drive" ? 60 : 180}
                label="Days left on your pass"
              />
            )}
            {pass.id === "drive" && pass.daysLeft !== null && pass.daysLeft <= 7 && (
              <Link to="/pass?plan=season" className="st-btn wide">
                Keep it for the season, ₹{season.price}
              </Link>
            )}
          </div>
        )}
        {!pass && infy && (
          <div className="st-tight">
            <p>
              <strong>Infy Pass</strong>, {infy.daysLeft} {infy.daysLeft === 1 ? "day" : "days"}{" "}
              left
            </p>
            <ScoreBar value={infy.daysLeft} max={60} label="Days left on your pass" />
          </div>
        )}
        {owned && (
          <div className="st-tight">
            <p>
              <strong>Infosys SE Playbook</strong>
            </p>
            <Link to={PLAYBOOK} className="st-btn wide">
              Open your Playbook
            </Link>
          </div>
        )}
        {!pass && (
          <p className="st-small">
            Want {infy ? "" : "coding, "}AI interviews and other companies too?{" "}
            <Link to="/pass" className="st-link">
              See the passes
            </Link>
          </p>
        )}
      </section>
    );

  if (away)
    return (
      <p className="st-small">
        <Link to={infosys ? PLAYBOOK : "/pass"} className="st-link">
          Full practice from ₹{offers[0].price}
        </Link>
      </p>
    );

  return (
    <section aria-labelledby="offers-h">
      <div className="st-split">
        <h2 id="offers-h">{title}</h2>
        {place === "home" && (
          <button
            type="button"
            className="st-link st-small"
            onClick={() => {
              rest("offer_home", 3);
              track("offer_snooze", { place });
              setAway(true);
            }}
          >
            Not now
          </button>
        )}
      </div>
      <div className="st-offers">
        {offers.map((offer) => (
          <OfferCard key={offer.tone} offer={offer} />
        ))}
      </div>
    </section>
  );
}
