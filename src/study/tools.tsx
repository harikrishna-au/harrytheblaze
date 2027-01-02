import type { ReactNode } from "react";
import {
  AudioLines,
  Brain,
  BriefcaseBusiness,
  Code2,
  FileText,
  ListChecks,
  Mic,
  NotebookPen,
  Swords,
  Target,
  Terminal,
  Timer,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { GROUPS } from "@/components/dashboard/CognitiveGamesPage";
import { useActivityResults } from "@/hooks/useActivityResults";
import { useSeAccess } from "@/hooks/useSeAccess";
import { bestPercent } from "@/lib/activityResults";
import { GENERAL, roundSkills, type Company, type SkillId } from "@/lib/companies";
import { SE_PRICE } from "@/lib/sePremium";
import { COMMUNICATION_ROUND } from "@/lib/targetCompany";
import { FREE_IDS, FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { companyPool } from "@/pages/coding-questions/companySets";
import { SceneArt, SkillArt } from "./Art";
import type { IconName } from "./Icon3d";
import { openedTools } from "./opened";
import { FREE_SET_COUNT, SET_COUNT, setsFor } from "./sets";
import { opensCoding, useStudy } from "./store";

export interface Tool {
  to: string;
  name: string;
  what: string;
  icon: LucideIcon;
  /** Its drawing, for places with room for one. */
  art: IconName;
  /** How far along the student is, in their own numbers. Null when they have not tried it. */
  now: string | null;
  /** 0 to 1, for tools that can be finished. */
  share?: number;
  /** Shown instead of progress when it does not open for them yet. */
  lock?: string;
  /** The skills it is for. A company that tests none of them does not show it. */
  skills?: SkillId[];
  /** Made for one company only. */
  only?: string;
}
export interface Stage {
  id: string;
  name: string;
  why: string;
  tone: string;
  art: ReactNode;
  tools: Tool[];
}

const LAB_COUNT = 50;

/** Every tool in the order most students need them, with what this student has done in each. */
export function useStages(): Stage[] {
  const s = useStudy();
  const results = useActivityResults();
  const playbook = useSeAccess();
  const seen = openedTools();
  const hasPass = !!s.pass;
  const mock = s.mocks[s.company ?? GENERAL.id];

  const count = (n: number, total: number, word: string) => ({
    now: n > 0 ? `${n} of ${total} ${word}` : null,
    share: n / total,
  });
  /** The best result among some practices, as a percentage where there is one. */
  const best = (...prefixes: string[]) => {
    const tried = Object.keys(results).filter((k) =>
      prefixes.some((p) => k === p || k.startsWith(`${p}/`)),
    );
    if (!tried.length) return null;
    const top = Math.max(...tried.map((k) => bestPercent(results[k]) ?? -1));
    return top >= 0 ? `Best score ${top}%` : "Tried";
  };
  const opened = (to: string) => (seen.includes(to) ? "Opened" : null);
  const lock = hasPass ? undefined : "With a pass";
  const games = GROUPS.flatMap((g) => g.games);
  const setTotal = hasPass ? SET_COUNT : FREE_SET_COUNT;
  const scored = Object.keys(s.scores).length;
  const codingTotal = opensCoding(s) ? TOTAL_PROBLEMS : FREE_COUNT;

  return [
    {
      id: "learn",
      name: "Build the basics",
      why: "A little every day, until the common questions feel easy.",
      tone: "practice",
      art: <SceneArt scene="practice" />,
      tools: [
        {
          to: "/practice",
          name: "Practice sets",
          what: "Five questions at a time, every answer explained",
          icon: ListChecks,
          art: "sets",
          ...count(Math.min(Object.keys(s.sets).length, setTotal), setTotal, "sets"),
          // Scores from before sets were counted one by one still show.
          ...(!Object.keys(s.sets).length && scored
            ? { now: `Scores in ${scored} of 6 skills` }
            : {}),
        },
        {
          to: "/coding-questions",
          name: "Coding questions",
          what: "By topic, easy to hard",
          icon: Code2,
          art: "coding",
          skills: ["coding"],
          ...count(Math.min(s.solved.length, codingTotal), codingTotal, "solved"),
        },
        {
          to: "/everyday-india-coding",
          name: "Coding lab",
          what: "Write and run code right here",
          icon: Terminal,
          art: "lab",
          skills: ["coding"],
          ...count(Math.min(s.lab.length, LAB_COUNT), LAB_COUNT, "solved"),
        },
        {
          to: "/games",
          name: "Cognitive games",
          what: "Short timed games, as in the assessments",
          icon: Brain,
          art: "games",
          skills: ["cognitive"],
          ...count(games.filter((g) => results[g.path]).length, games.length, "played"),
        },
      ],
    },
    {
      id: "speak",
      name: "Say it out loud",
      why: "Knowing the answer is half of it. Saying it well is the other half.",
      tone: "interview",
      art: <SkillArt skill="interview" />,
      tools: [
        {
          to: "/ai-interview",
          name: "Mock interview",
          what: "Speak to an AI interviewer and see what to fix",
          icon: Mic,
          art: "mic",
          skills: ["interview"],
          now: best("/ai-interview", "/try/interview"),
        },
        {
          to: "/game/communication-patterns",
          name: "Speaking rounds",
          what: "Read, listen, repeat and write on the clock",
          icon: AudioLines,
          art: "speaking",
          skills: ["english"],
          now: best(
            "/game/communication",
            "/game/communication-p2",
            "/game/communication-capgemini",
            "/try/communication",
          ),
        },
      ],
    },
    {
      id: "test",
      name: "Test yourself",
      why: "Find the weak spots here, not on drive day.",
      tone: "progress",
      art: <SceneArt scene="progress" />,
      tools: [
        {
          to: s.company ? `/check?company=${s.company}` : "/check",
          name: "Readiness check",
          what: "10 questions across the rounds, 5 minutes",
          icon: Target,
          art: "check",
          now: s.ratings ? "Taken" : opened("/check"),
        },
        {
          to: `/mock/${s.company ?? GENERAL.id}`,
          name: "Timed mock",
          what: "Every written section against the clock, scored",
          icon: Timer,
          art: "mock",
          skills: ["aptitude", "reasoning", "english", "coding"],
          now: mock ? `${mock.right} of ${mock.total} last time` : null,
        },
        {
          to: "/mistakes",
          name: "Mistakes notebook",
          what: "Redo what you got wrong until it is right",
          icon: NotebookPen,
          art: "mistakes",
          now: s.missed.length
            ? `${s.missed.length} to put right`
            : Object.keys(s.sets).length
              ? "All put right"
              : null,
        },
        {
          to: "/playbook",
          name: "Infosys full mock",
          what: "54 questions against the clock",
          icon: Timer,
          art: "mock",
          only: "infosys",
          now: playbook.access ? "Yours" : null,
          lock: playbook.access || hasPass ? undefined : `₹${SE_PRICE}`,
        },
        {
          to: "/hackwithinfy",
          name: "HackWithInfy guide",
          what: "Syllabus, tips and past problems for the coding routes",
          icon: Trophy,
          art: "guide",
          only: "infosys",
          now: null,
        },
        {
          to: "/arena",
          name: "Compete with friends",
          what: "Solve one problem live, side by side",
          icon: Swords,
          art: "arena",
          skills: ["coding"],
          now: opened("/arena"),
        },
      ],
    },
    {
      id: "apply",
      name: "Get hired",
      why: "A resume that is ready, roles that fit, and someone who has done it.",
      tone: "companies",
      art: <SceneArt scene="companies" />,
      tools: [
        {
          to: "/hiring",
          name: "Jobs and match score",
          what: "Open roles, scored against your skills",
          icon: BriefcaseBusiness,
          art: "jobs",
          now: s.jobs.applied.length
            ? `${s.jobs.applied.length} applied`
            : s.jobs.saved.length
              ? `${s.jobs.saved.length} saved`
              : opened("/hiring"),
        },
        {
          to: "/forge",
          name: "Resume builder",
          what: "Upload yours, then improve it line by line",
          icon: FileText,
          art: "resume",
          now: opened("/forge"),
          lock,
        },
        {
          to: "/connect",
          name: "Talk to a senior",
          what: "A 1:1 call with someone already placed",
          icon: Users,
          art: "senior",
          now: opened("/connect"),
        },
      ],
    },
  ];
}

/** What one company needs, and nothing else. General sees every tool. */
export const belongsTo = (company: Company, t: Pick<Tool, "skills" | "only">) => {
  if (company.id === GENERAL.id) return true;
  if (t.only) return t.only === company.id;
  const tested = roundSkills(company);
  return !t.skills || t.skills.some((s) => tested.includes(s));
};

/** The tools for one company, pointed at its own material and counted in it. */
export function useCompanyTools(company: Company): Tool[] {
  const stages = useStages();
  const s = useStudy();
  const all = stages.flatMap((x) => x.tools).filter((t) => belongsTo(company, t));
  if (company.id === GENERAL.id) return all;
  const skills = roundSkills(company);
  const sets = skills.flatMap(setsFor).filter((x) => x.free || s.pass);
  const setsDone = sets.filter((x) => s.sets[x.id]).length;
  const picks = companyPool(company.id).filter(({ p }) => opensCoding(s) || FREE_IDS.has(p.id));
  const solved = picks.filter(({ p }) => s.solved.includes(p.id)).length;
  const open = s.pass ? "" : " free";
  return all.map((t) => {
    switch (t.to) {
      case "/practice":
        return {
          ...t,
          now: `${setsDone} of ${sets.length}${open} sets done`,
          share: setsDone / Math.max(1, sets.length),
        };
      case "/coding-questions":
        if (!picks.length) return t;
        return {
          ...t,
          to: `${t.to}?company=${company.id}`,
          now: `${solved} of ${picks.length}${open} picks solved`,
          share: solved / Math.max(1, picks.length),
        };
      case "/games":
        return { ...t, to: `${t.to}?company=${company.id}` };
      case "/game/communication-patterns":
        // Companies with a round of their own open it straight away. Without a pass it shows what is inside.
        return { ...t, to: COMMUNICATION_ROUND[company.id] ?? t.to };
      default:
        return t;
    }
  });
}
