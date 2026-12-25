import { ExternalLink } from "lucide-react";
import { track } from "@/lib/analytics";
import { chromeLink, inAppBrowser } from "@/lib/inApp";

/** Shown above the sign-in form inside Instagram, Facebook and similar apps, where Google sign-in is blocked. */
export default function InAppSignInNotice() {
  if (!inAppBrowser) return null;
  const chrome = chromeLink(window.location.href, navigator.userAgent);
  return (
    <div className="mb-4 rounded-2xl bg-[var(--color-paper-2)] p-3 font-['Inter'] text-[13px] leading-snug text-[var(--color-ink)]">
      <p>
        <strong>Use your email below.</strong> Google sign-in does not work inside this app.
        {!chrome && " To use Google, open this page in Safari or Chrome from the app’s menu."}
      </p>
      {chrome && (
        <a
          href={chrome}
          onClick={() => track("open_in_browser_click")}
          className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 font-semibold underline underline-offset-4"
        >
          Use Google in Chrome instead <ExternalLink size={14} aria-hidden />
        </a>
      )}
    </div>
  );
}
