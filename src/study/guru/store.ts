import { useSyncExternalStore } from "react";
import type { GuruAction } from "./brain";
import type { GuruMood } from "./Face";
import type { Stop } from "./tours";

export interface Message {
  id: number;
  who: "me" | "guru";
  text: string;
  actions?: GuruAction[];
  /** Written by AI, not by the site's own rules. */
  ai?: boolean;
}
export interface GuruState {
  open: boolean;
  messages: Message[];
  thinking: boolean;
  /** A question typed on a page. The chat asks it as soon as it opens. */
  pending: string | null;
  /** What he is doing in his corner, and the line beside him. `n` replays a move he just made. */
  act: { mood: GuruMood; loop: boolean; n: number };
  tip: string | null;
  tour: { kind: "site" | "page"; stops: Stop[]; at: number } | null;
}

/** Lives outside the page tree, so the chat and a tour carry on from one screen to the next. */
const TOUR = "gu_tour_v1";
const SEEN = "gu_toured_v1";
const readTour = (): GuruState["tour"] => {
  try {
    const t = JSON.parse(sessionStorage.getItem(TOUR) ?? "null") as GuruState["tour"];
    return t && Array.isArray(t.stops) && t.stops[t.at] ? t : null;
  } catch {
    return null;
  }
};

let state: GuruState = {
  open: false,
  messages: [],
  thinking: false,
  pending: null,
  act: { mood: "idle", loop: false, n: 0 },
  tip: null,
  tour: readTour(),
};
const listeners = new Set<() => void>();
export const getGuru = () => state;
export const setGuru = (patch: Partial<GuruState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useGuru = () => useSyncExternalStore(subscribe, getGuru);

let id = 0;
export const say = (m: Omit<Message, "id">) =>
  setGuru({ messages: [...state.messages, { ...m, id: ++id }].slice(-40) });

export function setTour(tour: GuruState["tour"]) {
  try {
    if (tour) sessionStorage.setItem(TOUR, JSON.stringify(tour));
    else sessionStorage.removeItem(TOUR);
  } catch {
    /* it just does not survive a refresh */
  }
  setGuru({ tour });
}

export const tourSeen = () => {
  try {
    return localStorage.getItem(SEEN) === "1";
  } catch {
    return true;
  }
};
export const markTourSeen = () => {
  try {
    localStorage.setItem(SEEN, "1");
  } catch {
    /* asked again next time */
  }
  setGuru({});
};
