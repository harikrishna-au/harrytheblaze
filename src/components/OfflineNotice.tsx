import { useEffect, useState } from "react";
import BuntyStatus from "@/components/BuntyStatus";

/** Shown when the browser loses its connection while the app is already open. */
export default function OfflineNotice() {
  const [offline, setOffline] = useState(
    () => typeof navigator !== "undefined" && !navigator.onLine,
  );
  const [dismissed, setDismissed] = useState(false);
  const [tried, setTried] = useState(false);

  useEffect(() => {
    const onOffline = () => {
      setOffline(true);
      setDismissed(false);
      setTried(false);
    };
    const onOnline = () => {
      setOffline(false);
      setTried(false);
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  if (!offline) return null;
  if (dismissed)
    return (
      <div
        role="status"
        className="fixed inset-x-0 top-0 z-[120] flex items-center justify-between gap-3 border-b-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold"
      >
        <span>You’re offline. Your current page stays open.</span>
        <button
          type="button"
          onClick={() => setDismissed(false)}
          className="shrink-0 underline underline-offset-4"
        >
          Show Bunty
        </button>
      </div>
    );

  return (
    <div className="fixed inset-0 z-[120] overflow-y-auto bg-[var(--color-paper)]/98 backdrop-blur-sm">
      <div className="flex min-h-full items-center justify-center px-4 py-8">
        <BuntyStatus
          state="offline"
          title="You’re offline"
          description={
            tried
              ? "Still no connection. Keep this page open and try again when your internet returns."
              : "Bunty is waiting with you. Your current page stays open; reconnect to load new content."
          }
          action={
            <>
              <button
                type="button"
                onClick={() => {
                  if (navigator.onLine) window.location.reload();
                  else setTried(true);
                }}
                className="border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-5 py-3 font-semibold shadow-[3px_3px_0_var(--color-ink)]"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                className="border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] px-5 py-3 font-semibold"
              >
                Keep this page open
              </button>
            </>
          }
        />
      </div>
    </div>
  );
}
