import type { ReactNode } from "react";
import "./companyIcons.css";

/**
 * One drawing per company, of something students know it for. Our own drawings: never a logo, a part of
 * one, or a mark that could pass for one. Each sits in a 64 by 64 box and has to read at 36 pixels.
 */
export const COMPANY_ICON: Record<string, { bg: string; art: ReactNode }> = {
  // The glass pyramid on the Bengaluru campus.
  infosys: {
    bg: "#d6eafa",
    art: (
      <>
        <g className="ci-rise">
          <path d="M31 9L5 51h31z" fill="#2b8fdb" />
          <path d="M31 9l5 42 23-6z" fill="#0b5a9e" />
          <path
            d="M24.500 19.500l8.200 0M18 30h15.500M11.500 40.500h23.200M22.300 51L32 17M13.7 51L29.6 13.6"
            fill="none"
            stroke="#d6eafa"
            strokeWidth="1.800"
          />
          <path
            d="M32.500 20l5.800-1M33.800 31l12.200-2.600M35 41.500l17.800-4.200M32.4 13.6L44 49"
            fill="none"
            stroke="#7cc0f0"
            strokeWidth="1.600"
          />
        </g>
        <path d="M3 54h58" stroke="#0b5a9e" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  // The Siruseri campus from above: wings of floors on one spine.
  tcs: {
    bg: "#fbe4f0",
    art: (
      <>
        {[undefined, "translate(64) scale(-1 1)"].map((flip) => (
          <g key={flip ?? "left"} transform={flip}>
            <g className="ci-wing">
              <path d="M29 31C27 15 13 7 6 11c-5 3-3 17 5 20 6 2 12 1 18 0z" fill="#3a5bd9" />
              <path d="M29 34c-9-1-17 3-18 10-1 6 4 11 9 9 6-2 9-10 9-19z" fill="#d93a8c" />
              <path
                d="M11 17l14 11M9 24l13 6M18 13l9 12"
                stroke="#fbe4f0"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M16 47l10-9M21 50l6-9"
                stroke="#fbe4f0"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          </g>
        ))}
        <rect x="29" y="18" width="6" height="36" rx="3" fill="#1e2a63" />
        <path
          d="M31 19c-1-5-4-8-7-9M33 19c1-5 4-8 7-9"
          fill="none"
          stroke="#1e2a63"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </>
    ),
  },
  // Hindustan Computers: an early desktop, with the flag's colours on the case.
  hcltech: {
    bg: "#e4e1fb",
    art: (
      <>
        <rect x="9" y="8" width="46" height="35" rx="5" fill="#4a3cc9" />
        <rect x="14" y="13" width="36" height="21" rx="3" fill="#17133f" />
        <path
          className="ci-type"
          style={{ animationDelay: "0ms" }}
          pathLength={1}
          d="M19 19h10"
          stroke="#7df0a8"
          strokeWidth="2.600"
          strokeLinecap="round"
        />
        <path
          className="ci-type"
          style={{ animationDelay: "260ms" }}
          pathLength={1}
          d="M19 24h16"
          stroke="#7df0a8"
          strokeWidth="2.600"
          strokeLinecap="round"
        />
        <path
          className="ci-type"
          style={{ animationDelay: "620ms" }}
          pathLength={1}
          d="M19 29h6"
          stroke="#7df0a8"
          strokeWidth="2.600"
          strokeLinecap="round"
        />
        <path d="M32 38.500h5" stroke="#ff9933" strokeWidth="3" />
        <path d="M37 38.500h5" stroke="#ffffff" strokeWidth="3" />
        <path d="M42 38.500h5" stroke="#138808" strokeWidth="3" />
        <path d="M26 43h12v5H26z" fill="#33289c" />
        <path d="M10 48h44l4 8H6z" fill="#6a5be0" />
        <path d="M13 52h38" stroke="#e4e1fb" strokeWidth="2" strokeDasharray="4 2.500" />
      </>
    ),
  },
  // Cap and Gemini: the twins, under one cap.
  capgemini: {
    bg: "#d3f0f8",
    art: (
      <>
        <path d="M7 58c0-8 6-13 13-13s12 5 12 13z" fill="#0b6fae" />
        <path d="M32 58c0-8 5-13 12-13s13 5 13 13z" fill="#12a5cf" />
        <circle cx="20" cy="35" r="11" fill="#ffd9b8" />
        <circle cx="44" cy="35" r="11" fill="#ffd9b8" />
        <path
          d="M16.500 36v.1M23.500 36v.1M40.500 36v.1M47.500 36v.1"
          stroke="#0a2f4d"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M17 40.500q3 2.600 6 0M41 40.500q3 2.600 6 0"
          fill="none"
          stroke="#0a2f4d"
          strokeWidth="1.800"
          strokeLinecap="round"
        />
        <g className="ci-cap">
          <path d="M10 22h44v7c-14-4-30-4-44 0z" fill="#0a2f4d" />
          <path d="M32 6l29 11-29 11L3 17z" fill="#0b4a78" />
          <path d="M32 17l22 4v11" fill="none" stroke="#f25820" strokeWidth="2.600" />
          <circle cx="54" cy="34" r="3" fill="#f25820" />
        </g>
      </>
    ),
  },
  // The bulbs most homes know the name from.
  wipro: {
    bg: "#fff0c4",
    art: (
      <>
        <circle className="ci-halo" cx="32" cy="28" r="22" fill="#ffd95c" opacity="0" />
        {["#e23b3b", "#f28c1e", "#2f9e4f", "#2673d9", "#7d3bd1"].map((c, i) => (
          <g key={c} transform={`rotate(${(i - 2) * 42} 32 28)`}>
            <path
              className="ci-ray"
              style={{ animationDelay: `${i * 70}ms` }}
              d="M32 9V3"
              stroke={c}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </g>
        ))}
        <path
          d="M32 13a15 15 0 0 0-9 27c1.500 1.200 2 3 2 5h14c0-2 .5-3.800 2-5a15 15 0 0 0-9-27z"
          fill="#ffc21a"
        />
        <path
          d="M27 45V33l5 4 5-4v12"
          fill="none"
          stroke="#8a5300"
          strokeWidth="2.200"
          strokeLinejoin="round"
        />
        <path d="M25 47h14v5a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z" fill="#4c5563" />
        <path d="M25 51.500h14" stroke="#fff0c4" strokeWidth="1.800" />
        <path
          d="M23 25a10 10 0 0 1 5-6"
          stroke="#fff6dc"
          strokeWidth="2.800"
          strokeLinecap="round"
        />
      </>
    ),
  },
  // Its games round, in its purple.
  accenture: {
    bg: "#ecdcff",
    art: (
      <>
        <g className="ci-tilt">
          <path
            d="M20 18h24c9 0 14 7 16 19 1.500 9-1 14-6 14-6 0-8-8-13-8H23c-5 0-7 8-13 8-5 0-7.500-5-6-14 2-12 7-19 16-19z"
            fill="#8a1fe0"
          />
          <path
            d="M20 18h24c5 0 9 2.300 11.700 6.500H8.300C11 20.300 15 18 20 18z"
            fill="#a64df0"
          />
          <path d="M20 26v12M14 32h12" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
          <circle className="ci-press" cx="42" cy="36" r="3.600" fill="#ffd34d" />
          <circle className="ci-press late" cx="50" cy="30" r="3.600" fill="#ffffff" />
          <path
            d="M32 18v-5a4 4 0 0 1 4-4h6"
            fill="none"
            stroke="#5b0fa0"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      </>
    ),
  },
  // The word means aware: a mind with a spark in it.
  cognizant: {
    bg: "#d9e4fa",
    art: (
      <>
        <path
          d="M20 58V47C13 43 9 36 9 28 9 15 19 6 32 6c12 0 21 8 21.500 20l5 9.500c.7 1.500 0 2.500-1.500 2.500h-4v6c0 3.500-2 5.500-5.500 5.500H42V58z"
          fill="#12266e"
        />
        <path
          className="ci-spark"
          d="M31 13l3.600 9.400L44 26l-9.400 3.600L31 39l-3.600-9.400L18 26l9.400-3.600z"
          fill="#4fd0e6"
        />
        <circle className="ci-dot" cx="43" cy="15.500" r="2.600" fill="#8fb4ff" />
        <circle className="ci-dot late" cx="19.5" cy="37" r="2.600" fill="#8fb4ff" />
      </>
    ),
  },
};
