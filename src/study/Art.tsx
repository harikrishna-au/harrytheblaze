import type { ReactNode } from "react";
import type { SkillId } from "@/lib/companies";
import "./art.css";

/* Drawn scenes for skills and companies. The colours come from art.css.
   The subject stays inside x 80 to 240, because small sizes crop to the middle square. */
const INK = "var(--art-ink)";
const MID = "var(--art-mid)";
const ALT = "var(--art-alt)";
const POP = "var(--main)";

const SKILL_ART: Record<SkillId, ReactNode> = {
  // A fraction balanced against blocks.
  aptitude: (
    <>
      <path d="M0 146h320v40H0z" fill={MID} />
      <g transform="translate(24 22) scale(0.85)">
        <path d="M160 106l24 40h-48z" fill={INK} />
        <rect x="66" y="100" width="188" height="9" rx="4.5" fill={INK} />
        <circle cx="110" cy="68" r="32" fill={ALT} />
        <path className="art-pop" d="M110 68V36a32 32 0 0 1 32 32z" fill={POP} />
        <rect x="182" y="72" width="28" height="28" rx="4" fill={INK} />
        <rect x="213" y="72" width="28" height="28" rx="4" fill={MID} />
        <rect x="197" y="41" width="28" height="28" rx="4" fill={ALT} />
      </g>
    </>
  ),
  // A round-table seating puzzle from above: who moves to the empty seat?
  reasoning: (
    <>
      <circle
        cx="160"
        cy="80"
        r="104"
        fill="none"
        stroke={MID}
        strokeWidth="2"
        strokeDasharray="3 9"
      />
      <circle cx="160" cy="80" r="35" fill={ALT} />
      <path
        d="M184 82q-2 22-22 23M169 97l-8 8 9 7"
        fill="none"
        stroke={INK}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => (
        <g key={turn} transform={`rotate(${turn} 160 80)`}>
          <rect
            className={turn === 90 ? "art-pop" : undefined}
            x="145"
            y="17"
            width="30"
            height="17"
            rx="7"
            fill={turn === 90 ? POP : turn === 180 ? "none" : INK}
            stroke={turn === 180 ? INK : "none"}
            strokeWidth="2.5"
            strokeDasharray="5 4"
          />
        </g>
      ))}
    </>
  ),
  // One voice, one written reply.
  english: (
    <>
      <g transform="translate(19 8) scale(0.88)">
        <path
          d="M92 26h100a22 22 0 0 1 22 22v32a22 22 0 0 1-22 22h-74l-24 20v-20h-2a22 22 0 0 1-22-22V48a22 22 0 0 1 22-22z"
          fill={INK}
        />
        {[14, 30, 46, 24, 38, 18].map((h, i) => (
          <rect
            key={i}
            className={i === 2 ? "art-pop" : undefined}
            x={95 + i * 16}
            y={64 - h / 2}
            width="8"
            height={h}
            rx="4"
            fill={i === 2 ? POP : ALT}
          />
        ))}
        <path
          d="M178 84h56a16 16 0 0 1 16 16v20a16 16 0 0 1-16 16v14l-16-14h-40a16 16 0 0 1-16-16v-20a16 16 0 0 1 16-16z"
          fill={ALT}
        />
        <path d="M180 103h52M180 117h32" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      </g>
    </>
  ),
  // A decision tree with the one path that works.
  coding: (
    <>
      <path
        d="M160 30L112 80M112 80l-18 50M112 80l18 50M208 80l18 50"
        stroke={MID}
        strokeWidth="6"
      />
      <path
        d="M160 30l48 50-18 50"
        fill="none"
        stroke={POP}
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <rect x="144" y="14" width="32" height="32" rx="8" fill={INK} />
      <rect x="98" y="66" width="28" height="28" rx="7" fill={INK} />
      <rect x="194" y="66" width="28" height="28" rx="7" fill={INK} />
      <circle cx="94" cy="130" r="13" fill={ALT} />
      <circle cx="130" cy="130" r="13" fill={ALT} />
      <circle cx="226" cy="130" r="13" fill={ALT} />
      <circle className="art-pop" cx="190" cy="130" r="15" fill={POP} />
    </>
  ),
  // A memory board with one matched pair turned over.
  cognitive: (
    <>
      {Array.from({ length: 21 }, (_, i) => {
        const x = 10 + (i % 7) * 44;
        const y = 16 + Math.floor(i / 7) * 44;
        const open = [2, 9, 11, 18].includes(i);
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width="38"
            height="38"
            rx="8"
            fill={open ? ALT : i % 4 === 1 ? INK : MID}
          />
        );
      })}
      <circle className="art-pop" cx="117" cy="35" r="10" fill={POP} />
      <circle className="art-pop" cx="205" cy="123" r="10" fill={POP} />
      <path d="M117 68l11 20h-22z" fill={INK} />
      <rect x="196" y="70" width="18" height="18" rx="3" fill={INK} />
    </>
  ),
  // Two chairs, one lamp.
  interview: (
    <>
      <path d="M142 44h36l44 102H98z" fill={ALT} />
      <path d="M0 146h320v40H0z" fill={MID} />
      <path d="M160 0v26" stroke={INK} strokeWidth="4" />
      <path d="M134 46a26 24 0 0 1 52 0z" fill={INK} />
      <path
        d="M86 62v84M86 108h42v38"
        fill="none"
        stroke={INK}
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="art-pop"
        d="M234 62v84M234 108h-42v38"
        fill="none"
        stroke={POP}
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
};

/* Each company scene shows what its drive is like (see `line` and `rounds` in lib/companies). Never a logo. */
const COMPANY_ART: Record<string, ReactNode> = {
  // Cognitive games: a ring maze.
  accenture: (
    <>
      <g fill="none" strokeWidth="9" strokeLinecap="round">
        <circle
          cx="160"
          cy="80"
          r="64"
          pathLength="100"
          stroke={INK}
          strokeDasharray="84 16"
          transform="rotate(20 160 80)"
        />
        <circle
          cx="160"
          cy="80"
          r="45"
          pathLength="100"
          stroke={ALT}
          strokeDasharray="78 22"
          transform="rotate(200 160 80)"
        />
        <circle
          cx="160"
          cy="80"
          r="26"
          pathLength="100"
          stroke={INK}
          strokeDasharray="68 32"
          transform="rotate(80 160 80)"
        />
      </g>
      <circle className="art-pop" cx="160" cy="80" r="9" fill={POP} />
    </>
  ),
  // Specialist and system engineer routes: one line that splits into several.
  infosys: (
    <>
      <g fill="none" strokeWidth="10" strokeLinejoin="round">
        <path d="M0 68h118l34-34h72" stroke={ALT} />
        <path d="M0 80h224" stroke={INK} />
        <path d="M0 92h118l34 34h72" stroke={MID} />
      </g>
      <rect
        x="82"
        y="54"
        width="22"
        height="52"
        rx="11"
        fill="var(--art-bg)"
        stroke={INK}
        strokeWidth="6"
      />
      <circle cx="224" cy="34" r="13" fill={ALT} />
      <circle className="art-pop" cx="224" cy="80" r="16" fill={POP} />
      <circle cx="224" cy="126" r="13" fill={MID} />
    </>
  ),
  // A set of different games plus a voice round.
  cognizant: (
    <>
      <path d="M82 78V26h52a52 52 0 0 1-52 52z" fill={INK} />
      <circle cx="160" cy="52" r="23" fill={ALT} />
      <path d="M186 26h52v52a52 52 0 0 1-52-52z" fill={MID} />
      <path d="M108 86l26 48H82z" fill={MID} />
      <path className="art-pop" d="M134 134a26 26 0 0 1 52 0z" fill={POP} />
      <path
        d="M196 104v16M212 92v40M228 100v24"
        stroke={INK}
        strokeWidth="9"
        strokeLinecap="round"
      />
    </>
  ),
  // A foundation section with an optional advanced one on top.
  tcs: (
    <>
      <rect x="84" y="112" width="152" height="32" rx="5" fill={INK} />
      <rect x="104" y="76" width="112" height="32" rx="5" fill={ALT} />
      <rect
        x="125.5"
        y="41.5"
        width="69"
        height="29"
        rx="5"
        fill="none"
        stroke={INK}
        strokeWidth="3"
        strokeDasharray="7 6"
      />
      <circle className="art-pop" cx="160" cy="24" r="11" fill={POP} />
    </>
  ),
  // Written English: a page and a pen.
  wipro: (
    <>
      <rect x="92" y="18" width="104" height="126" rx="9" fill={INK} />
      <path
        d="M110 42h50M110 60h68M110 78h58"
        stroke="var(--art-bg)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M110 116c8-18 14-18 16 0s10 12 16-2 12-6 22 4"
        fill="none"
        stroke={POP}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <g className="art-pop">
        <path d="M168 120l6-21 48-62 16 12-48 62z" fill={ALT} />
        <path d="M168 120l6-21 16 12z" fill={POP} />
      </g>
    </>
  ),
  // Five stages, one after the other.
  capgemini: (
    <>
      {[24, 42, 60, 78, 96].map((h, i) => (
        <rect
          key={h}
          x={82 + i * 32}
          y={144 - h}
          width="27"
          height={h}
          rx="5"
          fill={[MID, ALT, MID, ALT, INK][i]}
        />
      ))}
      <circle className="art-pop" cx="223.5" cy="31" r="12" fill={POP} />
    </>
  ),
  // Three kinds of question on the way to the interview door.
  hcltech: (
    <>
      <path d="M180 144V66a30 30 0 0 1 60 0v78z" fill={INK} />
      <path className="art-pop" d="M190 144V68a20 20 0 0 1 40 0v76z" fill={POP} />
      <circle cx="198" cy="108" r="3.5" fill="var(--art-bg)" />
      <rect x="82" y="108" width="36" height="36" rx="5" fill={MID} />
      <circle cx="144" cy="126" r="18" fill={ALT} />
      <path d="M112 66l21 38H91z" fill={INK} />
    </>
  ),
};

export type Scene = "practice" | "companies" | "progress" | "mistakes" | "more" | "ai" | "jobs";
/** Scenes for places that are not one skill or one company. */
const SCENE_ART: Record<Scene, ReactNode> = {
  // A stack of question cards, the top one answered.
  practice: (
    <>
      <rect
        x="104"
        y="30"
        width="104"
        height="100"
        rx="12"
        fill={MID}
        transform="rotate(-9 156 80)"
      />
      <rect
        x="112"
        y="28"
        width="104"
        height="100"
        rx="12"
        fill={INK}
        transform="rotate(5 164 78)"
      />
      <rect x="108" y="30" width="104" height="104" rx="12" fill={ALT} />
      <path d="M124 52h56M124 66h36" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <circle cx="129" cy="90" r="6" fill={MID} />
      <circle cx="129" cy="112" r="6" fill={POP} />
      <path d="M144 90h40M144 112h50" stroke={MID} strokeWidth="6" strokeLinecap="round" />
      <g className="art-pop">
        <circle cx="212" cy="122" r="21" fill={POP} />
        <path
          d="M203 122l7 7 12-14"
          fill="none"
          stroke={ALT}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </>
  ),
  // A street of offices, one with its door open.
  companies: (
    <>
      <path d="M0 146h320v40H0z" fill={MID} />
      <rect x="86" y="62" width="44" height="84" rx="5" fill={INK} />
      <rect x="136" y="26" width="52" height="120" rx="5" fill={ALT} />
      <rect x="194" y="78" width="44" height="68" rx="5" fill={INK} />
      {[76, 94, 112].map((y) => (
        <path key={y} d={`M96 ${y}h8M112 ${y}h8`} stroke="var(--art-bg)" strokeWidth="7" />
      ))}
      {[42, 60, 78, 96].map((y) => (
        <path key={y} d={`M147 ${y}h10M167 ${y}h10`} stroke={INK} strokeWidth="7" />
      ))}
      <path d="M204 94h8M220 94h8" stroke="var(--art-bg)" strokeWidth="7" />
      <path className="art-pop" d="M152 146v-26a10 10 0 0 1 20 0v26z" fill={POP} />
    </>
  ),
  // A climb with a flag at the top.
  progress: (
    <>
      <path d="M0 146h320v40H0z" fill={MID} />
      <path d="M84 146l46-60 26 28 36-62 46 94z" fill={INK} />
      <path
        d="M110 134l22-28 26 26 32-52"
        fill="none"
        stroke={ALT}
        strokeWidth="5"
        strokeDasharray="2 10"
        strokeLinecap="round"
      />
      <path d="M192 54V14" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path className="art-pop" d="M194 14l32 11-32 12z" fill={POP} />
    </>
  ),
  // A marked page: one cross turned into a tick.
  mistakes: (
    <>
      <rect x="98" y="18" width="124" height="126" rx="10" fill={ALT} />
      <path d="M118 18v126" stroke={MID} strokeWidth="3" />
      <path
        d="M136 48h52M136 80h38M136 112h46"
        stroke={INK}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path d="M200 41l13 13M213 41l-13 13" stroke={MID} strokeWidth="6" strokeLinecap="round" />
      <g className="art-pop">
        <circle cx="212" cy="104" r="23" fill={POP} />
        <path
          d="M202 104l8 8 13-15"
          fill="none"
          stroke={ALT}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </>
  ),
  // A winding road with a stop at each bend, and the last one reached.
  more: (
    <>
      <path
        d="M92 138h96a25 25 0 0 0 0-50h-56a25 25 0 0 1 0-50h92"
        fill="none"
        stroke={INK}
        strokeWidth="22"
        strokeLinecap="round"
      />
      <path
        d="M92 138h96a25 25 0 0 0 0-50h-56a25 25 0 0 1 0-50h70"
        fill="none"
        stroke={ALT}
        strokeWidth="3"
        strokeDasharray="9 9"
      />
      <circle cx="96" cy="138" r="15" fill={MID} />
      <circle cx="210" cy="112" r="15" fill={ALT} />
      <circle cx="110" cy="62" r="15" fill={MID} />
      <g className="art-pop">
        <circle cx="226" cy="38" r="20" fill={POP} />
        <path
          d="M217 38l7 7 11-13"
          fill="none"
          stroke={ALT}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </>
  ),
  // Three role cards, the top one a fit.
  jobs: (
    <>
      <rect x="112" y="20" width="96" height="40" rx="10" fill={MID} />
      <rect x="100" y="38" width="120" height="50" rx="11" fill={INK} />
      <rect x="84" y="62" width="152" height="80" rx="13" fill={ALT} />
      <rect x="98" y="78" width="30" height="30" rx="8" fill={INK} />
      <path
        d="M140 84h44M140 101h30M98 125h70"
        stroke={MID}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <g className="art-pop">
        <circle cx="216" cy="118" r="25" fill={POP} />
        <path
          d="M205 118l8 8 14-16"
          fill="none"
          stroke={ALT}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </>
  ),
  // A question goes in, an answer with a spark comes out.
  ai: (
    <>
      <path
        d="M96 30h84a18 18 0 0 1 18 18v26a18 18 0 0 1-18 18h-58l-20 18V92h-6a18 18 0 0 1-18-18V48a18 18 0 0 1 18-18z"
        fill={INK}
      />
      <path d="M104 52h66M104 70h42" stroke={ALT} strokeWidth="7" strokeLinecap="round" />
      <path
        className="art-pop"
        d="M206 70c3 21 9 27 30 30-21 3-27 9-30 30-3-21-9-27-30-30 21-3 27-9 30-30z"
        fill={POP}
      />
      <path d="M168 118c1 9 4 12 13 13-9 1-12 4-13 13-1-9-4-12-13-13 9-1 12-4 13-13z" fill={INK} />
    </>
  ),
};

/** wide fills the top of a card; thumb is a square for phone rows and page headers. */
function Art({ tone, thumb, children }: { tone: string; thumb?: boolean; children: ReactNode }) {
  return (
    <svg
      className={`st-art st-art-${tone}${thumb ? " thumb" : ""}`}
      viewBox={thumb ? "70 -10 180 180" : "0 0 320 160"}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <g className="art-scene">{children}</g>
    </svg>
  );
}

export const SkillArt = ({ skill, thumb }: { skill: SkillId; thumb?: boolean }) => (
  <Art tone={skill} thumb={thumb}>
    {SKILL_ART[skill]}
  </Art>
);

export const CompanyArt = ({ id, thumb }: { id: string; thumb?: boolean }) => (
  <Art tone="company" thumb={thumb}>
    {COMPANY_ART[id]}
  </Art>
);

export const SceneArt = ({ scene }: { scene: Scene }) => <Art tone={scene}>{SCENE_ART[scene]}</Art>;

/* What a cognitive game looks like while you play it, one small picture each. */
const GAME_ART: Record<string, ReactNode> = {
  "/game/matrix": (
    <>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <rect
          key={i}
          className={i === 8 ? "art-pop" : undefined}
          x={112 + (i % 3) * 34}
          y={30 + Math.floor(i / 3) * 34}
          width="28"
          height="28"
          rx="6"
          fill={i === 8 ? POP : (i + Math.floor(i / 3)) % 3 === 0 ? INK : i % 2 ? MID : ALT}
        />
      ))}
    </>
  ),
  "/game/balloon": (
    <>
      <path d="M112 92v44M160 78v58M208 96v40" stroke={INK} strokeWidth="3" />
      <ellipse cx="112" cy="68" rx="21" ry="25" fill={MID} />
      <ellipse className="art-pop" cx="160" cy="52" rx="23" ry="27" fill={POP} />
      <ellipse cx="208" cy="72" rx="21" ry="25" fill={INK} />
      <path d="M152 52h16M160 44v16" stroke={ALT} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  "/game/hidden-maze": (
    <>
      <rect x="100" y="22" width="120" height="116" rx="10" fill={ALT} />
      <path
        d="M118 122V92h32V62h36V40"
        fill="none"
        stroke={INK}
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="1 14"
      />
      <path
        d="M150 122h52M186 92h18M118 40h30"
        stroke={MID}
        strokeWidth="8"
        strokeLinecap="round"
      />
      <circle className="art-pop" cx="186" cy="40" r="10" fill={POP} />
    </>
  ),
  "/game/geo-sudo": (
    <>
      <circle cx="132" cy="52" r="19" fill={INK} />
      <rect x="170" y="33" width="38" height="38" rx="5" fill={MID} />
      <path d="M132 90l21 36h-42z" fill={ALT} />
      <path className="art-pop" d="M189 88l21 21-21 21-21-21z" fill={POP} />
    </>
  ),
  "/game/grid-challenge": (
    <>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect
          key={i}
          x={112 + (i % 3) * 34}
          y={30 + Math.floor(i / 3) * 34}
          width="28"
          height="28"
          rx="14"
          fill={i % 2 ? ALT : INK}
        />
      ))}
      <rect
        className="art-pop"
        x="181"
        y="99"
        width="26"
        height="26"
        rx="6"
        fill="none"
        stroke={POP}
        strokeWidth="4"
        strokeDasharray="6 5"
      />
    </>
  ),
  "/game/motion": (
    <>
      <circle cx="122" cy="54" r="16" fill={MID} />
      <circle cx="200" cy="106" r="11" fill={INK} />
      <circle cx="172" cy="62" r="32" fill={ALT} />
      <circle cx="172" cy="62" r="20" fill={INK} />
      <circle className="art-pop" cx="172" cy="62" r="9" fill={POP} />
      <path d="M118 126l26-22" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  "/game/switch": (
    <>
      <path
        d="M100 54h36l48 52h32M100 106h36l48-52h32"
        fill="none"
        stroke={INK}
        strokeWidth="8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path className="art-pop" d="M212 90l20 16-20 16z" fill={POP} />
      <path d="M212 38l20 16-20 16z" fill={INK} />
    </>
  ),
  "/game/digit": (
    <>
      {["4", "9", "2"].map((n, i) => (
        <g key={n}>
          <rect
            className={i === 2 ? "art-pop" : undefined}
            x={98 + i * 43}
            y="50"
            width="38"
            height="58"
            rx="8"
            fill={[INK, ALT, POP][i]}
          />
          <text
            x={117 + i * 43}
            y="89"
            textAnchor="middle"
            fontFamily="var(--font-display)"
            fontSize="30"
            fill={i === 0 ? ALT : "var(--ink)"}
          >
            {n}
          </text>
        </g>
      ))}
    </>
  ),
  "/game/bart": (
    <>
      <circle
        cx="152"
        cy="66"
        r="46"
        fill="none"
        stroke={MID}
        strokeWidth="3"
        strokeDasharray="6 7"
      />
      <circle className="art-pop" cx="152" cy="66" r="33" fill={POP} />
      <path d="M152 99v22h52" fill="none" stroke={INK} strokeWidth="6" />
      <rect x="198" y="96" width="24" height="42" rx="5" fill={INK} />
    </>
  ),
  "/game/swith": (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <circle cx={118 + i * 42} cy="46" r="14" fill={[INK, ALT, MID][i]} />
          <circle
            className={i === 1 ? "art-pop" : undefined}
            cx={118 + i * 42}
            cy="116"
            r="14"
            fill={[MID, POP, INK][i]}
          />
        </g>
      ))}
      <path d="M118 62l84 38M160 62l-42 38M202 62l-42 38" stroke={INK} strokeWidth="3" />
    </>
  ),
  "/game/dual-task": (
    <>
      <rect x="98" y="34" width="76" height="60" rx="10" fill={INK} />
      <rect x="146" y="70" width="76" height="60" rx="10" fill={ALT} />
      <circle cx="122" cy="62" r="9" fill={MID} />
      <path
        className="art-pop"
        d="M184 84v32M168 100h32"
        stroke={POP}
        strokeWidth="8"
        strokeLinecap="round"
      />
    </>
  ),
  "/game/inductive": (
    <>
      <rect x="92" y="54" width="48" height="48" rx="8" fill={ALT} />
      <path d="M92 78h48M116 54v48" stroke={MID} strokeWidth="3" />
      <rect x="95" y="57" width="18" height="18" rx="4" fill={INK} />
      <path d="M150 78h16" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M166 68l12 10-12 10z" fill={INK} />
      <rect x="184" y="54" width="48" height="48" rx="8" fill={ALT} />
      <path d="M184 78h48M208 54v48" stroke={MID} strokeWidth="3" />
      <rect className="art-pop" x="211" y="81" width="18" height="18" rx="4" fill={POP} />
    </>
  ),
  "/game/ball-path": (
    <>
      <path
        d="M96 116h50V84h40V52h30"
        fill="none"
        stroke={ALT}
        strokeWidth="22"
        strokeLinejoin="round"
      />
      <rect x="150" y="104" width="26" height="26" rx="5" fill={INK} />
      <rect x="112" y="66" width="26" height="26" rx="5" fill={MID} />
      <circle className="art-pop" cx="102" cy="116" r="11" fill={POP} />
      <path
        d="M212 56V22l22 9-22 9"
        fill={INK}
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </>
  ),
  "/game/attention-pattern": (
    <>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const odd = i === 6;
        const x = 112 + (i % 4) * 32;
        const y = 56 + Math.floor(i / 4) * 48;
        return (
          <path
            key={i}
            className={odd ? "art-pop" : undefined}
            d="M-10 0h18M2 -8l8 8-8 8"
            fill="none"
            stroke={odd ? POP : INK}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            transform={`translate(${x} ${y}) rotate(${odd ? 180 : 0})`}
          />
        );
      })}
    </>
  ),
  "/game/statement-reasoning": (
    <>
      <rect x="96" y="26" width="104" height="30" rx="8" fill={INK} />
      <rect x="96" y="64" width="104" height="30" rx="8" fill={ALT} />
      <rect x="96" y="102" width="104" height="30" rx="8" fill={MID} />
      <path d="M110 41h50" stroke={ALT} strokeWidth="6" strokeLinecap="round" />
      <path d="M110 79h64M110 117h42" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <circle className="art-pop" cx="212" cy="79" r="18" fill={POP} />
      <path
        d="M204 79l6 6 10-12"
        fill="none"
        stroke={ALT}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
};

export const GameArt = ({ path }: { path: string }) => (
  <Art tone="cognitive">{GAME_ART[path] ?? SKILL_ART.cognitive}</Art>
);
