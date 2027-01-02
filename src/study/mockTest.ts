import { roundSkills, type Company, type SkillId } from "@/lib/companies";
import type { Question } from "./data";
import { setsFor } from "./sets";

/**
 * A timed mock in the shape of a company's reported rounds: one section for each skill it tests in writing.
 * The questions are our own, from the practice sets. Without a pass only the free sets are used.
 */
const WRITTEN: SkillId[] = ["aptitude", "reasoning", "english", "coding"];
export const SECONDS_EACH = 60;

export interface MockItem {
  question: Question;
  skill: SkillId;
}

export const mockSkills = (company: Company) =>
  roundSkills(company).filter((s) => WRITTEN.includes(s));
/** Questions in a section: 10 with a pass, 5 without. */
export const perSection = (hasPass: boolean) => (hasPass ? 10 : 5);

function shuffled<T>(items: T[], random: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildMock(company: Company, hasPass: boolean, random = Math.random): MockItem[] {
  return mockSkills(company).flatMap((skill) => {
    const sets = setsFor(skill).filter((x) => (hasPass ? !x.free : x.free));
    const exam = sets.filter((x) => x.exam).flatMap((x) => x.questions);
    const rest = sets.filter((x) => !x.exam).flatMap((x) => x.questions);
    const picked = [...exam, ...shuffled(rest, random)].slice(0, perSection(hasPass));
    return shuffled(picked, random).map((question) => ({ question, skill }));
  });
}

export interface SectionScore {
  skill: SkillId;
  right: number;
  total: number;
}
/** Right answers by section. A question not reached counts as not right. */
export const mockScore = (items: MockItem[], answers: Record<string, number>): SectionScore[] =>
  [...new Set(items.map((x) => x.skill))].map((skill) => {
    const mine = items.filter((x) => x.skill === skill);
    return {
      skill,
      right: mine.filter((x) => answers[x.question.id] === x.question.correctIndex).length,
      total: mine.length,
    };
  });

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
