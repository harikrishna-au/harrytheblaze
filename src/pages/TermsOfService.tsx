import { Link } from "react-router-dom";
import { LEGAL_NOTE } from "@/components/LegalNote";
import { LegalPage, type LegalSection } from "@/study/pages/Legal";

const CONTACT = "nallanahk@gmail.com";

const sections: LegalSection[] = [
  {
    title: "Using this website",
    body: (
      <p>
        By using you’re selected you agree to these terms. If you do not agree with them, please do
        not use the site.
      </p>
    ),
  },
  {
    title: "Independent practice, not official",
    body: (
      <>
        <p>{LEGAL_NOTE}</p>
        <p>Company and product names belong to their respective owners.</p>
      </>
    ),
  },
  {
    title: "Practice material and sources",
    body: (
      <p>
        Practice questions and games are written by us or reported by students, in the style of
        public assessment formats. They are not official or current company test content, and we do
        not guarantee that any question will appear in a real test. We do not knowingly publish
        confidential or proprietary test material.
      </p>
    ),
  },
  {
    title: "Your account",
    body: (
      <p>
        You need an account to save progress and to buy. Give correct details, keep your sign-in
        safe, and tell us if you think someone else has used your account.
      </p>
    ),
  },
  {
    title: "Passes and purchases",
    body: (
      <>
        <p>
          The Drive Pass gives access for 60 days and the Season Pass for 180 days. The Infosys SE
          Playbook is sold separately and is also open to anyone with an active pass. Each is a
          single payment, and nothing renews by itself. The price is shown before you pay, and
          payments are handled by Razorpay. Calls with seniors are booked and paid separately.
        </p>
        <p>
          Refunds are covered in the <Link to="/refund">refund policy</Link>.
        </p>
      </>
    ),
  },
  {
    title: "Scores and AI feedback",
    body: (
      <p>
        Readiness scores, AI reports and coach notes are practice estimates. AI can be wrong. They
        are not a company’s view of you and do not predict a result, so use your own judgement.
      </p>
    ),
  },
  {
    title: "Fair use",
    body: (
      <p>
        The material is for your own preparation. Do not copy, resell or republish it, remove
        copyright notices, or use it for a commercial purpose.
      </p>
    ),
  },
  {
    title: "What you share with us",
    body: (
      <p>
        If you share information about a hiring process, or submit a blog post or other content, you
        confirm it is your own and that you are free to share it, and you allow us to publish it on
        this website. Do not share anything covered by a confidentiality agreement you signed.
        Feedback is quoted with your first name only if you tick the box that allows it.
      </p>
    ),
  },
  {
    title: "Takedown requests",
    body: (
      <p>
        If you hold the rights to something here and believe it should be removed or corrected,
        email <a href={`mailto:${CONTACT}`}>{CONTACT}</a> with the page link and details. We will
        review it promptly and remove content where appropriate.
      </p>
    ),
  },
  {
    title: "Privacy",
    body: (
      <p>
        How we collect and use your personal data is described in our{" "}
        <Link to="/privacy">privacy policy</Link>.
      </p>
    ),
  },
  {
    title: "No warranty",
    body: (
      <p>
        The materials on this website are provided “as is”. We make no warranties, expressed or
        implied, including implied warranties of merchantability, fitness for a particular purpose,
        or non-infringement.
      </p>
    ),
  },
  {
    title: "Limit of liability",
    body: (
      <p>
        We and our suppliers are not liable for any damages, including loss of data or profit or
        business interruption, arising from the use of this website or from being unable to use it,
        even if we were told such damage was possible.
      </p>
    ),
  },
  {
    title: "Governing law",
    body: <p>These terms are governed by the laws of India.</p>,
  },
];

const TermsOfService = () => (
  <LegalPage
    title="Terms and conditions"
    description="The terms for using you’re selected: independent practice, passes, AI feedback, fair use and takedown requests."
    updated="24 December 2026"
    short={[
      "We are an independent practice site, not connected to any company named here.",
      "We cannot promise a selection or a package.",
      "Every purchase is one payment. Nothing renews by itself.",
      "Scores and AI feedback are practice estimates and can be wrong.",
    ]}
    sections={sections}
  />
);

export default TermsOfService;
