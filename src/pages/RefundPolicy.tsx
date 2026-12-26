import { openSupport } from "@/lib/support";
import { LegalPage } from "@/study/pages/Legal";

const policies = [
  {
    title: "Refund eligibility",
    body: "We want you to be satisfied with your purchase. Because our products are digital goods delivered via internet access, we generally offer no refunds. However, if you have not yet accessed any premium content, we will happily issue a refund upon request.",
  },
  {
    title: "Refund requests",
    body: "Refund requests made after accessing premium content are handled on a case-by-case basis and are issued at our sole discretion. All refund requests must be submitted within 30 days of your original purchase.",
  },
  {
    title: "Cancellation",
    body: "Our purchases are one-time payments. There is no subscription and nothing renews, so there is nothing to cancel. The Drive Pass and the Infy Pass give access for 60 days and the Season Pass for 180 days, counted from the day you order. If you bought lifetime Premium before passes were introduced, you keep it for as long as we offer the product. The same applies to the SE Playbook, which is sold separately.",
  },
  {
    title: "Contact us",
    body: "If you have any questions about our refund or cancellation policy, please reach out to us by email. We aim to respond within 48 hours on business days.",
  },
];

const RefundPolicy = () => (
  <LegalPage
    title="Refund policy"
    description="How refunds and cancellation work for you’re selected purchases."
    short={[
      "If you have not opened any premium content yet, ask and we will refund you.",
      "After that, we look at each request on its own. Ask within 30 days of paying.",
      "There is no subscription, so there is nothing to cancel.",
    ]}
    sections={policies.map((p) => ({
      title: p.title,
      body: (
        <>
          <p>{p.body}</p>
          {p.title === "Contact us" && (
            <p>
              <button type="button" onClick={() => openSupport("Payment issue")}>
                Ask about a payment
              </button>
            </p>
          )}
        </>
      ),
    }))}
  />
);

export default RefundPolicy;
