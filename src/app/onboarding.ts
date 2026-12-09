import { useCallback, useMemo, useState } from "react";
import { useUser } from "@clerk/clerk-react";
import { COMPANIES } from "@/lib/companies";
import type { GroupId } from "./journey";

/**
 * First-run questions. Six, one per screen, mostly multiple choice, so nobody feels interrogated.
 * Answers are kept on the Clerk account (so they follow the student to any device) and mirrored on this device.
 */
export type QuestionKind = "single" | "multi" | "text";

export interface Option {
  id: string;
  label: string;
  group?: GroupId;
  short?: string;
  /** One line shown the moment it is picked. */ reaction?: string;
}
export type Layout = "stairs" | "cards" | "bubbles" | "track" | "bars" | "text";
export interface Stat {
  big: string;
  text: string;
  source: string;
}
export interface Question {
  id: "stage" | "worry" | "companies" | "timing" | "daily" | "note";
  title: string;
  /** The part of the title shown highlighted. */
  hl: string;
  help?: string;
  kind: QuestionKind;
  layout: Layout;
  options?: Option[];
  stat: Stat;
}

// Every figure below is quoted from a public report or the company's own announcement, with the source named under it.
export const QUESTIONS: Question[] = [
  {
    id: "stage",
    layout: "stairs",
    kind: "single",
    title: "Where do you stand right now?",
    hl: "stand",
    options: [
      {
        id: "second",
        label: "I'm in my 2nd year and want a head start",
        reaction: "Early start. That's a real edge.",
        group: "second-year",
      },
      {
        id: "third",
        label: "I'm in my 3rd year, aiming for internships",
        reaction: "Internship season is the time to build.",
        group: "third-year",
      },
      {
        id: "final",
        label: "I'm in my final year and drives are coming",
        reaction: "Final year. Every week counts now.",
        group: "final-year",
      },
      {
        id: "noncs",
        label: "I'm from a non-CS branch and want an IT job",
        reaction: "Plenty of companies hire from every branch.",
        group: "non-cs",
      },
      {
        id: "grad",
        label: "I've graduated and I'm still looking for a first job",
        reaction: "A plan beats a long job hunt.",
        group: "fresher-job-hunt",
      },
      {
        id: "working",
        label: "I'm working in IT and want to move up",
        reaction: "Good. Let's sharpen the move.",
        group: "working-fresher",
      },
      {
        id: "switch",
        label: "I'm switching careers or coming back after a break",
        reaction: "New chapter. We'll make it clear.",
        group: "switcher",
      },
    ],
    stat: {
      big: "56.35%",
      text: "of graduates tested in India were found employable, up from 54.81% the year before.",
      source: "India Skills Report 2026, Wheebox",
    },
  },
  {
    id: "worry",
    layout: "cards",
    kind: "single",
    title: "What worries you most about the rounds?",
    hl: "worries you most",
    options: [
      {
        id: "aptitude",
        label: "Aptitude and reasoning tests: I run out of time",
        reaction: "Speed can be trained. The games help.",
      },
      {
        id: "coding",
        label: "Coding rounds: I freeze on problems",
        reaction: "Easy problems first, then it clicks.",
      },
      {
        id: "speaking",
        label: "Speaking English in the communication round",
        reaction: "Fluency comes from reps, not talent.",
      },
      {
        id: "interview",
        label: "Interviews: I don't know what they'll ask",
        reaction: "We'll make the questions familiar.",
      },
      {
        id: "start",
        label: "I don't even know where to start",
        reaction: "That's exactly what your path is for.",
      },
      {
        id: "resume",
        label: "My resume isn't getting me shortlisted",
        reaction: "One clean page changes your callbacks.",
      },
    ],
    stat: {
      big: "70.15%",
      text: "of B.E. and B.Tech graduates were found employable, and 80% of Computer Science graduates.",
      source: "India Skills Report 2026, as reported by Careers360",
    },
  },
  {
    id: "companies",
    layout: "bubbles",
    kind: "multi",
    title: "Which companies are you aiming for?",
    hl: "aiming for",
    help: "Pick as many as you like.",
    options: [
      ...COMPANIES.map((c) => ({ id: c.id, label: c.name })),
      { id: "unsure", label: "Not sure yet" },
    ],
    stat: {
      big: "42,000",
      text: "freshers is the number TCS said it planned to hire in FY26. Infosys kept a target of 20,000.",
      source:
        "Company announcements, as reported by Business Standard and Analytics India Magazine",
    },
  },
  {
    id: "timing",
    layout: "track",
    kind: "single",
    title: "When is your first drive or test?",
    hl: "first drive or test",
    options: [
      {
        id: "2w",
        label: "In the next two weeks",
        reaction: "Two weeks. Sprint mode.",
        short: "2 weeks",
      },
      {
        id: "1m",
        label: "Within a month",
        reaction: "A month gives a plan real shape.",
        short: "1 month",
      },
      {
        id: "3m",
        label: "In one to three months",
        reaction: "Plenty of runway. Build the base first.",
        short: "1 to 3 months",
      },
      {
        id: "later",
        label: "More than three months away",
        reaction: "Early is good. Consistency wins.",
        short: "3+ months",
      },
      {
        id: "none",
        label: "I don't have a date yet",
        reaction: "No date needed. Start with the daily habit.",
        short: "No date",
      },
    ],
    stat: {
      big: "+1.5 pts",
      text: "is how much graduate employability rose in one year, so more students clear the bar every year.",
      source: "India Skills Report 2026 (56.35%) vs 2025 (54.81%)",
    },
  },
  {
    id: "daily",
    layout: "bars",
    kind: "single",
    title: "How much time can you give each day?",
    hl: "each day",
    options: [
      {
        id: "20",
        label: "About 20 minutes",
        reaction: "Twenty minutes a day adds up fast.",
        short: "20 min",
      },
      { id: "60", label: "About an hour", reaction: "An hour is a serious pace.", short: "1 hour" },
      {
        id: "120",
        label: "Two hours or more",
        reaction: "Two hours. We'll keep it varied.",
        short: "2 hours+",
      },
      {
        id: "vary",
        label: "It changes from day to day",
        reaction: "Flexible days work too.",
        short: "It varies",
      },
    ],
    stat: {
      big: "20 min",
      text: "is how long each day of a you’re selected plan is sized to, so a busy day never breaks the streak.",
      source: "you’re selected daily plans",
    },
  },
  {
    id: "note",
    layout: "text",
    kind: "text",
    title: "Anything else we should know?",
    hl: "else",
    help: "Optional. A line is plenty.",
    stat: {
      big: "55.1%",
      text: "of graduates assessed scored as employable on communication skills, so there is room to stand out.",
      source: "Mettl Graduate Skills Index 2025, as reported",
    },
  },
];

export interface Answers {
  stage?: string;
  worry?: string;
  companies?: string[];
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
  const [bump, setBump] = useState(0);
  // Read synchronously, so a returning student never sees a flash of "please fill this in".
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const local = useMemo(() => (user ? readLocal(user.id) : null), [user?.id, bump]);

  const meta = (user?.unsafeMetadata as { onboarding?: Saved } | undefined)?.onboarding;
  const done = !!(meta?.done || local?.done);

  const save = useCallback(
    async (answers: Answers) => {
      if (!user) return;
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

/** What to do first, from the answers: three links, no more. */
export interface Step {
  label: string;
  why: string;
  to: string;
}
export function firstSteps(a: Answers, isPremium = false): Step[] {
  const out: Step[] = [];
  const byWorry: Record<string, Step> = {
    aptitude: {
      label: "Play the cognitive games",
      why: "Timed games build the speed that aptitude rounds reward.",
      to: "/games",
    },
    coding: {
      label: "Solve an Everyday India problem",
      why: "Start with a guided problem in the free coding set.",
      to: "/everyday-india-coding",
    },
    speaking: {
      label: "Try the communication tests",
      why: "Read aloud and answer on the clock. Fluency comes from reps.",
      to: "/game/communication-patterns",
    },
    interview: isPremium
      ? {
          label: "Do a mock interview",
          why: "Answer an AI interviewer out loud and see how you score.",
          to: "/ai-interview",
        }
      : {
          label: "Practise speaking answers",
          why: "Build confidence with the free communication patterns.",
          to: "/game/communication-patterns",
        },
    start: {
      label: "Open your path",
      why: "A step-by-step route for exactly where you are.",
      to: "/path",
    },
    resume: isPremium
      ? { label: "Build your resume", why: "Make a clean one-page PDF.", to: "/forge" }
      : {
          label: "Complete your profile",
          why: "Add your skills and goals before building a resume.",
          to: "/profile",
        },
  };
  if (a.worry && byWorry[a.worry]) out.push(byWorry[a.worry]);
  if (a.timing === "2w" || a.timing === "1m" || a.timing === "3m") {
    out.push({
      label: "Set your drive date",
      why: "Get a readiness check and a day-by-day plan to the date.",
      to: "/plan",
    });
  } else {
    out.push({
      label: "Solve today's problem",
      why: "One problem a day keeps the habit and the streak going.",
      to: "/today",
    });
  }
  const c = a.companies?.find((x) => x !== "unsure");
  const company = c ? COMPANIES.find((x) => x.id === c) : undefined;
  out.push(
    company
      ? {
          label: `Read the ${company.name} page`,
          why: "What each round tests, in the order it happens.",
          to: `/companies/${company.id}`,
        }
      : {
          label: "Pick your company",
          why: "See what each company tests and how to prepare.",
          to: "/companies",
        },
  );
  const seen = new Set<string>();
  return out.filter((s) => (seen.has(s.to) ? false : (seen.add(s.to), true))).slice(0, 3);
}
