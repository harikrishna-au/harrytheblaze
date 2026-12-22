import {
  BookOpen,
  Brain,
  Briefcase,
  BriefcaseBusiness,
  Megaphone,
  Swords,
  Compass,
  Dumbbell,
  GraduationCap,
  Headset,
  LayoutGrid,
  Building2,
  CalendarCheck,
  Code2,
  FileText,
  Footprints,
  Home,
  MessageCircle,
  MessagesSquare,
  Mic,
  ScrollText,
  Target,
  Terminal,
  Timer,
  UserRound,
  Users,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { COMPANIES } from "@/lib/companies";
import { CODING_TOPICS } from "@/pages/coding-questions/data";

/**
 * One map of the whole app, grouped by what the student is trying to do.
 * The sidebar, the mobile sheet and the search box all read from here, so a screen only has to be added once.
 */
export interface Dest {
  to: string;
  label: string;
  /** One line that says what you get there. Shown under the label in search and the mobile menu. */
  hint: string;
  icon: LucideIcon;
  /** Optional short pill shown next to flagship destinations in the sidebar and menu. */
  badge?: string;
  /** Other path prefixes that belong to this destination (for the "you are here" highlight). */
  match?: string[];
  /** Extra words people might type. */
  words?: string;
}
export interface Section {
  id: string;
  label: string;
  /** Section mark. Kept separate from item icons so a header never repeats the first link. */
  icon: LucideIcon;
  items: Dest[];
}

export const SECTIONS: Section[] = [
  {
    id: "start",
    label: "Start here",
    icon: Compass,
    items: [
      {
        to: "/dashboard",
        label: "All tools",
        hint: "Every tool in one place, by section",
        icon: LayoutGrid,
        words: "home overview dashboard everything menu",
      },
      {
        to: "/today",
        label: "Today",
        hint: "Your problem for the day and your streak",
        icon: Home,
        words: "home daily streak",
      },
      {
        to: "/profile",
        label: "My profile",
        hint: "Your streak, questions, games and arena rating in one place",
        icon: UserRound,
        words: "account me stats progress rating",
      },
      {
        to: "/path",
        label: "My path",
        hint: "Step-by-step route for where you are right now",
        icon: Footprints,
        words: "roadmap guide steps start",
      },
    ],
  },
  {
    id: "practice",
    label: "Practice",
    icon: Dumbbell,
    items: [
      {
        to: "/everyday-india-coding",
        label: "Everyday India 50",
        hint: "50 real-world coding challenges with a built-in editor",
        icon: Terminal,
        badge: "IDE",
        match: ["/everyday-india-coding"],
        words: "everyday india 50 practice ide judge0 run code editor interactive",
      },
      {
        to: "/coding-questions",
        label: "Coding problems",
        hint: "Every topic, easy to hard, with progress",
        icon: Code2,
        words: "dsa arrays strings dp trees leetcode",
      },
      {
        to: "/arena",
        label: "Code arena",
        hint: "Solve live with a friend or race a stranger",
        icon: Swords,
        match: ["/arena"],
        words: "duel 1v1 pair battle compete collaborate friend live",
      },
      {
        to: "/games",
        label: "Cognitive games",
        hint: "Timed games used in company assessments",
        icon: Brain,
        match: ["/game", "/accenture"],
        words: "puzzle matrix balloon maze sudoku memory aptitude",
      },
      {
        to: "/game/communication-patterns",
        label: "Communication tests",
        hint: "Read aloud, listen and answer on the clock",
        icon: Mic,
        words: "speaking english voice fluency",
      },
      {
        to: "/infosys-se/mock",
        label: "Mock tests",
        hint: "Full timed practice test",
        icon: Timer,
        match: ["/infosys-se", "/infosys-sp-dse", "/hackwithinfy"],
        words: "infosys exam hackwithinfy",
      },
    ],
  },
  {
    id: "prepare",
    label: "Prepare for a company",
    icon: Briefcase,
    items: [
      {
        to: "/companies",
        label: "Companies",
        hint: "What each company tests and how to prepare",
        icon: Building2,
        words: "tcs infosys wipro accenture cognizant process rounds",
      },
      {
        to: "/coaches",
        label: "AI coaches",
        hint: "Guruji plans today, Buddy picks you up after a drive, Captain shows where to aim",
        icon: Sparkles,
        words: "ai coach guruji buddy captain recovery rejected failed opportunity aim",
      },
      {
        to: "/plan",
        label: "Study plan",
        hint: "A day-by-day plan to your drive date",
        icon: CalendarCheck,
        match: ["/placement"],
        words: "schedule calendar drive date",
      },
      {
        to: "/forge",
        label: "Resume builder",
        hint: "Build a resume that gets shortlisted",
        icon: FileText,
        words: "cv resume forge",
      },
    ],
  },
  {
    id: "jobs",
    label: "Jobs",
    icon: BriefcaseBusiness,
    items: [
      {
        to: "/hiring",
        label: "Now hiring",
        hint: "Every fresher role that is open right now",
        icon: Megaphone,
        badge: "Live",
        match: ["/placement"],
        words: "jobs openings hiring vacancies current active roles apply drive off campus",
      },
      {
        to: "/radar",
        label: "Job match",
        hint: "Find openings that fit your skills",
        icon: Target,
        words: "jobs openings apply radar match skills",
      },
    ],
  },
  {
    id: "interview",
    label: "Interview",
    icon: Headset,
    items: [
      {
        to: "/ai-interview",
        label: "AI interview",
        hint: "Mock interview with instant feedback",
        icon: MessagesSquare,
        words: "hr technical mock practice",
      },
      {
        to: "/connect",
        label: "Talk to a senior",
        hint: "Book a 1:1 with someone already placed",
        icon: Users,
        match: ["/placed-guru"],
        words: "mentor guidance placed guru connect",
      },
    ],
  },
  {
    id: "learn",
    label: "Learn",
    icon: GraduationCap,
    items: [
      {
        to: "/blog",
        label: "Blog",
        hint: "Guides and experiences from students",
        icon: BookOpen,
        words: "articles experience read",
      },
    ],
  },
];

export const ALL: Dest[] = SECTIONS.flatMap((s) => s.items);
/** Bottom bar on phones: the four things used every day. The rest is under More. */
export const TAB_PATHS = ["/today", "/coding-questions", "/games", "/companies"];

const under = (p: string, to: string) => p === to || p.startsWith(`${to}/`);

/** The destination the current path belongs to: the longest matching prefix wins. */
export function currentDest(pathname: string): Dest | undefined {
  let best: { d: Dest; len: number } | undefined;
  for (const d of ALL) {
    for (const prefix of [d.to, ...(d.match ?? [])]) {
      if (under(pathname, prefix) && (!best || prefix.length > best.len))
        best = { d, len: prefix.length };
    }
  }
  return best?.d;
}

export interface Hit {
  key: string;
  to: string;
  label: string;
  hint: string;
  group: string;
  icon: LucideIcon;
}

const GAMES: Array<[string, string]> = [
  ["Matrix Flow", "/game/matrix"],
  ["Balloon Math", "/game/balloon"],
  ["Hidden Maze", "/game/hidden-maze"],
  ["Geo-Sudo", "/game/geo-sudo"],
  ["Grid Challenge", "/game/grid-challenge"],
  ["Motion Challenge", "/game/motion"],
  ["Switch Challenge", "/game/switch"],
  ["Digit Challenge", "/game/digit"],
  ["BART", "/game/bart"],
  ["Mapping Challenge", "/game/swith"],
  ["Dual Task Challenge", "/game/dual-task"],
  ["Inductive Challenge", "/game/inductive"],
];

const INDEX: Hit[] = [
  ...ALL.map((d) => ({
    key: d.to,
    to: d.to,
    label: d.label,
    hint: d.hint,
    group: "Go to",
    icon: d.icon,
    words: d.words ?? "",
  })),
  ...GAMES.map(([name, to]) => ({
    key: to,
    to,
    label: name,
    hint: "Cognitive game",
    group: "Games",
    icon: Brain,
    words: "game",
  })),
  ...COMPANIES.map((c) => ({
    key: `c-${c.id}`,
    to: `/companies/${c.id}`,
    label: c.name,
    hint: "Rounds, roles and tips",
    group: "Companies",
    icon: Building2,
    words: c.roles.join(" "),
  })),
  ...CODING_TOPICS.map((t) => ({
    key: `t-${t.id}`,
    to: `/coding-questions?q=${encodeURIComponent(t.title)}`,
    label: `${t.title} problems`,
    hint: `${t.problems.length} problems`,
    group: "Problem topics",
    icon: Code2,
    words: t.title,
  })),
  {
    key: "personalise",
    to: "/welcome",
    label: "Personalise your plan",
    hint: "Answer the six questions again for a fresh plan",
    group: "Go to",
    icon: Compass,
    words: "onboarding questions setup redo retake quiz start over",
  },
  {
    key: "faq-help",
    to: "/about",
    label: "About us",
    hint: "Who runs this and why",
    group: "Go to",
    icon: ScrollText,
    words: "contact team",
  },
  {
    key: "faq-support",
    to: "/refund",
    label: "Refunds and billing",
    hint: "Refund policy",
    group: "Go to",
    icon: MessageCircle,
    words: "payment premium price cancel",
  },
].map(({ words, ...h }: Hit & { words?: string }) =>
  Object.assign(h, { _hay: `${h.label} ${h.hint} ${words ?? ""}`.toLowerCase() }),
);

type Indexed = Hit & { _hay: string };

/** Words must all appear somewhere; label matches rank first, and earlier in the label ranks higher. */
export function search(query: string, limit = 8): Hit[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const scored: Array<{ h: Indexed; s: number }> = [];
  for (const h of INDEX as Indexed[]) {
    if (!terms.every((t) => h._hay.includes(t))) continue;
    const label = h.label.toLowerCase();
    const at = label.indexOf(terms[0]);
    scored.push({ h, s: (at === 0 ? 0 : at > 0 ? 1 : 2) * 10 + label.length / 100 });
  }
  return scored
    .sort((a, b) => a.s - b.s)
    .slice(0, limit)
    .map((x) => x.h);
}
