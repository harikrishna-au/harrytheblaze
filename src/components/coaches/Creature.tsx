import type { CreatureKind } from "@/lib/coaches";

export type CreatureMood = "idle" | "think" | "happy" | "oops";

const RED = "#E5432B";
const CREAM = "#F4E9D6";

/**
 * Bunty's siblings: same black blob and big white glasses, each with its own prop.
 * Pip carries a stopwatch (the daily plan), Mend wears a plaster (bouncing back), Scout holds a flag (where to aim).
 * Pure SVG on the site's colour tokens, so they follow light and dark. Motion lives in app.css and only runs
 * for people who have not asked for reduced motion.
 */
const Creature = ({ kind, mood = "idle", size = 112, label }: { kind: CreatureKind; mood?: CreatureMood; size?: number; label?: string }) => (
  <svg
    className="creature"
    data-kind={kind}
    data-mood={mood}
    viewBox="0 0 200 200"
    width={size}
    height={size}
    role={label ? "img" : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    focusable="false"
  >
    <g className="c-body">
      {/* legs, arms, body */}
      <rect x="72" y="150" width="19" height="28" rx="4" fill="var(--ink)" />
      <rect x="110" y="150" width="19" height="28" rx="4" fill="var(--ink)" />
      <ellipse cx="47" cy="142" rx="11" ry="17" transform="rotate(12 47 142)" fill="var(--ink)" />
      <ellipse cx="154" cy="142" rx="11" ry="17" transform="rotate(-12 154 142)" fill="var(--ink)" />
      <path d="M100 38C66 38 50 66 50 104c0 30 8 46 24 54h52c16-8 24-24 24-54 0-38-16-66-50-66Z" fill="var(--ink)" />

      {/* glasses */}
      <path d="M46 101h9M145 106h9M103 101c2-2 3 0 3 4" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="79" cy="100" r="26" fill="var(--surface)" />
      <circle cx="126" cy="104" r="24" fill="var(--surface)" />
      <g className="c-pupils" fill="var(--ink)">
        <circle cx="86" cy="101" r="7" />
        <circle cx="129" cy="106" r="6.5" />
      </g>

      {/* mood extras */}
      <path className="c-smile" d="M92 142q10 9 20 0" stroke="var(--surface)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <g className="c-dots" fill="var(--surface)">
        <circle cx="86" cy="64" r="3.2" />
        <circle cx="100" cy="58" r="3.2" />
        <circle cx="114" cy="64" r="3.2" />
      </g>
      <path className="c-sweat" d="M153 78c-5 7-6 11-1 14 5-2 6-8 1-14Z" fill="#6FB1E4" />

      {kind === "pip" && (
        <g className="c-prop">
          <rect x="144" y="30" width="8" height="7" rx="2" fill={RED} />
          <circle cx="148" cy="52" r="17" fill={RED} stroke={CREAM} strokeWidth="3.5" />
          <path className="c-hand" d="M148 52V41" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <path d="M148 52l7 4" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {kind === "mend" && (
        <g className="c-prop" transform="rotate(-18 82 50)">
          <rect x="58" y="41" width="50" height="18" rx="9" fill={CREAM} />
          <rect x="72" y="41" width="22" height="18" fill="#E7CFA8" />
          <g fill="#C9A878">
            <circle cx="64" cy="47" r="1.5" /><circle cx="64" cy="53" r="1.5" /><circle cx="102" cy="47" r="1.5" /><circle cx="102" cy="53" r="1.5" />
          </g>
        </g>
      )}
      {kind === "scout" && (
        <g className="c-prop">
          <path d="M104 42V12" stroke={CREAM} strokeWidth="4" strokeLinecap="round" />
          <path className="c-flag" d="M106 13l30 9-30 9Z" fill={RED} stroke={CREAM} strokeWidth="3" strokeLinejoin="round" />
        </g>
      )}
    </g>
  </svg>
);

export default Creature;
