import { Link } from "react-router-dom";
import { payContext } from "@/lib/payContext";
import { SE_PRICE } from "@/lib/sePremium";
import { useState, useEffect } from "react";
import { X, Check, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { openSupport } from "@/lib/support";
import { useRazorpay } from "@/hooks/useRazorpay";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { PASS_COPY, usePricing, wasPrice, type PassId } from "@/lib/passes";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";

interface PaymentPopupProps {
  isOpen: boolean;
  onClose: () => void;
  /** After Razorpay took the payment. `verified` is false when activation is delayed. Defaults to onClose. */
  onPaid?: (verified: boolean) => void;
  /** The company to lead with, when the page knows better than the remembered one. */
  companyId?: string;
}

import {
  LIST_PRICE,
  PROMO_ACTIVE,
  PROMO_PRICE,
  REGULAR_PRICE,
  SHOW_LIST_PRICES,
} from "@/lib/promo";

const currentBasePrice = () => (PROMO_ACTIVE ? PROMO_PRICE : REGULAR_PRICE);

async function validateCouponServer(code: string, plan?: PassId): Promise<number | null> {
  try {
    const { data, error } = await supabase.functions.invoke("validate-coupon", {
      body: { coupon_code: code, ...(plan ? { plan } : {}) },
    });
    if (error) return null;
    return data?.valid ? data.amount : null;
  } catch {
    return null;
  }
}

const PaymentPopup = ({ isOpen, onClose, onPaid, companyId }: PaymentPopupProps) => {
  const context = payContext(window.location.pathname, companyId);
  const [couponOpen, setCouponOpen] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [appliedAmount, setAppliedAmount] = useState<number | null>(null);
  const [validating, setValidating] = useState(false);
  const [couponError, setCouponError] = useState("");
  const { initiatePayment, isLoading } = useRazorpay();
  const pricing = usePricing();
  const { tier, daysLeft, expiresAt } = usePremiumStatus();
  // A Drive Pass holder is offered the Season Pass; everyone else starts on the Drive Pass.
  const [plan, setPlan] = useState<PassId>("drive");
  useEffect(() => {
    if (isOpen) setPlan(tier === "drive" ? "season" : "drive");
  }, [isOpen, tier]);

  // Auto-apply referral coupon from localStorage
  useEffect(() => {
    if (!isOpen || appliedAmount) return;
    const stored = localStorage.getItem("referral_coupon");
    if (!stored) return;
    setCoupon(stored);
    setCouponOpen(true);
    validateCouponServer(stored, pricing.live ? "drive" : undefined).then((amount) => {
      if (amount !== null) {
        setAppliedAmount(amount);
        toast.success("Referral coupon applied!");
      }
    });
  }, [isOpen, pricing.live]);

  useEffect(() => {
    if (isOpen) track("premium_popup_view", { context: context.id });
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Passes (when the server sells them) or the old one-time price.
  const live = pricing.live && !!pricing.drive && !!pricing.season;
  const chosen = live ? (plan === "drive" ? pricing.drive! : pricing.season!) : null;
  const couponsAllowed = !chosen || chosen.coupons;
  const basePrice = chosen ? chosen.price : currentBasePrice();
  const couponAmount =
    couponsAllowed && appliedAmount !== null && appliedAmount < basePrice ? appliedAmount : null;
  const finalAmount = couponAmount ?? basePrice;
  // What we show as the "before" price: the real price we charge, unless list prices are switched on.
  const referencePrice = !chosen
    ? SHOW_LIST_PRICES
      ? LIST_PRICE
      : basePrice
    : (wasPrice(chosen) ?? basePrice);
  const savings = referencePrice - finalAmount;
  const until = expiresAt
    ? new Date(expiresAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;
  // Members only see a pass they can actually use: no second Drive Pass while one is running,
  // and Season Pass holders can renew only in their last 14 days.
  const driveBlocked = tier === "drive" && (daysLeft ?? 0) > 0;
  const covered =
    tier === "founder" || tier === "premium" || (tier === "season" && (daysLeft ?? 0) > 14);

  const handleApplyCoupon = async () => {
    const code = coupon.trim();
    if (!code) return;
    setValidating(true);
    setCouponError("");
    const amount = await validateCouponServer(code, chosen ? chosen.id : undefined);
    setValidating(false);
    if (amount !== null) {
      setAppliedAmount(amount);
      setCouponError("");
      toast.success("Coupon applied!");
    } else {
      setCouponError("Invalid coupon code");
      setAppliedAmount(null);
    }
  };

  const handlePayment = async () => {
    track("payment_click", { context: context.id, plan: chosen?.id ?? "lifetime" });
    const code = couponsAllowed && couponAmount !== null ? coupon.trim() : "";
    // Stay open behind Razorpay: if they back out, the offer is still here.
    await initiatePayment(finalAmount, code || undefined, chosen?.id, onPaid ?? onClose);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto bg-[var(--color-paper-3)] p-6 sm:p-8 text-[var(--color-ink)] shadow-[var(--shadow-sheet)] space-y-6">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 border border-[var(--color-ink)] p-1.5 text-[var(--color-ink)] hover:bg-[var(--color-accent)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2 pr-10">
          <h2
            id="payment-title"
            className="font-display font-normal uppercase leading-[0.98] tracking-[0.005em] text-3xl sm:text-4xl [text-wrap:balance]"
          >
            {live ? (covered ? "You're covered" : context.title) : context.title}
          </h2>
          <p className="text-[15px] text-[var(--color-muted)]">
            {live
              ? "One payment for the time you need. It does not renew on its own."
              : "Drive Pass: one payment for 60 days. It does not renew on its own."}
          </p>
        </div>

        {live && covered && (
          <div className="space-y-3 rounded-[20px] border border-[var(--color-rule)] p-5 text-[15px]">
            <p className="font-semibold">
              {tier === "founder"
                ? "You bought Premium before passes existed, so you have the Season Pass for good. Thank you for backing us early."
                : tier === "season"
                  ? `Your Season Pass runs until ${until}. You can renew it in its last 14 days.`
                  : "Your account already has full access."}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full bg-[var(--color-ink)] px-6 py-3 font-semibold !text-[var(--color-paper)]"
            >
              Back to practice
            </button>
          </div>
        )}

        {live && !covered && (
          <div role="radiogroup" aria-label="Pass" className="grid gap-3 sm:grid-cols-2">
            {[pricing.drive!, pricing.season!].map((p) => {
              const selected = plan === p.id;
              const blocked = p.id === "drive" && driveBlocked;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={blocked}
                  onClick={() => {
                    setPlan(p.id);
                    track("pass_selected", { plan: p.id });
                  }}
                  className={`relative rounded-[20px] border-2 p-4 text-left transition-colors disabled:opacity-60 ${
                    selected
                      ? "border-[var(--color-ink)] bg-[var(--color-paper)]"
                      : "border-[var(--color-rule)] hover:border-[var(--color-ink)]"
                  }`}
                >
                  {p.id === "season" && (
                    <span className="absolute -top-2.5 right-3 rounded-full bg-[var(--color-ink)] px-2 py-0.5 text-[11px] font-semibold !text-[var(--color-paper)]">
                      Best value
                    </span>
                  )}
                  <span className="block text-sm font-semibold">{p.name}</span>
                  <span className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-3xl leading-none">₹{p.price}</span>
                    {wasPrice(p) && (
                      <span className="text-base line-through opacity-60">₹{wasPrice(p)}</span>
                    )}
                  </span>
                  <span className="mt-1 block text-[13px] text-[var(--color-muted)]">
                    {blocked
                      ? `Active: ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`
                      : PASS_COPY[p.id].tagline}
                  </span>
                  <span className="mt-1 block text-[12px] text-[var(--color-muted)]">
                    ₹{Math.round(p.price / (p.days / 30))} a month
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {!covered || !live ? (
          <>
            {/* Price: the one flame block */}
            <div className="bg-[var(--color-accent)] p-5 shadow-[var(--shadow-offset)] rounded-[20px]">
              <div className="flex items-baseline gap-4">
                <p className="font-display font-normal leading-none text-[clamp(3.5rem,14vw,5rem)]">
                  ₹{finalAmount}
                </p>
                {savings > 0 && (
                  <p className="text-xl line-through opacity-70">₹{referencePrice}</p>
                )}
              </div>
              {savings > 0 && <p className="mt-2 text-sm font-semibold">₹{savings} off</p>}
            </div>

            {/* What's included */}
            <ul className="divide-y divide-[var(--color-rule)] border-y border-[var(--color-rule)] text-[15px]">
              {[context.lead, ...(chosen ? [PASS_COPY[chosen.id].points[0]] : [])].map((item) => (
                <li key={item} className="flex items-start gap-3 py-3">
                  <Check className="w-4 h-4 mt-1 shrink-0" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
              <li>
                <details>
                  <summary className="cursor-pointer py-3 font-semibold">
                    Also included in Premium
                  </summary>
                  <ul className="space-y-2 pb-3 pl-7">
                    {context.rest.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </details>
              </li>
            </ul>

            {/* Coupon: Drive Pass only */}
            {!couponsAllowed && (
              <p className="text-sm text-[var(--color-muted)]">
                Coupons work on the Drive Pass only.
              </p>
            )}
            <details
              className={couponsAllowed ? "space-y-2" : "hidden"}
              open={couponOpen}
              onToggle={(e) => setCouponOpen(e.currentTarget.open)}
            >
              <summary className="cursor-pointer text-sm font-semibold text-[var(--color-muted)]">
                Have a coupon?
              </summary>
              <div className="flex gap-2">
                <Input
                  id="coupon-code"
                  aria-label="Coupon code"
                  placeholder="Enter code"
                  value={coupon}
                  onChange={(e) => {
                    setCoupon(e.target.value);
                    setCouponError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApplyCoupon();
                    }
                  }}
                  className="h-11 rounded-2xl uppercase bg-[var(--color-paper)] border-[var(--color-ink)] text-[var(--color-ink)]"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={validating || !coupon.trim()}
                  className="shrink-0 min-w-[84px] h-11 border border-[var(--color-ink)] bg-[var(--color-paper)] px-4 text-[15px] font-semibold hover:bg-[var(--color-paper-2)] disabled:opacity-50 disabled:pointer-events-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
                >
                  {validating ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Apply"}
                </button>
              </div>
              {couponError && (
                <p className="text-sm font-semibold text-[#b42318]" role="alert">
                  {couponError}
                </p>
              )}
              {couponAmount !== null && !couponError && (
                <p className="text-sm font-semibold">
                  Coupon applied. Your price is ₹{couponAmount}.
                </p>
              )}
            </details>

            <div className="sticky -bottom-6 z-10 -mx-6 bg-[var(--color-paper-3)] px-6 py-3 sm:-mx-8 sm:-bottom-8 sm:px-8">
              <button
                type="button"
                onClick={handlePayment}
                disabled={isLoading}
                className="w-full inline-flex items-center justify-center bg-[var(--color-ink)] px-6 py-4 text-base font-semibold !text-[var(--color-paper)] transition-[transform,box-shadow] duration-[120ms] ease-out active:scale-[0.97] disabled:opacity-60 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)] rounded-full"
              >
                {isLoading
                  ? "Processing..."
                  : chosen
                    ? `Pay ₹${finalAmount}: start my ${chosen.name}`
                    : `Pay ₹${finalAmount}: get full access`}
              </button>
            </div>

            <p className="text-xs text-center text-[var(--color-muted)]">
              Secure payment powered by Razorpay. Connect 1:1 calls are booked and paid separately.
            </p>
          </>
        ) : null}

        <button
          type="button"
          onClick={() => {
            onClose();
            openSupport("Payment issue");
          }}
          className="block w-full border border-[var(--color-rule)] px-4 py-3 text-center text-sm font-semibold hover:bg-[var(--color-paper-2)] rounded-full"
        >
          Already paid but Premium isn&apos;t active? Tell us
        </button>

        <Link
          to="/infosys-se"
          onClick={onClose}
          className="block border-t border-[var(--color-rule)] pt-4 text-center text-sm underline-offset-4 hover:underline"
        >
          Only preparing for the <b>Infosys SE</b> test? The SE Playbook is <b>₹{SE_PRICE}</b> on
          its own.
        </Link>
      </div>
    </div>
  );
};

export default PaymentPopup;
