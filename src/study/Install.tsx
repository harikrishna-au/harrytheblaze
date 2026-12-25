import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Download, X } from "lucide-react";
import { track } from "@/lib/analytics";
import { rest, resting } from "@/lib/feedback";
import { installSteps, useInstall } from "@/lib/install";
import { useStudy } from "./store";

const AFTER_MS = 15_000;

/** Home only: this site can be an app on their phone or laptop. "Not now" keeps it away for two weeks. */
export function InstallCard() {
  const { pathname } = useLocation();
  const { platform, isInstalled, canPrompt, install } = useInstall();
  const { user } = useStudy();
  const [on, setOn] = useState(false);
  const may = !!user && pathname === "/today" && !isInstalled && (canPrompt || platform === "ios");

  useEffect(() => {
    if (!may || resting("install")) return setOn(false);
    const t = setTimeout(() => {
      setOn(true);
      track("install_prompt_shown", { platform });
    }, AFTER_MS);
    return () => clearTimeout(t);
  }, [may, platform]);
  if (!on || !may) return null;

  const close = () => {
    rest("install", 14);
    track("install_prompt_dismissed");
    setOn(false);
  };
  return (
    <aside className="st-remind st-install" aria-label="Install the app">
      <button type="button" className="st-remind-x" aria-label="Close" onClick={close}>
        <X aria-hidden="true" />
      </button>
      <div className="st-install-top">
        <img src="/icons/icon-192.png" alt="" width={44} height={44} />
        <div>
          <p className="st-row-t">Keep this on your home screen</p>
          <p className="st-small">
            {canPrompt
              ? "Opens like an app, full screen. Nothing to download from a store."
              : installSteps(platform).slice(1).join(" ")}
          </p>
        </div>
      </div>
      <div className="st-actions">
        {canPrompt && (
          <button
            type="button"
            className="st-btn"
            onClick={async () => {
              setOn(false);
              rest("install", 14);
              await install();
            }}
          >
            <Download aria-hidden="true" /> Install
          </button>
        )}
        <button type="button" className="st-link" onClick={close}>
          Not now
        </button>
      </div>
    </aside>
  );
}
