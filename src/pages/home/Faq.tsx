import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { SE_PRICE } from "@/lib/sePremium";
import { PREMIUM_PRICE } from "./facts";
import { usePricing } from "@/lib/passes";
import { Plus } from "lucide-react";

const qa = (passes: { drive: number; season: number } | null): Array<[string, ReactNode]> => [
  [
    "What can I use for free?",
    <>
      {FREE_COUNT} coding questions open with no sign-up. With a free account you also get the
      Cognizant games, the first two levels of Matrix Flow and Hidden Maze, and three rounds of
      Balloon Math.
    </>,
  ],
  [
    "What does a pass add?",
    <>
      All {TOTAL_PROBLEMS} Infosys SP and DSE questions, levels 3 to 6 in Matrix Flow and Hidden
      Maze, every Balloon Math round, the full Accenture and Cognizant communication rounds, the AI
      mock interview, the resume builder, job match and the Infosys SE Playbook.{" "}
      {passes
        ? `Drive Pass ₹${passes.drive} for 60 days, or Season Pass ₹${passes.season} for 6 months.`
        : `Drive Pass ₹${PREMIUM_PRICE} for 60 days.`}
    </>,
  ],
  [
    "Is it a subscription?",
    <>No. A pass is one payment for a fixed time. Nothing renews or charges you again.</>,
  ],
  [
    "Is this official Infosys, Accenture or Cognizant material?",
    <>
      No. It is practice built around the rounds students report, and we are not affiliated with any
      of these companies.
    </>,
  ],
  [
    "How does a Connect call work?",
    <>
      Pick a senior, choose a 20-minute slot and pay. Our team confirms the slot by hand and sends
      one meeting link to both of you. It is not instant.
    </>,
  ],
  [
    "Is the Infosys SE Playbook part of a pass?",
    <>
      Yes, every active pass opens it. If you only need the System Engineer test, you can also buy
      it on its own for ₹{SE_PRICE}: the PDF comes to your inbox and the full mock opens online.
    </>,
  ],
  [
    "Can I get a refund?",
    <>
      If you have not opened any paid content yet, yes, on request. The details are in the{" "}
      <Link to="/refund" className="st-link">
        refund policy
      </Link>
      .
    </>,
  ],
];

export default function Faq() {
  const pricing = usePricing();
  const QA = qa(
    pricing.live && pricing.drive && pricing.season
      ? { drive: pricing.drive.price, season: pricing.season.price }
      : null,
  );
  return (
    <section id="faq" className="ld-sec ld-faq" aria-labelledby="faq-title">
      <div className="ld-head ld-rise">
        <h2 id="faq-title">Before you start</h2>
      </div>
      <div>
        {QA.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q} <Plus aria-hidden="true" />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
