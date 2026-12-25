import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { OPEN_SUPPORT_EVENT } from "@/lib/support";

const CustomerSupport = lazy(() => import("@/components/CustomerSupport"));

/**
 * The support form, downloaded the first time someone asks for it. It brings an animation library with it,
 * which no visitor should wait for on the way to a job page.
 */
export default function LazySupport() {
  const asked = useRef<Event | null>(null);
  const [wanted, setWanted] = useState(false);
  useEffect(() => {
    if (wanted) return;
    const first = (e: Event) => {
      asked.current = e;
      setWanted(true);
    };
    window.addEventListener(OPEN_SUPPORT_EVENT, first);
    return () => window.removeEventListener(OPEN_SUPPORT_EVENT, first);
  }, [wanted]);
  // It is listening now, so pass on the request that loaded it.
  const ready = useCallback(() => {
    const e = asked.current as CustomEvent | null;
    asked.current = null;
    if (e) window.dispatchEvent(new CustomEvent(OPEN_SUPPORT_EVENT, { detail: e.detail }));
  }, []);
  if (!wanted) return null;
  return (
    <Suspense fallback={null}>
      <CustomerSupport onReady={ready} />
    </Suspense>
  );
}
