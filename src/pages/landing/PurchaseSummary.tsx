import { SE_PRICE } from "@/lib/sePremium";
import { usePricing } from "@/lib/passes";
import type { PurchaseIntent } from "@/lib/checkout";
import type { AuthView } from "./authConfig";

/** What the visitor is buying and what happens after sign-in, shown above the sign-in form. */
export function PurchaseSummary({ purchase, view }: { purchase: PurchaseIntent; view: AuthView }) {
  const pricing = usePricing();
  const playbook = purchase.product === "playbook";
  const pass = playbook ? undefined : purchase.plan === "season" ? pricing.season : pricing.drive;
  const name = playbook
    ? "Infosys SE Playbook"
    : purchase.plan === "season"
      ? "Season Pass"
      : "Drive Pass";
  const price = playbook
    ? SE_PRICE
    : (pass?.price ?? (purchase.plan === "drive" ? pricing.fromPrice : null));
  const detail = playbook
    ? "PDF guide and timed mock"
    : pass
      ? `${pass.days} days of full access`
      : "Full access";
  const coupon = playbook ? "" : purchase.coupon;

  return (
    <section
      aria-label="Your purchase"
      className="mb-5 border border-[var(--color-ink)] bg-[var(--color-paper)] p-4 font-['Inter'] text-[var(--color-ink)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold">{name}</p>
          <p className="text-[13px] text-[var(--color-muted)]">{detail}</p>
        </div>
        {price !== null && (
          <p className="font-display text-3xl leading-none tabular-nums">₹{price}</p>
        )}
      </div>
      {coupon && (
        <p className="mt-2 text-[13px]">
          Coupon <b className="uppercase">{coupon}</b> is saved. We apply it at payment.
        </p>
      )}
      <p className="mt-3 border-t border-[var(--color-rule)] pt-3 text-[13px] leading-snug">
        <b>Next:</b> {view === "sign-in" ? "sign in" : "create your account"}, then the payment step
        opens. Nothing is charged until you pay there.
      </p>
    </section>
  );
}
