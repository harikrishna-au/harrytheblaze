import { seReturnPath } from "@/lib/sePremium";

/** Only same-site paths may be used after Clerk finishes sign-in. */
export function safeReturnPath(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  if ([...value].some((char) => char === "\\" || char.charCodeAt(0) < 32)) return null;
  if (value.startsWith("/login") || value.startsWith("/oauth/")) return null;
  return value;
}

/** Referral and "buy" links open the payment popup, which lives on the dashboard. */
const homePath = () => {
  try {
    return localStorage.getItem("auto_open_payment") ? "/dashboard" : "/today";
  } catch {
    return "/today";
  }
};

export function authReturnPath(search: string): string {
  return (
    safeReturnPath(new URLSearchParams(search).get("return_to")) ?? seReturnPath() ?? homePath()
  );
}
