/** Opens the global support widget (CustomerSupport), optionally on a topic with a payment ID filled in. */
export const OPEN_SUPPORT_EVENT = "hb:open-support";

export function openSupport(category?: string, paymentRef?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_SUPPORT_EVENT, { detail: { category, paymentRef } }));
}
