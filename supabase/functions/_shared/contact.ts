// A student's mobile number: what counts as one, and when we may ask for it.
// The site and the student-contact function both use this file, so they always agree.

/**
 * What the number is for, shown beside the box, and the separate, optional tick for WhatsApp. The exact words
 * are saved with the number. Using it for anything else means asking again.
 */
export const NUMBER_NOTICE =
  "To keep your account safe: we will use it for sign-in codes later. Never given to recruiters or advertisers.";
export const WHATSAPP_CONSENT =
  "Also send me reminders about my test and practice on WhatsApp. I can stop any time.";

export interface Contact {
  /** +91 and ten digits, or null when they have not given one. */
  phone: string | null;
  /** They ticked the box for WhatsApp reminders. */
  whatsapp: boolean;
  /** How often they have said "Not now". */
  skips: number;
  skippedAt: string | null;
}

/** An Indian mobile number as +91XXXXXXXXXX, from however it was typed. Null when it is not one. */
export function toMobile(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 30 || /[^\d\s()+.-]/.test(input)) return null;
  let digits = input.replace(/\D/g, "");
  if (digits.length === 14 && digits.startsWith("0091")) digits = digits.slice(4);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  // Ten of the same digit is somebody getting past the box.
  if (/^(\d)\1{9}$/.test(digits)) return null;
  return `+91${digits}`;
}

/** +91 98••• ••210: enough to recognise their own number, not enough to copy it off a screen. */
export const maskMobile = (phone: string) =>
  `+91 ${phone.slice(3, 5)}••• ••${phone.slice(-3)}`;

const AGAIN_AFTER_DAYS = 14;
/** Ask once, once more two weeks after "Not now", then never by ourselves. */
export function mayAsk(c: Contact, now: Date = new Date()): boolean {
  if (c.phone || c.skips >= 2) return false;
  if (c.skips === 0) return true;
  const since = c.skippedAt ? now.getTime() - new Date(c.skippedAt).getTime() : 0;
  return since >= AGAIN_AFTER_DAYS * 86_400_000;
}
