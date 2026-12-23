import { safeReturnPath, authReturnPath } from "@/lib/authReturn";
import type { PassId } from "@/lib/passes";

/**
 * A pass a visitor has chosen, carried in the address (`?checkout=season&coupon=CODE`), so it
 * survives sign-in, email links and Google. CheckoutResume opens the payment popup for it.
 */
export interface CheckoutIntent {
  plan: PassId;
  coupon: string;
}

/** What the login screen says the visitor is buying. */
export type PurchaseIntent = { product: "playbook" } | ({ product: "pass" } & CheckoutIntent);

const BASE = "https://same.site";

export function readCheckout(search: string): CheckoutIntent | null {
  const params = new URLSearchParams(search);
  const plan = params.get("checkout");
  if (plan !== "drive" && plan !== "season") return null;
  return { plan, coupon: (params.get("coupon") ?? "").trim().slice(0, 50) };
}

/** The same address without the checkout request, so a refresh does not open the popup again. */
export function withoutCheckout(search: string): string {
  const params = new URLSearchParams(search);
  params.delete("checkout");
  params.delete("coupon");
  const rest = params.toString();
  return rest ? `?${rest}` : "";
}

/** `path` with the chosen pass (and coupon) added. */
export function checkoutPath(path: string, plan: PassId, coupon = ""): string {
  const url = new URL(path, BASE);
  url.searchParams.set("checkout", plan);
  if (coupon) url.searchParams.set("coupon", coupon);
  else url.searchParams.delete("coupon");
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Sign in, then come back to `path` with the payment popup open on the same pass. */
export const checkoutLoginPath = (path: string, plan: PassId, coupon = ""): string =>
  `/login?return_to=${encodeURIComponent(checkoutPath(path, plan, coupon))}`;

/** What a visitor on the login screen was about to buy, or null when they are just signing in. */
export function purchaseIntent(search: string): PurchaseIntent | null {
  const explicit = safeReturnPath(new URLSearchParams(search).get("return_to"));
  const url = new URL(authReturnPath(search), BASE);
  const pass = readCheckout(url.search);
  if (pass) return { product: "pass", ...pass };
  // A plain "sign in to see this page" link is not a purchase.
  if (explicit) return null;
  // The Playbook pages and the SP and DSE page remember an unlock tap (see sePremium.ts).
  if (url.pathname === "/infosys-se" || url.pathname.startsWith("/infosys-se/"))
    return { product: "playbook" };
  if (url.pathname === "/infosys-sp-dse" && url.hash === "#unlock")
    return { product: "pass", plan: "drive", coupon: "" };
  return null;
}
