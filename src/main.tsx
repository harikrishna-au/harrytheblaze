// Polyfill for requestIdleCallback
if (!window.requestIdleCallback) {
  window.requestIdleCallback = function (cb: IdleRequestCallback) {
    const start = Date.now();
    return window.setTimeout(function () {
      cb({
        didTimeout: false,
        timeRemaining: function () {
          return Math.max(0, 50 - (Date.now() - start));
        },
      });
    }, 1);
  };
}

if (!window.cancelIdleCallback) {
  window.cancelIdleCallback = function (id: number) {
    clearTimeout(id);
  };
}

import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import "./index.css";
import "./theme.css";

import { HelmetProvider } from "react-helmet-async";
import { registerServiceWorker } from "./lib/pwa";
import { reloadOnStaleBuild } from "./lib/staleBuild";
import "./lib/install"; // captures the browser's install prompt as early as possible
import { initConsentedTrackers } from "./lib/consent";

reloadOnStaleBuild();
initConsentedTrackers(); // loads third-party trackers only if the visitor already accepted

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </HelmetProvider>,
);

registerServiceWorker();
