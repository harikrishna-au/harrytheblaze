import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { track } from "@/lib/analytics";
import { checkoutPath } from "@/lib/checkout";
import { usePricing } from "@/lib/passes";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import "./sample-notice.css";

type SampleKind = "games" | "communication" | "interview" | "coding";

const COPY: Record<SampleKind, { label: string; full: string }> = {
  games: {
    label: "These are sample levels",
    full: "Premium opens levels 3 to 6 and every Balloon Math round.",
  },
  communication: {
    label: "These are sample questions",
    full: "Premium opens the full Accenture, Cognizant and Capgemini style rounds.",
  },
  interview: {
    label: "This is one sample question",
    full: "Premium opens the full AI mock interview, based on your resume.",
  },
  coding: {
    label: `These are ${FREE_COUNT} sample questions`,
    full: `Premium opens all ${TOTAL_PROBLEMS}, sorted by topic.`,
  },
};

/**
 * Tells a free student they are on a sample and what the full practice adds. It is a slim strip on a
 * phone and a card at the side on a wide screen, so it never covers the question.
 *
 * place: "side" sits in a .sn-grid column, "fixed" floats beside a centred game, "strip" is always a strip.
 */
export default function SampleNotice({
  kind,
  place = "side",
}: {
  kind: SampleKind;
  place?: "side" | "fixed" | "strip";
}) {
  const { pathname, search } = useLocation();
  const { isPremium, loading } = usePremiumStatus();
  const { priceLabel } = usePricing();
  if (loading || isPremium) return null;

  const { label, full } = COPY[kind];
  return (
    <aside className={`sn ${place}`} aria-label="About this free sample">
      <div>
        <p className="sn-t">{label}</p>
        <p className="sn-b">
          <span className="sn-more">Want to practise closer to the real assessment? </span>
          {full}
        </p>
      </div>
      <Link
        to={checkoutPath(pathname + search, "drive")}
        className="sn-go"
        onClick={() => track("sample_upgrade_click", { sample: kind, from: "notice" })}
      >
        <span>
          Get Premium <span className="sn-price">{priceLabel}</span>
        </span>
        <ArrowRight aria-hidden />
      </Link>
    </aside>
  );
}
