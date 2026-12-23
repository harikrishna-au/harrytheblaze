import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** A link to another page opens it at the top. Back, forward and #section links keep their place. */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => {
    if (type !== "POP" && !hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
