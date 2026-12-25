import { lazy, Suspense, useEffect, useState, type ComponentProps } from "react";

const PaymentPopup = lazy(() => import("@/components/PaymentPopup"));

/**
 * The payment popup, downloaded the first time it opens. For components that are on every page: importing
 * the popup directly there would put it in every visitor's first download.
 */
export default function LazyPaymentPopup(props: ComponentProps<typeof PaymentPopup>) {
  const [opened, setOpened] = useState(props.isOpen);
  useEffect(() => {
    if (props.isOpen) setOpened(true);
  }, [props.isOpen]);
  // Stays mounted after closing, so a payment still in progress keeps its callbacks.
  if (!opened && !props.isOpen) return null;
  return (
    <Suspense fallback={null}>
      <PaymentPopup {...props} />
    </Suspense>
  );
}
