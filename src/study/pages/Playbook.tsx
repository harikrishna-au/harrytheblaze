import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { BookOpen, Check, Download, Mail, Timer } from "lucide-react";
import { toast } from "sonner";
import { useSeAccess } from "@/hooks/useSeAccess";
import { useSePurchase } from "@/hooks/useSePurchase";
import { track } from "@/lib/analytics";
import { SE_PRICE, seCall } from "@/lib/sePremium";
import { openSupport } from "@/lib/support";
import { SE_GUIDE } from "@/pages/infosys-se/data";
import { usePasses } from "../pricing";
import { useStudy } from "../store";
import { Loading, Page, PageHeader } from "../ui";

const INSIDE = [
  `The ${SE_GUIDE.pages}-page Playbook as a PDF`,
  "30 formula cards and 86 solved questions, ranked by priority",
  "A full 54-question online mock, with each section on its own timer",
  "24 SE interview answers and an essay kit",
];

/** The Infosys SE Playbook: one page to buy it, and the same page to open it afterwards. */
export function Playbook() {
  const { ready, user } = useStudy();
  const { getToken } = useAuth();
  const { access, loading, refresh } = useSeAccess();
  const { drive } = usePasses();
  const navigate = useNavigate();
  const [justPaid, setJustPaid] = useState(false);
  const [delayed, setDelayed] = useState(false);
  const [busy, setBusy] = useState<"" | "guide" | "resend">("");
  const { buy, isLoading } = useSePurchase(
    async () => {
      setJustPaid(true);
      await refresh();
      window.scrollTo(0, 0);
    },
    () => setDelayed(true),
  );

  if (!ready || (user && loading)) return <Loading>Checking your account</Loading>;

  const lead = (
    <span className="st-tile st-tile-aptitude st-tile-lg" aria-hidden="true">
      <BookOpen />
    </span>
  );

  if (access || justPaid) {
    const run = async (action: "guide" | "resend") => {
      setBusy(action);
      try {
        const r = await seCall<{ url?: string; result?: string }>(action, getToken);
        if (action === "guide") {
          if (!r.ok || !r.data.url) throw new Error(r.data.error || "The PDF did not open.");
          window.location.href = r.data.url;
        } else if (r.status === 429) toast.message("Just sent. Check your inbox and spam.");
        else if (!r.ok) throw new Error(r.data.error || "The email was not sent.");
        else if (r.data.result === "no_purchase")
          toast.message("It came with your pass, so there is no email. Download it here instead.");
        else toast.success("Sent. Check your inbox and spam.");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "That did not work. Try again.");
      } finally {
        setBusy("");
      }
    };
    return (
      <Page title="Your Infosys SE Playbook" narrow>
        <PageHeader
          back={{ to: "/today", label: "Home" }}
          lead={lead}
          title={justPaid ? "Paid. It is yours." : "Your SE Playbook"}
          sub={
            justPaid
              ? `We also emailed the PDF to ${user?.email}.`
              : "Everything in it is open on your account."
          }
        />
        <section className="st-card focus st-stack" aria-labelledby="pb-open">
          <h2 id="pb-open">Start here</h2>
          <button
            type="button"
            className="st-btn main wide"
            onClick={() => run("guide")}
            disabled={busy !== ""}
          >
            <Download aria-hidden="true" />{" "}
            {busy === "guide" ? "Getting your PDF" : "Download the PDF"}
          </button>
          <Link to="/infosys-se/mock" className="st-btn wide">
            <Timer aria-hidden="true" /> Take the timed mock
          </Link>
          <button
            type="button"
            className="st-btn wide"
            onClick={() => run("resend")}
            disabled={busy !== ""}
          >
            <Mail aria-hidden="true" /> {busy === "resend" ? "Sending" : "Email it to me again"}
          </button>
        </section>
        <p className="st-small">
          Read the P1 cards first, then sit the mock.{" "}
          <Link to="/infosys-se" className="st-link">
            How Infosys SE hiring works
          </Link>
        </p>
      </Page>
    );
  }

  const pay = () => {
    track("se_pay_click", { signed_in: !!user });
    if (user) void buy();
    else navigate(`/login?return_to=${encodeURIComponent("/playbook")}`);
  };

  return (
    <Page
      title="Infosys SE Playbook"
      description={`A ${SE_GUIDE.pages}-page Infosys System Engineer guide with solved questions, interview answers and a 54-question timed mock. ₹${SE_PRICE}, one payment.`}
      narrow
    >
      <PageHeader
        back={{ to: "/infosys-se", label: "Infosys SE" }}
        lead={lead}
        title="Infosys SE Playbook"
        sub="For the System Engineer test and interview."
      />
      <section className="st-card focus st-stack" aria-labelledby="pb-get">
        <h2 id="pb-get" className="sr">
          What you get and the price
        </h2>
        <ul className="st-offer-points">
          {INSIDE.map((x) => (
            <li key={x}>
              <Check aria-hidden="true" /> {x}
            </li>
          ))}
        </ul>
        <p className="st-offer-price">
          <span className="st-num">₹{SE_PRICE}</span>{" "}
          <span className="st-small">once, no renewal, yours to keep</span>
        </p>
        {delayed ? (
          <div className="st-note st-stack" role="status">
            <p>
              Your payment went through, but it is taking longer than usual to open. Do not pay
              again.
            </p>
            <div className="st-actions">
              <button type="button" className="st-btn" onClick={() => void refresh()}>
                Check again
              </button>
              <button
                type="button"
                className="st-link"
                onClick={() => openSupport("Payment issue")}
              >
                Get help
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="st-btn main wide" onClick={pay} disabled={isLoading}>
            {isLoading
              ? "Confirming payment"
              : user
                ? `Pay ₹${SE_PRICE}`
                : `Sign in to pay ₹${SE_PRICE}`}
          </button>
        )}
        <p className="st-small">
          {user
            ? `The PDF goes to ${user.email}. Paid securely through Razorpay.`
            : "You need a free account, so the Playbook stays yours. You come straight back here."}{" "}
          <Link to="/refund" className="st-link">
            Refund policy
          </Link>
        </p>
      </section>
      <p className="st-small">
        Also want coding questions and AI interviews? The {drive.name} is ₹{drive.price} for{" "}
        {drive.days} days and includes this Playbook.{" "}
        <Link to="/pass?plan=drive" className="st-link">
          See the {drive.name}
        </Link>
      </p>
    </Page>
  );
}
