import { useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import SEO from "@/components/SEO";
import { readTarget } from "@/lib/targetCompany";
import { usePasses } from "@/study/pricing";
import { useStudy } from "@/study/store";
import "@/study/study.css";
import "@/study/filters.css";
import Faq from "./home/Faq";
import Hero from "./home/Hero";
import Nav from "./home/Nav";
import Story from "./home/Story";
import TryRound from "./home/TryRound";
import { Closer, Connect, Footer, Kit, Prices, useSeniors } from "./home/Sections";
import "./home/landing.css";

/** The landing page: the shortlist with their name on it, then how one company gets them there. */
export default function Home() {
  const { isSignedIn } = useAuth();
  const primaryTo = isSignedIn ? "/today" : "/login";
  const { drive } = usePasses();
  const { ready, pass } = useStudy();
  const sellPass = ready && !pass;
  const people = useSeniors();
  // Known from an ad link, a shared page or an earlier visit.
  const [company, setCompany] = useState(() => readTarget()?.id ?? "");
  // Only on this page: it is never saved or sent.
  const [name, setName] = useState("");

  return (
    <div className="st ld-page">
      <SEO
        title="you’re selected | IT Placement Preparation for TCS, Infosys, Wipro, Accenture and more"
        description="Prepare for any IT placement: cognitive games, communication rounds, coding questions, AI mock interviews and a daily plan for your drive. Then book a 1:1 with someone just placed."
      />
      <Nav
        isSignedIn={!!isSignedIn}
        primaryTo={primaryTo}
        passPrice={sellPass ? drive.price : null}
      />
      <main>
        <Hero
          isSignedIn={!!isSignedIn}
          id={company}
          onPick={setCompany}
          name={name}
          onName={setName}
          pass={sellPass ? drive : null}
        />
        <Story id={company} name={name} />
        <TryRound startTo={primaryTo} price={drive.price} />
        <Kit />
        <Connect people={people} />
        <Prices people={people} />
        <Faq />
        <Closer name={name} id={company} isSignedIn={!!isSignedIn} />
      </main>
      <Footer />
    </div>
  );
}
