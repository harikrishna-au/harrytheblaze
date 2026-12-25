import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { OPEN_EVENT, getConsent, setConsent } from "@/lib/consent";

/** A small, non-blocking notice. Accept and Decline look the same on purpose. */
export const ConsentBanner = () => {
  const [open, setOpen] = useState(() => getConsent() === null);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  if (!open) return null;

  const choose = (c: "granted" | "denied") => {
    setConsent(c);
    setOpen(false);
  };
  const btn =
    "min-h-[44px] flex-1 border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] px-5 text-sm font-semibold sm:flex-none text-[var(--color-ink)] " +
    "shadow-[var(--shadow-offset)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]";

  return (
    <div
      role="dialog"
      aria-label="Cookie and tracking choices"
      data-consent-banner
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-[560px] rounded-[20px] bg-[var(--color-paper)] p-3.5 text-[var(--color-ink)] sm:p-5 shadow-[var(--shadow-sheet)] sm:left-6 sm:right-auto"
    >
      <p className="text-[13px] leading-snug sm:text-sm">
        May we load Google Analytics, Microsoft Clarity (visit recordings, text hidden) and a Meta
        ad pixel? Decline and none load. Our own basic counts run either way, with no name or email.{" "}
        <Link to="/privacy" className="font-semibold underline underline-offset-2">
          Privacy Policy
        </Link>
      </p>
      <div className="mt-2.5 flex gap-3">
        <button type="button" className={btn} onClick={() => choose("granted")}>
          Accept
        </button>
        <button type="button" className={btn} onClick={() => choose("denied")}>
          Decline
        </button>
      </div>
    </div>
  );
};

export default ConsentBanner;
