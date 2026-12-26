import { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import SEO from "@/components/SEO";
import LegalNote from "@/components/LegalNote";
import { track } from "@/lib/analytics";
import { diagnosticPath, rememberTarget } from "@/lib/targetCompany";
import { trackMetaViewContent } from "@/lib/meta-pixel";
import { usePricing } from "@/lib/passes";
import { SE_PRICE } from "@/lib/sePremium";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { CQ, GAMES, PREMIUM_PRICE } from "./home/facts";
import Faq from "./home/Faq";
import TryRound from "./home/TryRound";
import { Btn } from "./home/ui";
import "@/study/study.css";
import "@/study/filters.css";
import "./home/home.css";
import "./home/landing.css";
import "./start.css";

/**
 * Focused landing pages for ad traffic: /start/accenture, /start/cognizant, /start/infosys.
 * One promise, one playable round, one price, one next step. No site navigation, so a click from an
 * ad has nowhere to wander. Every number is counted from the product data, never typed in.
 */

const accenture = GAMES.filter((g) => g.company === "Accenture");
const cognizant = GAMES.filter((g) => g.company === "Cognizant");

interface Page {
  name: string;
  seoTitle: string;
  seoDescription: string;
  lead: string;
  h1: [string, string];
  stats: Array<[string, string]>;
  points: Array<[string, string]>;
  free: string;
  paid: string;
  deepLink?: { to: string; label: string };
}

const PAGES: Record<string, Page> = {
  accenture: {
    name: "Accenture",
    seoTitle: "Accenture-style cognitive games and communication round practice | you’re selected",
    seoDescription: `Practice ${accenture.length} Accenture-style cognitive games and a communication round on a timer. Play a round free, no card needed.`,
    h1: ["Practice the", "Accenture-style rounds."],
    lead: "The games look new and the clock is short, so the first minutes are easy to lose. Play the same kind of round here first, on a timer, before the real one.",
    stats: [
      [String(accenture.length), "cognitive games"],
      ["₹0", "to play a first round"],
    ],
    points: [
      [
        "Games on the clock",
        `${accenture.map((g) => g.name).join(", ")}. Each one runs against a timer so the pace stops being a surprise.`,
      ],
      [
        "Speak your answers",
        "Practice the communication round out loud, on a timer, so speaking under the clock feels familiar.",
      ],
      [
        "Talk to someone who sat it",
        "Book a 20-minute call with a recently placed senior. Our team confirms the slot by hand.",
      ],
    ],
    free: "The first levels and a free account.",
    paid: "All levels and the full communication sets.",
  },
  cognizant: {
    name: "Cognizant",
    seoTitle: "Cognizant-style cognitive game practice | you’re selected",
    seoDescription: `Practice ${cognizant.length} Cognizant-style cognitive games and a communication set. Try a round free, no card needed.`,
    h1: ["Practice the", "Cognizant-style games."],
    lead: "Nine different mini-games, each with its own rule, and no time to learn them during the test. Learn how each one works before the day.",
    stats: [
      [String(cognizant.length), "cognitive games"],
      ["₹0", "to play a first round"],
    ],
    points: [
      ["Every game, one place", `${cognizant.map((g) => g.name).join(", ")}.`],
      [
        "Switch fast",
        "Several games change the task mid-round. Practice the switch, not just the rule.",
      ],
      [
        "Talk to someone who sat it",
        "Book a 20-minute call with a recently placed senior. Our team confirms the slot by hand.",
      ],
    ],
    free: "The games with a free account.",
    paid: "The full communication set and everything else on the site.",
  },
  infosys: {
    name: "Infosys",
    seoTitle: "Infosys SP, DSE and SE preparation: coding questions and mock | you’re selected",
    seoDescription: `${TOTAL_PROBLEMS} Infosys SP and DSE coding questions in ${CQ.topics} topics, plus the SE Playbook and a 54-question mock. ${FREE_COUNT} questions free with no sign-up.`,
    h1: ["Practice for", "Infosys SP, DSE and SE."],
    lead: "Candidate-reported questions sorted by topic, with a checklist so you can see what is left. Start with the free ones, no sign-up.",
    stats: [
      [String(TOTAL_PROBLEMS), "coding questions"],
      [String(CQ.topics), "topics"],
      [String(FREE_COUNT), "free, no sign-up"],
    ],
    points: [
      [
        "SP and DSE coding questions",
        `${TOTAL_PROBLEMS} questions in ${CQ.topics} topics, linked to public problem pages, with a progress checklist.`,
      ],
      [
        "SE Playbook",
        `A PDF with formula cards and solved questions, plus a 54-question timed mock, for ₹${SE_PRICE} once.`,
      ],
      [
        "Talk to someone who sat it",
        "Book a 20-minute call with a recently placed senior. Our team confirms the slot by hand.",
      ],
    ],
    free: `${FREE_COUNT} coding questions with no sign-up.`,
    paid: `All ${TOTAL_PROBLEMS} questions and the SE Playbook, which is ₹${SE_PRICE} on its own.`,
    deepLink: { to: "/infosys-sp-dse", label: `See the ${TOTAL_PROBLEMS} questions` },
  },
};

export default function StartPage() {
  const { company = "" } = useParams();
  const { isSignedIn } = useAuth();
  const page = PAGES[company.toLowerCase()];
  const key = company.toLowerCase();
  const pricing = usePricing();
  const drive = pricing.live ? pricing.drive : undefined;

  useEffect(() => {
    if (!page) return;
    rememberTarget(key);
    track("landing_view", { company: key });
    trackMetaViewContent({ contentName: `landing-${key}`, contentCategory: "landing" });
  }, [page, key]);

  if (!page) return <Navigate to="/" replace />;

  // New accounts land on this company's free check, not on a general dashboard.
  const prep = diagnosticPath(key);
  const primaryTo = isSignedIn ? prep : `/login?return_to=${encodeURIComponent(prep)}`;

  // Say how long the access lasts wherever the price is shown.
  const price = drive?.price ?? PREMIUM_PRICE;
  const stats: Array<[string, string]> =
    page.stats.length < 3
      ? [...page.stats, [`₹${price}`, `Drive Pass, ${drive?.days ?? 60} days`]]
      : page.stats;

  return (
    <div className="hx start">
      <SEO
        title={page.seoTitle}
        description={page.seoDescription}
        canonical={`https://www.youreselected.in/start/${key}`}
      />

      <header className="start-top wrap">
        <Link to="/" className="start-brand">
          <img src="/logo.svg" alt="you’re selected" />
        </Link>
        <Link to={primaryTo} className="start-signin">
          {isSignedIn ? `Check my ${page.name} readiness` : "Sign in"}
        </Link>
      </header>

      <main>
        <section className="wrap start-hero" aria-labelledby="start-h1">
          <span className="tag">Placement practice for engineering students</span>
          <h1 id="start-h1" className="h1">
            {page.h1[0]} <em>{page.h1[1]}</em>
          </h1>
          <p className="lead">{page.lead}</p>
          <div className="cta">
            <Btn to="#try" down>
              Play a free round
            </Btn>
            <Btn to={primaryTo} kind="s">
              Make a free account
            </Btn>
          </div>
          <ul className="start-stats" aria-label="What is inside">
            {stats.map(([n, label]) => (
              <li key={label}>
                <b>{n}</b>
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Shared with the landing page, so they need its scope to be styled. */}
        <div className="st ld-page">
          <TryRound startTo={primaryTo} price={price} />
        </div>

        <section className="wrap start-points" aria-labelledby="start-what">
          <h2 id="start-what" className="h2">
            What you <em>get</em>
          </h2>
          <ul>
            {page.points.map(([t, b]) => (
              <li key={t}>
                <h3 className="h3">{t}</h3>
                <p className="small">{b}</p>
              </li>
            ))}
          </ul>
          {page.deepLink && (
            <Btn to={page.deepLink.to} kind="s">
              {page.deepLink.label}
            </Btn>
          )}
        </section>

        <section className="wrap start-price" aria-labelledby="start-price-h">
          <h2 id="start-price-h" className="h2">
            Free to <em>start</em>
          </h2>
          <div className="start-plans">
            <div>
              <p className="mono">Free</p>
              <p className="h3">₹0</p>
              <p className="small">{page.free}</p>
            </div>
            <div>
              <p className="mono f">Drive Pass</p>
              <p className="h3">
                ₹{price}
                {` for ${drive?.days ?? 60} days`}
              </p>
              <p className="small">{page.paid} One payment. It does not renew on its own.</p>
            </div>
          </div>
        </section>

        <div className="st ld-page">
          <Faq />
        </div>

        <section className="wrap start-end" aria-labelledby="start-end-h">
          <h2 id="start-end-h" className="h2">
            Ready for the <em>real one?</em>
          </h2>
          <div className="cta">
            <Btn to="#try" down>
              Play a free round
            </Btn>
            <Btn to={primaryTo} kind="s">
              Make a free account
            </Btn>
          </div>
          <LegalNote className="start-legal" />
        </section>
      </main>

      <div className="start-bar" role="region" aria-label="Quick start">
        <Btn to="#try" down wide>
          Play a free round
        </Btn>
      </div>
    </div>
  );
}
