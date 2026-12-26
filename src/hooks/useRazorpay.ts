import { buntyReact } from "@/lib/bunty";
import { openSupport } from "@/lib/support";
import { useState } from "react";
import { useUser, useAuth } from "@clerk/clerk-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { normalizeCoupon } from "@/lib/coupon";
import { PREMIUM_CHANGED } from "@/hooks/usePremiumStatus";
import type { PassId } from "@/lib/passes";
import { seCall } from "@/lib/sePremium";
import { trackMetaInitiateCheckout, trackMetaPurchase } from "@/lib/meta-pixel";

export function useRazorpay() {
  const { user } = useUser();
  const { getToken } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  /**
   * Pay for access. With `plan` the server prices a pass (Drive, Season or Infy); without it this is
   * the old one-time payment, used only while the server does not sell passes yet.
   */
  const initiatePayment = async (
    amount: number = 299,
    rawCouponCode?: string,
    plan?: PassId,
    onPaid?: (verified: boolean) => void,
  ) => {
    const productName =
      plan === "season" ? "Season Pass" : plan === "infy" ? "Infy Pass" : "Drive Pass";
    const couponCode = normalizeCoupon(rawCouponCode) || undefined;
    if (!user) {
      toast.error("Please sign in to proceed");
      return false;
    }

    const res = await loadRazorpayScript();
    if (!res) {
      track("checkout_error", { stage: "script", plan: plan ?? "lifetime" });
      toast.error("The payment window could not load. Check your connection and try again.");
      return false;
    }

    try {
      setIsLoading(true);

      const orderToken = await getToken().catch(() => null);
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-razorpay-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${orderToken ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ amount, coupon_code: couponCode, ...(plan ? { plan } : {}) }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create order");
      }

      const order = await response.json();
      track("payment_started", { amount, coupon: !!couponCode, plan: plan ?? "lifetime" });
      trackMetaInitiateCheckout({
        value: amount,
        contentName: productName,
      });

      let paid = false;
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amount.toString(),
        currency: order.currency,
        name: "you’re selected",
        description: productName,
        order_id: order.id,
        modal: {
          // Closing checkout is not a dead end: say it did not complete and offer the same pass again.
          ondismiss: () => {
            if (paid) return;
            track("payment_cancelled", { amount, plan: plan ?? "lifetime" });
            toast("Payment not completed", {
              id: "checkout-resume",
              description: `Your ${productName} is still here at ₹${amount}.`,
              duration: 20000,
              closeButton: true,
              action: {
                label: "Resume payment",
                onClick: () => {
                  track("payment_resumed", { amount, plan: plan ?? "lifetime" });
                  void initiatePayment(amount, rawCouponCode, plan, onPaid);
                },
              },
            });
          },
        },
        handler: async function (response: any) {
          paid = true;
          setIsLoading(true); // the popup is still open: no second payment while this one is checked
          toast.dismiss("checkout-resume");
          // The user has ALREADY been charged here, so never give up quietly:
          // retry verification with a fresh token, then fall back to polling the
          // DB (the Razorpay webhook upgrades the account independently).
          const verifyOnce = async () => {
            const clerkToken = await getToken({ skipCache: true });
            const verifyRes = await fetch(
              `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/verify-razorpay-payment`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${clerkToken}`,
                },
                body: JSON.stringify({
                  order_id: response.razorpay_order_id,
                  payment_id: response.razorpay_payment_id,
                  signature: response.razorpay_signature,
                  coupon_code: couponCode,
                }),
              },
            );
            return verifyRes.ok;
          };

          let verified = false;
          for (let attempt = 0; attempt < 4 && !verified; attempt++) {
            try {
              verified = await verifyOnce();
            } catch (e) {
              console.error("Verification error", e);
            }
            if (!verified) await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
          }

          if (!verified) {
            toast.loading("Confirming your payment…", { id: "premium-confirm" });
            for (let i = 0; i < 10 && !verified; i++) {
              await new Promise((r) => setTimeout(r, 2000));
              if (plan === "infy") {
                // Not on the profile: it opens Infosys preparation only.
                const s = await seCall<{ infyUntil?: string | null }>("status", getToken).catch(
                  () => null,
                );
                verified = !!s?.data.infyUntil;
                continue;
              }
              const { data } = await supabase
                .from("profiles")
                .select("is_premium")
                .eq("user_id", user.id)
                .maybeSingle();
              verified = !!data?.is_premium;
            }
            toast.dismiss("premium-confirm");
          }

          track(verified ? "payment_success" : "payment_delayed", { amount, coupon: !!couponCode });
          if (verified) {
            trackMetaPurchase({
              value: amount,
              contentName: productName,
              contentIds: [plan ?? "premium"],
              eventID: response.razorpay_payment_id,
            });
            toast.success(
              plan
                ? `Payment verified! Your ${productName} is active.`
                : "Payment verified! Full access unlocked.",
            );
            buntyReact("jump", "Payment done. Welcome aboard!");
            localStorage.removeItem("referral_coupon");
          } else {
            toast.error(
              `Payment received but activation is delayed. Your payment ID is ${response.razorpay_payment_id}.`,
              {
                duration: Infinity,
                closeButton: true,
                action: {
                  label: "Get it unlocked",
                  onClick: () => openSupport("Payment issue", response.razorpay_payment_id),
                },
              },
            );
          }
          onPaid?.(verified);
          setIsLoading(false);
          window.dispatchEvent(new Event(PREMIUM_CHANGED));
          try {
            await user.reload();
          } catch {
            window.location.reload();
          }
        },
        prefill: {
          name: user.fullName || "",
          email: user.primaryEmailAddress?.emailAddress || "",
        },
        theme: { color: "#3399cc" },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", (resp: any) => {
        track("payment_failed", {
          amount,
          reason: String(resp.error?.code ?? "unknown").slice(0, 40),
        });
        toast.error(`Payment failed: ${resp.error?.description}`);
        buntyReact("sad", "That did not go through. Nothing was lost, try again.");
      });
      rzp.open();
      return true;
    } catch (error: any) {
      console.error("Payment Error:", error);
      track("checkout_error", { stage: "order", plan: plan ?? "lifetime" });
      toast.error(error.message || "Failed to initiate payment");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { initiatePayment, isLoading };
}
