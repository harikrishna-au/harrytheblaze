import { Navigate, useLocation } from "react-router-dom";
import { readCheckout, withoutCheckout } from "@/lib/checkout";

/**
 * Sends any address that asks for a pass (`?checkout=season&coupon=CODE`), from a "Get the Drive Pass"
 * button or an older link, to the pass page with that pass chosen. After paying they come back here.
 */
export default function CheckoutResume() {
  const { pathname, search, hash } = useLocation();
  const intent = readCheckout(search);
  if (!intent) return null;
  const params = new URLSearchParams({ plan: intent.plan });
  if (intent.coupon) params.set("coupon", intent.coupon);
  if (pathname !== "/") params.set("return_to", `${pathname}${withoutCheckout(search)}${hash}`);
  return <Navigate to={`/pass?${params}`} replace />;
}
