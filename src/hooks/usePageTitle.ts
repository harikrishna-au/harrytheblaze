import { useEffect } from "react";

/** Gives an app screen its own browser-tab title, for screens that do not render <SEO>. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | you’re selected`;
  }, [title]);
}
