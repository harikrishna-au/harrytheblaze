import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import PaymentPopup from "@/components/LazyPaymentPopup";
import { readCheckout, withoutCheckout, type CheckoutIntent } from "@/lib/checkout";

/**
 * Opens the payment popup on any page whose address asks for a pass: from a "Get the Drive Pass"
 * button, or when a buyer comes back from sign-in.
 */
export default function CheckoutResume() {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const [intent, setIntent] = useState<CheckoutIntent | null>(null);

  useEffect(() => {
    const next = readCheckout(search);
    if (!next) return;
    setIntent(next);
    navigate({ pathname, search: withoutCheckout(search), hash }, { replace: true });
  }, [pathname, search, hash, navigate]);

  if (!intent) return null;
  return (
    <PaymentPopup
      isOpen
      onClose={() => setIntent(null)}
      initialPlan={intent.plan}
      initialCoupon={intent.coupon}
    />
  );
}
