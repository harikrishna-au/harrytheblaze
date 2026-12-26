import { useSyncExternalStore } from "react";
import { addDays, todayISO } from "@/lib/companies";

/** The pretend account and server for `npm run dev:ui`. The app itself runs its real code against this. */
export interface MockDb {
  user: { id: string; name: string; email: string; createdAt?: string } | null;
  /** What the arena server keeps for this student. */
  state: { plan: unknown; activity: Record<string, number> } | null;
  coding: string[];
  /** Bought the Infosys SE Playbook on its own. */
  playbook: boolean;
  /** Rows sent to the feedback table. */
  feedback: Record<string, unknown>[];
  /** Code editor questions: attempts and whether all tests passed. */
  lab: Record<string, { attempts: number; solved: boolean }>;
  /** Saved on the sign-in account: linked coding sites. */
  meta?: Record<string, unknown>;
  /** Their mobile number, as the server keeps it. */
  contact?: { phone: string | null; whatsapp: boolean; skips: number; skippedAt: string | null };
  /** What the resume builder saved. */
  resume?: unknown;
  /** When their Infy Pass ends. */
  infyUntil?: string | null;
  profile: { is_premium: boolean; plan_type: string; premium_expires_at: string | null } | null;
}

const KEY = "study_mock_db_v1";
const empty = (): MockDb => ({
  user: null,
  state: null,
  coding: [],
  playbook: false,
  lab: {},
  feedback: [],
  infyUntil: null,
  profile: null,
  meta: {},
  resume: null,
  contact: undefined,
});

let db: MockDb = (() => {
  try {
    return { ...empty(), ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return empty();
  }
})();
const listeners = new Set<() => void>();
export const getDb = () => db;
export function setDb(patch: Partial<MockDb>) {
  db = { ...db, ...patch };
  localStorage.setItem(KEY, JSON.stringify(db));
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useDb = () => useSyncExternalStore(subscribe, getDb);

export const signInAs = (name: string, email: string) =>
  setDb({
    ...empty(),
    user: { id: `user_${email}`, name, email, createdAt: new Date().toISOString() },
  });

const day = (n: number) => addDays(todayISO(), n);
const RESUME = {
  personal: {
    name: "Asha Rao",
    email: "asha@example.com",
    phone: "",
    linkedin: "linkedin.com/in/asha-example",
    github: "https://github.com/asha-example",
    portfolio: "",
    location: "Hyderabad",
  },
  education: [
    {
      degree: "B.Tech",
      branch: "Computer Science",
      institution: "Sample Institute of Technology",
      cgpa: "8.4",
      year: "2023 – 2027",
    },
  ],
  skills: {
    languages: ["Python", "Java", "SQL"],
    technical: ["React", "Spring Boot"],
    tools: ["Git", "Postman"],
    soft: [],
  },
  projects: [
    {
      name: "Attendance app",
      tech: "React, Firebase",
      link: "example.com/attendance",
      description:
        "Marks attendance by QR code for 200 students\nCut the time per class from 6 minutes to 1",
    },
    { name: "Bus tracker", tech: "Java, Maps", link: "", description: "Shows college buses live" },
  ],
  experience: [
    {
      company: "Northwind",
      role: "Web development intern",
      duration: "May – Jul 2026",
      description: "Built the order history page\nFixed 30 reported bugs",
    },
  ],
  certifications: [{ name: "Cloud basics", issuer: "Sample Academy", date: "2026" }],
  achievements: ["Second place, college hackathon 2026"],
};
const PLAN = () => ({
  company: "accenture",
  drive: day(18),
  start: day(-3),
  ratings: { aptitude: 3, reasoning: 3, english: 2, coding: 3, cognitive: 4, interview: 2 },
  done: [day(-3), day(-1)],
  scores: {
    cognitive: { right: 4, total: 5, at: day(-1) },
    english: { right: 2, total: 5, at: day(-3) },
    coding: { right: 3, total: 5, at: day(-2) },
  },
});
const ASHA = { id: "user_asha", name: "Asha Rao", email: "asha@example.com" };
const RETURNING = () => ({
  user: ASHA,
  state: { plan: PLAN(), activity: { [day(-3)]: 1, [day(-2)]: 2, [day(-1)]: 1 } },
  coding: ["arr-1", "arr-2"],
});

export const TEST_USERS: Record<
  string,
  { label: string; note: string; to: string; db: () => Partial<MockDb> }
> = {
  guest: {
    label: "Signed-out visitor",
    note: "Opens the landing page, signed out.",
    to: "/",
    db: () => ({}),
  },
  reel: {
    label: "Signed-out visitor from a reel",
    note: "Opens the Capgemini job a reel links to.",
    to: "/placement/sample-capgemini?utm_source=instagram&utm_campaign=test-reel",
    db: () => ({}),
  },
  fresh: {
    label: "Just signed up, nothing set",
    note: "Signed in as Asha Rao, ready for setup.",
    to: "/today",
    db: () => ({ user: ASHA }),
  },
  returning: {
    label: "Returning free student, 18 days left",
    note: "Accenture, 3 scores saved, no pass.",
    to: "/today",
    db: RETURNING,
  },
  infosys: {
    label: "Infosys student, 12 days left",
    note: "Preparing for Infosys, nothing bought yet.",
    to: "/today",
    db: () => ({
      ...RETURNING(),
      state: {
        plan: { ...PLAN(), company: "infosys", drive: day(12) },
        activity: { [day(-1)]: 1 },
      },
    }),
  },
  several: {
    label: "Capgemini student, three companies",
    note: "Applied, 9 days left, mistakes waiting, plus Infosys and a company they added.",
    to: "/today",
    db: () => ({
      ...RETURNING(),
      state: {
        plan: {
          ...PLAN(),
          company: "capgemini",
          drive: day(9),
          stage: "prepare",
          missed: ["q-1", "q-2"],
          own: [{ id: "own-northwind", name: "Northwind", rounds: ["aptitude", "interview"] }],
          profiles: {
            infosys: {
              drive: day(24),
              planStart: day(-1),
              planDone: [],
              diagnostic: null,
              stage: "apply",
            },
            "own-northwind": {
              drive: null,
              planStart: day(0),
              planDone: [],
              diagnostic: null,
              stage: null,
            },
          },
        },
        activity: { [day(-2)]: 1, [day(-1)]: 1 },
      },
    }),
  },
  member: {
    label: "Same student with a Drive Pass",
    note: "Accenture, with every paid round open.",
    to: "/today",
    db: () => ({
      ...RETURNING(),
      profile: { is_premium: true, plan_type: "drive", premium_expires_at: `${day(60)}T00:00:00Z` },
      meta: { codingProfiles: { leetcode: "asha_codes" } },
      resume: RESUME,
    }),
  },
};

/** Replaces everything on this device, so each test student starts clean. */
export function loadTestUser(id: string) {
  localStorage.clear();
  sessionStorage.clear();
  setDb({ ...empty(), ...TEST_USERS[id].db() });
  window.location.assign(TEST_USERS[id].to);
}
