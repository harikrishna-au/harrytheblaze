import { Link } from "react-router-dom";
import { payContext } from "@/lib/payContext";
import { readTarget } from "@/lib/targetCompany";
import { SE_PRICE } from "@/lib/sePremium";
import { useCallback, useState, useEffect } from "react";
import { X, Check, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { openSupport } from "@/lib/support";
import { useRazorpay } from "@/hooks/useRazorpay";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { usePricing, wasPrice, type PassId } from "@/lib/passes";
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

const REASONS = [
  ["try_first", "I want to try it first"],
  ["price", "It costs too much"],
  ["unclear", "I'm not sure what I get"],
  ["one_feature", "I only need one thing"],
  ["not_now", "My test is not soon"],
  ["trust", "I'm not sure about paying here"],
  ["broken", "Something isn't working"],
] as const;
const ASKED_KEY = "htb_offer_reason_at";
/** Ask why at most once every 14 days. */
const askedRecently = () => {
  try {
    return Date.now() - Number(localStorage.getItem(ASKED_KEY) ?? 0) < 14 * 86_400_000;
  } catch {
    return true;
  }
};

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
  const forInfosys = (companyId ?? readTarget()?.id) === "infosys";
  const [asking, setAsking] = useState(false);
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
    setAsking(false);
    if (isOpen) track("premium_popup_view", { context: context.id });
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const canAsk = pricing.live && tier === "free";
  const close = useCallback(() => {
    if (asking || !canAsk || askedRecently()) return onClose();
    try {
      localStorage.setItem(ASKED_KEY, String(Date.now()));
    } catch {
      /* storage is off: askedRecently already said no */
    }
    setAsking(true);
  }, [asking, canAsk, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  if (!isOpen) return null;

  if (asking)
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reason-title"
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      >
        <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[var(--color-paper-3)] p-6 text-[var(--color-ink)] shadow-[var(--shadow-sheet)]">
          <h2 id="reason-title" className="text-xl font-semibold">
            What&apos;s stopping you?
          </h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">One tap. It helps us fix it.</p>
          <div className="mt-4 grid gap-2">
            {REASONS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  track("premium_popup_reason", { reason: id, context: context.id });
                  onClose();
                }}
                className="min-h-[44px] border border-[var(--color-rule)] px-4 py-2 text-left text-[15px] hover:bg-[var(--color-paper-2)] rounded-[12px]"
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="mt-3 min-h-[44px] w-full text-sm font-semibold underline underline-offset-4"
          >
            Skip
          </button>
        </div>
      </div>
    );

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
      <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto bg-[var(--color-paper-3)] p-6 sm:p-8 text-[var(--color-ink)] shadow-[var(--shadow-sheet)] space-y-5">
        <div className="sticky -top-6 z-20 -mx-6 -mt-6 flex justify-end bg-[var(--color-paper-3)] px-4 pt-4 sm:-top-8 sm:-mx-8 sm:-mt-8">
          <button
            onClick={close}
            aria-label="Close"
            className="border border-[var(--color-ink)] p-2.5 text-[var(--color-ink)] hover:bg-[var(--color-accent)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="!mt-0 space-y-2">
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

        {(!live || !covered) && (
          <div className="space-y-2.5 text-[15px]">
            <p className="flex items-start gap-3 font-semibold">
              <Check className="mt-1 h-4 w-4 shrink-0" aria-hidden />
              <span>{context.lead}</span>
            </p>
            {context.note && <p className="text-sm text-[var(--color-muted)]">{context.note}</p>}
            {/* Folded, so the passes stay on the first screen of a small phone */}
            <details>
              <summary className="cursor-pointer py-1 font-semibold underline underline-offset-4">
                See the {context.rest.length} other things you get
              </summary>
              <ul className="mt-2 space-y-2.5">
                {context.rest.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <Check className="mt-1 h-4 w-4 shrink-0" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        )}

        {live && !covered && (
          <div role="radiogroup" aria-label="Pass" className="space-y-2">
            {[pricing.drive!, pricing.season!].map((p) => {
              const selected = plan === p.id;
              const blocked = p.id === "drive" && driveBlocked;
              const price = selected ? finalAmount : p.price;
              const before = selected && savings > 0 ? referencePrice : wasPrice(p);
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
                  className={`flex w-full items-center justify-between gap-3 rounded-[20px] border-2 px-4 py-3 text-left transition-colors disabled:opacity-60 ${
                    selected
                      ? "border-[var(--color-ink)] bg-[var(--color-accent)]"
                      : "border-[var(--color-rule)] hover:border-[var(--color-ink)]"
                  }`}
                >
                  <span>
                    <span className="block text-[15px] font-semibold">{p.name}</span>
                    <span className="block text-[13px]">
                      {blocked
                        ? `Active: ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`
                        : `${p.days} days of full access`}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-baseline gap-2">
                    {before && <span className="text-sm line-through opacity-70">₹{before}</span>}
                    <span className="font-display text-3xl leading-none">₹{price}</span>
                  </span>
                </button>
              );
            })}
            <p className="text-[13px] text-[var(--color-muted)]">
              Both passes open the same tools. The only difference is how long they last.
            </p>
          </div>
        )}

        {!live && (
          <p className="flex items-baseline justify-between gap-3 rounded-[20px] bg-[var(--color-accent)] px-4 py-3">
            <span className="text-[15px] font-semibold">Drive Pass, 60 days</span>
            <span className="font-display text-3xl leading-none">₹{finalAmount}</span>
          </p>
        )}

        {!covered || !live ? (
          <>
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

            {context.sample && (
              <Link
                to={context.sample.to}
                onClick={() => track("sample_click", { context: context.id })}
                className="block text-center text-sm font-semibold underline underline-offset-4"
              >
                {context.sample.label}
              </Link>
            )}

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

        {forInfosys && (
          <Link
            to="/infosys-se"
            className="block border-t border-[var(--color-rule)] pt-4 text-center text-sm underline-offset-4 hover:underline"
          >
            Only preparing for the <b>Infosys SE</b> test? The SE Playbook is <b>₹{SE_PRICE}</b> on
            its own.
          </Link>
        )}
      </div>
    </div>
  );
};

export default PaymentPopup;
