import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import type { PassId } from "@/lib/passes";

interface PaymentPopupProps {
  isOpen: boolean;
  onClose: () => void;
  /** Older callers name a company. The pass is the same for all of them. */
  companyId?: string;
  initialPlan?: PassId;
  initialCoupon?: string;
}

/**
 * Older pages open this to sell a pass. There is one place to buy now, the pass page, so this takes the
 * student there and brings them back to the page they were on after paying.
 */
export default function PaymentPopup({
  isOpen,
  onClose,
  initialPlan = "drive",
  initialCoupon,
}: PaymentPopupProps) {
  const navigate = useNavigate();
  useEffect(() => {
    if (!isOpen) return;
    const params = new URLSearchParams({ plan: initialPlan });
    if (initialCoupon) params.set("coupon", initialCoupon);
    params.set("return_to", `${window.location.pathname}${window.location.search}`);
    onClose();
    navigate(`/pass?${params}`);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps -- once per opening
  return null;
}
