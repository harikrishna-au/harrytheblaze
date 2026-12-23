import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { trackGooglePage } from "@/lib/google-tag";
import { trackMetaPageView } from "@/lib/meta-pixel";

/** Fires a Meta and a Google page view on every client-side route change (SPA). */
export function MetaPixelTracker() {
  const location = useLocation();

  useEffect(() => {
    trackMetaPageView();
    trackGooglePage();
  }, [location.pathname, location.search]);

  return null;
}
