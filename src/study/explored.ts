import { GENERAL, roundSkills, type Company, type SkillId } from "@/lib/companies";

/**
 * How much of the site a student has used: time with a page in view, and which parts they have opened.
 * Only decides when to ask for feedback (feedbackDue.ts). Kept on this device only, for one account at a time.
 */
interface Part {
  id: string;
  paths: string[];
  /** As in tools.tsx: a company that tests none of these does not show it. */
  skills?: SkillId[];
  only?: string;
  needsPass?: boolean;
}
/** The tools in tools.tsx, without their questions: this file is in the first download. First match wins. */
const PARTS: Part[] = [
  { id: "practice", paths: ["/practice"] },
  { id: "coding", paths: ["/coding-questions"], skills: ["coding"] },
  { id: "lab", paths: ["/everyday-india-coding"], skills: ["coding"] },
  {
    id: "speaking",
    paths: [
      "/game/communication",
      "/game/communication-p2",
      "/game/communication-capgemini",
      "/game/communication-patterns",
    ],
    skills: ["english"],
  },
  { id: "games", paths: ["/games", "/game"], skills: ["cognitive"] },
  { id: "interview", paths: ["/ai-interview"], skills: ["interview"] },
  { id: "check", paths: ["/check"] },
  { id: "mock", paths: ["/mock"], skills: ["aptitude", "reasoning", "english", "coding"] },
  { id: "mistakes", paths: ["/mistakes"] },
  { id: "hackwithinfy", paths: ["/hackwithinfy"], only: "infosys" },
  { id: "arena", paths: ["/arena"], skills: ["coding"] },
  { id: "jobs", paths: ["/hiring"] },
  { id: "resume", paths: ["/forge"], needsPass: true },
  { id: "senior", paths: ["/connect"] },
];

export const partOf = (pathname: string) =>
  PARTS.find((x) => x.paths.some((p) => pathname === p || pathname.startsWith(`${p}/`)))?.id;

/** 0 to 1: the parts they opened, out of the parts that are open to them. */
export function exploredShare(opened: string[], company: Company | undefined, hasPass: boolean) {
  const all = !company || company.id === GENERAL.id;
  const tested = company ? roundSkills(company) : [];
  const theirs = PARTS.filter(
    (x) =>
      (!x.needsPass || hasPass) &&
      (all ||
        ((!x.only || x.only === company.id) &&
          (!x.skills || x.skills.some((s) => tested.includes(s))))),
  );
  return theirs.filter((x) => opened.includes(x.id)).length / theirs.length;
}

const KEY = "st_explored_v1";
interface Explored {
  user: string;
  seconds: number;
  parts: string[];
}
export function readExplored(user: string): Explored {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Explored> | null;
    if (x?.user === user)
      return {
        user,
        seconds: Number(x.seconds) || 0,
        parts: Array.isArray(x.parts) ? x.parts : [],
      };
  } catch {
    /* starts again from nothing, so we ask later rather than sooner */
  }
  return { user, seconds: 0, parts: [] };
}
function save(x: Explored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(x));
  } catch {
    /* storage is off */
  }
}

export function noteExplored(user: string, pathname: string) {
  const part = partOf(pathname);
  const x = readExplored(user);
  if (part && !x.parts.includes(part)) save({ ...x, parts: [...x.parts, part] });
}

const TICK = 10;
/** Counts time while the page is in view. Returns how to stop. */
export function countTime(user: string) {
  const t = setInterval(() => {
    if (document.visibilityState !== "visible") return;
    const x = readExplored(user);
    save({ ...x, seconds: x.seconds + TICK });
  }, TICK * 1000);
  return () => clearInterval(t);
}
