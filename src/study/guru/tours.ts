import type { GuruMood } from "./Face";
import { lowerLabel, type GuruFacts } from "./facts";

/** One stop: a real part of a real page, and what it is for. */
export interface Stop {
  /** The page it is on. Left out for "explain this page", which stays where it is. */
  to?: string;
  /** First visible match wins. Nothing found: the card shows without a highlight, so a tour never gets stuck. */
  target?: string;
  title: string;
  body: string;
  mood?: GuruMood;
}
const g = (name: string) => `[data-guru="${name}"]`;

/** The walk through the whole site, in the order a student would use it. */
export function siteTour(f: GuruFacts): Stop[] {
  const company = f.company?.name ?? "your company";
  if (!f.signedIn || !f.ready)
    return [
      {
        to: "/companies",
        target: ".st-art-grid",
        title: "Start with your company",
        body: "Seven companies, each with the rounds students commonly report. Pick yours and everything else follows from it.",
        mood: "namaste",
      },
      {
        to: "/companies/accenture",
        target: ".st-map-wrap",
        title: "See the rounds in order",
        body: "What each round tests, and which skill to practise for it. This is the Accenture page.",
      },
      {
        to: "/coding-questions",
        target: ".st-coding-topics-wrap",
        title: "Coding, topic by topic",
        body: "Questions sorted from easy to hard. A good number are free, and your ticks are saved once you sign in.",
      },
      {
        to: "/ai",
        target: g("ai-first"),
        title: "Hear how you sound",
        body: "Answer one interview question out loud, free, and see what it missed.",
      },
      {
        to: "/hiring",
        target: g("job-search"),
        title: "Jobs open right now",
        body: "Fresher roles in one list. Search by role, company, skill or city.",
      },
      {
        to: "/companies",
        target: ".gu-launch, .gu-top, a[href='/guruji']",
        title: "Your turn",
        body: "Create a free account and I will turn your test date into one task a day.",
        mood: "happy",
      },
    ];
  const weak = f.weakest ?? "aptitude";
  return [
    {
      to: "/today",
      target: g("task"),
      title: "One step at a time",
      body: `Home always has one orange button: your next step for ${company}. Finish it and the next one opens. Three small steps make a day.`,
      mood: "namaste",
    },
    {
      to: "/today",
      target: g("stage"),
      title: "Where you are",
      body: "From applying to the result. Tap here when you have applied or finished the test, and my plan moves with you.",
    },
    {
      to: "/today",
      target: g("rounds"),
      title: `The ${company} rounds`,
      body: "In order, with how far you are. Tap one to practise what it needs most.",
    },
    {
      to: "/today",
      target: g("tools"),
      title: `Everything for ${company}`,
      body: "Every tool that fits this company, with where you are in each. To change or add a company, tap its name at the top.",
    },
    {
      to: "/plan",
      target: g("plan"),
      title: "The plan behind it",
      body: "Every day until your drive, with your weak skills more often. Finish the practice and the day ticks itself.",
    },
    {
      to: "/practice",
      target: g("skills"),
      title: "Only what counts",
      body: `The skills ${company} tests, heaviest first.`,
    },
    {
      to: `/practice/${weak}`,
      target: g("sets"),
      title: "Five questions at a time",
      body: `This is ${lowerLabel(weak)}, your best place to gain. Each answer is explained, and anything you miss goes to your mistakes notebook.`,
    },
    {
      to: "/coding-questions",
      target: ".st-coding-top",
      title: "Coding questions",
      body: "Sorted by topic, with the next one picked for you. Tick them off as you solve them.",
    },
    {
      to: "/ai",
      target: g("tools"),
      title: "Practise with AI",
      body: "Mock interviews, speaking rounds, your resume and job match. Each card says if it is free or needs a pass.",
    },
    {
      to: "/hiring",
      target: g("job-search"),
      title: "Jobs, when you are ready",
      body: "Every open role, scored against your skills. Filter by city, pay and type, and save the ones you like.",
    },
    {
      to: "/progress",
      target: g("stats"),
      title: "Watch it add up",
      body: "Your streak, sets, readiness and milestones. Open this when it feels like nothing is moving.",
    },
    ...(f.pass
      ? []
      : [
          {
            to: "/practice",
            target: g("full"),
            title: "What a pass adds",
            body: `The full rounds, all sets and AI interviews. ₹${f.prices.drive} for ${f.prices.driveDays} days, paid once. The free practice stays free, so take it when you want the real thing.`,
          },
        ]),
    {
      to: "/today",
      target: ".gu-launch, .gu-top, a[href='/guruji']",
      title: "I am always here",
      body: "Tap me on any page to ask a question, or to explain what you are looking at. Now, today’s task.",
      mood: "happy",
    },
  ];
}

const PAGES: Array<[RegExp, (f: GuruFacts) => Stop[]]> = [
  [
    /^\/today$/,
    () => [
      {
        target: g("desk"),
        title: "Your day at a glance",
        body: "Days left, where you are with this job, and the one step to do now.",
      },
      {
        target: g("rounds"),
        title: "The rounds",
        body: "Each round and how close you are. The orange number is the first one not ready yet.",
      },
      {
        target: g("tools"),
        title: "Every tool for this company",
        body: "Each one shows where you are with it. The others are under “Every tool”.",
      },
    ],
  ],
  [
    /^\/guruji$/,
    () => [
      {
        target: ".gp-top",
        title: "Ask me here",
        body: "What to do, how a company tests, where something is. I know your plan.",
      },
      {
        target: ".hm-rounds",
        title: "Today, with the reasons",
        body: "Each step says why it is there. Tap one to start it.",
      },
    ],
  ],
  [
    /^\/practice$/,
    () => [
      {
        target: g("quick"),
        title: "Three quick starts",
        body: "Your next set, your saved mistakes, and the readiness check.",
      },
      {
        target: g("skills"),
        title: "What your company tests",
        body: "Open a skill to see its sets, habits that help and where it comes up.",
      },
      {
        target: g("full"),
        title: "Full rounds",
        body: "Longer practice in the style of the real rounds. These come with a pass.",
      },
    ],
  ],
  [
    /^\/practice\/[a-z]+$/,
    () => [
      {
        target: g("sets"),
        title: "Practice sets",
        body: "Five questions each. The highlighted one is next. Sets with a lock come with a pass.",
      },
      {
        target: ".st-col-side .st-card",
        title: "Three habits",
        body: "Small things that raise your score faster than more questions do.",
      },
    ],
  ],
  [
    /^\/plan$/,
    () => [
      {
        target: g("plan"),
        title: "Today",
        body: "Do this one first. It ticks itself when you finish the practice, or you can tick it by hand.",
      },
      {
        target: ".st-timeline",
        title: "What comes next",
        body: "One skill a day, weak ones more often. Doing a day early is fine.",
      },
    ],
  ],
  [
    /^\/companies$/,
    () => [
      {
        target: ".st-art-grid",
        title: "Pick your company",
        body: "Each page has the reported rounds, what to practise first and tips for the day.",
      },
    ],
  ],
  [
    /^\/companies\/[a-z]+$/,
    () => [
      {
        target: ".st-map-wrap",
        title: "The rounds in order",
        body: "What each stage is reported to test. Campuses differ, so check your drive notice too.",
      },
      {
        target: ".st-col-side",
        title: "Made for this company",
        body: "Company-style practice, open jobs, tips and common questions.",
      },
    ],
  ],
  [
    /^\/coding-questions$/,
    () => [
      {
        target: ".st-coding-top",
        title: "Where you are",
        body: "What you have solved by difficulty, and the next question to try.",
      },
      {
        target: ".st-coding-tools",
        title: "Find a question",
        body: "Search, or filter by difficulty and solved. The company picks change the list for a drive.",
      },
      {
        target: ".st-coding-topics-wrap",
        title: "Topic by topic",
        body: "Work down a topic from easy to hard. Tick a question when you have solved it.",
      },
    ],
  ],
  [
    /^\/ai$/,
    () => [
      {
        target: g("ai-first"),
        title: "Start here",
        body: "One short try shows you how it works before anything longer.",
      },
      {
        target: g("tools"),
        title: "All the AI tools",
        body: "Every card says what you get and whether it is free.",
      },
    ],
  ],
  [
    /^\/progress$/,
    () => [
      {
        target: g("stats"),
        title: "The totals",
        body: "Days, streak, sets and coding questions so far.",
      },
      {
        target: g("rounds"),
        title: "Readiness",
        body: "The score comes from your check. The rounds move as you practise.",
      },
      {
        target: g("milestones"),
        title: "Milestones",
        body: "Small goals that fill up as you go. Pick one that is nearly full.",
      },
    ],
  ],
  [
    /^\/games$/,
    () => [
      {
        target: ".st-games",
        title: "Pick a game",
        body: "Modelled on your company’s round. Each one explains its rules before the clock starts.",
      },
    ],
  ],
  [
    /^\/hiring$/,
    () => [
      {
        target: g("job-profile"),
        title: "What you are matched on",
        body: "Your skills, plus any on your saved resume. Keep it honest and the scores mean something.",
      },
      {
        target: g("job-search"),
        title: "Search and filter",
        body: "Type a role, company, skill or city. The filters narrow it by match, pay, place and more.",
      },
      {
        target: ".jb-card",
        title: "One role",
        body: "The ring is your match out of 100. Open “Why” to see what counts, and which skills would raise it.",
      },
    ],
  ],
  [
    /^\/more$/,
    () => [
      {
        target: ".st-road-top",
        title: "How far you have come",
        body: "One bar for each tool, filled once you have tried it, and the one to open next.",
      },
      {
        target: ".st-stage",
        title: "The road",
        body: "Four stages, from the basics to applying. Each tool shows where you are with it.",
      },
    ],
  ],
];

/** What Guruji says about the page the student is on, or null when he only knows its name. */
export const pageTour = (path: string, f: GuruFacts): Stop[] | null =>
  PAGES.find(([re]) => re.test(path))?.[1](f) ?? null;
