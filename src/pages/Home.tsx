import { useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import SEO from "@/components/SEO";
import { readTarget } from "@/lib/targetCompany";
import { usePasses } from "@/study/pricing";
import "@/study/study.css";
import "@/study/filters.css";
import Faq from "./home/Faq";
import Nav from "./home/Nav";
import Start from "./home/Start";
import TryRound from "./home/TryRound";
import { Closer, Connect, Footer, Kit, Plan, Prices, useSeniors } from "./home/Sections";
import "./home/landing.css";

/** The landing page: one start, their company, a round to play, then what it is and what it costs. */
export default function Home() {
  const { isSignedIn } = useAuth();
  const primaryTo = isSignedIn ? "/today" : "/login";
  const { drive } = usePasses();
  const people = useSeniors();
  // Known from an ad link, a shared page or an earlier visit.
  const [company, setCompany] = useState(() => readTarget()?.id ?? "");

  return (
    <div className="st hm-page">
      <SEO
        title="you’re selected | IT Placement Preparation for TCS, Infosys, Wipro, Accenture and more"
        description="Prepare for any IT placement: cognitive games, communication rounds, coding questions, AI mock interviews and a daily plan for your drive. Then book a 1:1 with someone just placed."
      />

      <Nav isSignedIn={!!isSignedIn} primaryTo={primaryTo} />
      <main>
        <Start isSignedIn={!!isSignedIn} id={company} onPick={setCompany} />
        <TryRound startTo={primaryTo} price={drive.price} />
        <Plan companyId={company} />
        <Kit />
        <Connect people={people} />
        <Prices people={people} />
        <Faq />
        <Closer />
      </main>
      <Footer />
    </div>
  );
}
