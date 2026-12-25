import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@clerk/clerk-react";
import type { Contact } from "../../supabase/functions/_shared/contact";

/**
 * The student's mobile number, kept by the `student-contact` function. Until that function has answered,
 * nothing asks for a number: a box that cannot save would lose what they typed.
 */
export type ContactState = "waiting" | "failed" | Contact;

let state: ContactState = "waiting";
/** Whose number is held here, so another account on this device never sees it. */
let owner: string | null = null;
const listeners = new Set<() => void>();
const set = (next: ContactState) => {
  state = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

const URL_ = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/student-contact`;
type GetToken = () => Promise<string | null>;

async function call(getToken: GetToken, body: Record<string, unknown>): Promise<Contact> {
  const token = await getToken();
  if (!token) throw new Error("Please sign in again.");
  let res: Response;
  try {
    res = await fetch(URL_, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not save it. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.contact) throw new Error(data.error || "Could not save it. Try again.");
  return data.contact as Contact;
}

export type ContactSource = "setup" | "home" | "profile";

export function useContact() {
  const { userId, getToken } = useAuth();
  const now = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (!userId || owner === userId) return;
    owner = userId;
    set("waiting");
    call(getToken, { action: "get" })
      .then((c) => owner === userId && set(c))
      .catch(() => owner === userId && set("failed"));
  }, [userId, getToken]);

  const change = async (body: Record<string, unknown>) => {
    const mine = userId;
    const next = await call(getToken, body);
    if (owner === mine) set(next);
  };
  return {
    contact: owner && owner === userId ? now : ("waiting" as const),
    save: (d: { phone: string; whatsapp: boolean }, from: ContactSource) =>
      change({ action: "save", ...d, from }),
    whatsapp: (on: boolean) => change({ action: "whatsapp", on }),
    skip: () => change({ action: "skip" }),
    remove: () => change({ action: "remove" }),
  };
}
