import { useCallback, useState } from "react";
import { useUser } from "@clerk/clerk-react";
import { COMPANIES } from "@/lib/companies";
import type { Goal } from "@/lib/intent";

/**
 * First-run questions: two at most, and only the ones the student's link did not already answer.
 * Answers are kept on the Clerk account (so they follow the student to any device) and mirrored on this device.
 */
export interface Option {
  id: string;
  label: string;
}
export interface Question {
  id: "goal" | "company";
  title: string;
  /** The part of the title shown highlighted. */
  hl: string;
  help?: string;
  options: Option[];
}

export const QUESTIONS: Question[] = [
  {
    id: "goal",
    title: "What are you here for?",
    hl: "here for",
    options: [
      { id: "placements", label: "Prepare for placements" },
      { id: "jobs", label: "Find a job" },
      { id: "coding", label: "Practise coding" },
      { id: "interviews", label: "Prepare for interviews" },
      { id: "resume", label: "Build a resume" },
      { id: "explore", label: "Explore everything" },
    ],
  },
  {
    id: "company",
    title: "Which company are you targeting?",
    hl: "company",
    help: "You can change this anytime from Today.",
    options: [
      ...COMPANIES.map((c) => ({ id: c.id, label: c.name })),
      { id: "unsure", label: "I haven't decided yet" },
    ],
  },
];

export interface Answers {
  goal?: Goal;
  companies?: string[];
  // Asked before December 2026. Kept because the coaches still read them.
  stage?: string;
  worry?: string;
  timing?: string;
  daily?: string;
  note?: string;
}

interface Saved {
  v: 1;
  done: boolean;
  at: string;
  answers: Answers;
}
const localKey = (uid: string) => `htb_onboarding_v1:${uid}`;
const SKIP_KEY = "htb_ob_skip";

const readLocal = (uid: string): Saved | null => {
  try {
    const raw = localStorage.getItem(localKey(uid));
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
};

export function useOnboarding() {
  const { user, isLoaded, isSignedIn } = useUser();
  const [, setBump] = useState(0);
  // Read synchronously, so a returning student never sees a flash of "please fill this in".
  const local = user ? readLocal(user.id) : null;

  const meta = (user?.unsafeMetadata as { onboarding?: Saved } | undefined)?.onboarding;
  const done = !!(meta?.done || local?.done);

  /** Adds to what is already saved, so changing one answer never loses the others. */
  const save = useCallback(
    async (patch: Answers) => {
      if (!user) return;
      const before = (user.unsafeMetadata as { onboarding?: Saved } | undefined)?.onboarding;
      const answers = { ...(before ?? readLocal(user.id))?.answers, ...patch };
      const value: Saved = { v: 1, done: true, at: new Date().toISOString(), answers };
      try {
        localStorage.setItem(localKey(user.id), JSON.stringify(value));
      } catch {
        /* this device only */
      }
      setBump((n) => n + 1);
      try {
        await user.update({
          unsafeMetadata: { ...(user.unsafeMetadata ?? {}), onboarding: value },
        });
      } catch {
        /* the device copy still counts */
      }
    },
    [user],
  );

  return {
    loaded: isLoaded,
    signedIn: !!isSignedIn,
    done,
    answers: (meta?.answers ?? local?.answers) as Answers | undefined,
    save,
  };
}

export const skipOnboardingThisSession = () => {
  try {
    sessionStorage.setItem(SKIP_KEY, "1");
  } catch {
    /* ignore */
  }
};
export const onboardingSkipped = () => {
  try {
    return sessionStorage.getItem(SKIP_KEY) === "1";
  } catch {
    return false;
  }
};
