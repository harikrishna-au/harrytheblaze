import type { CSSProperties } from "react";
import type { SkillId } from "@/lib/companies";
import "./icon3d.css";

/**
 * The drawn icon of each tool and skill, on its own colour. Files are in public/icons3d. They are drawn on
 * white, which the tile's colour shows through, so one file works on any light ground.
 */
const TONE = {
  sets: "amber",
  aptitude: "amber",
  mock: "amber",
  guide: "amber",
  pass: "amber",
  coding: "rust",
  lab: "rust",
  arena: "rust",
  reasoning: "navy",
  check: "navy",
  mistakes: "navy",
  compass: "navy",
  games: "purple",
  senior: "purple",
  mic: "teal",
  resume: "teal",
  result: "teal",
  speaking: "green",
  jobs: "green",
  plan: "green",
  progress: "green",
} as const;
export type IconName = keyof typeof TONE;
/** Drawn by hand as SVG until their rendered versions exist. Take a name out once its .webp is in the folder. */
const VECTOR = new Set<IconName>([
  "coding",
  "games",
  "speaking",
  "check",
  "mistakes",
  "guide",
  "plan",
  "compass",
]);

/** Decorative: the words beside it always say what it is. */
export function Icon3d({ name, size }: { name: IconName; size?: number }) {
  return (
    <span
      className={`i3 i3-${TONE[name]}`}
      style={size ? ({ "--i3": `${size}px` } as CSSProperties) : undefined}
      aria-hidden="true"
    >
      <img
        src={`/icons3d/${name}.${VECTOR.has(name) ? "svg" : "webp"}`}
        alt=""
        width={160}
        height={160}
        loading="lazy"
        decoding="async"
        // Offline, or an old copy of the page: the colour alone, never a broken picture.
        onError={(e) => {
          e.currentTarget.hidden = true;
        }}
      />
    </span>
  );
}

/** Each skill's drawing. */
const SKILL: Record<SkillId, IconName> = {
  aptitude: "aptitude",
  reasoning: "reasoning",
  english: "speaking",
  coding: "coding",
  cognitive: "games",
  interview: "mic",
};
export const skillArt = (skill?: SkillId): IconName => (skill ? SKILL[skill] : "sets");
/** The drawing for one of Guruji's steps: some are not about one skill. */
export const stepArt = (step: { id: string; skill?: SkillId }): IconName =>
  (
    ({ apply: "jobs", check: "check", mistakes: "mistakes", rest: "plan" }) as Record<
      string,
      IconName
    >
  )[step.id] ?? skillArt(step.skill);
