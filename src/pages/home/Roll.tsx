import { useEffect, useRef, useState } from "react";

/** Made-up students. The page says it is a sample. */
const NAMES = [
  "Ananya R.",
  "Rahul K.",
  "Sneha P.",
  "Arjun M.",
  "Divya S.",
  "Karthik V.",
  "Meghana T.",
  "Imran A.",
  "Pooja N.",
  "Sai Teja",
  "Nikhil B.",
  "Lakshmi G.",
];
const AFTER = ["Vikram J.", "Fathima Z.", "Rohit D."];

/** The marker ring and its three ticks, drawn by hand around one name. */
export const Ring = () => (
  <svg className="rl-ring" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
    <path
      pathLength={1}
      d="M905 82C770 18 420 4 205 40 60 66 14 122 26 176c14 66 190 104 452 106 270 2 474-42 494-124C988 92 850 34 610 24"
    />
  </svg>
);

/**
 * The shortlist. The names roll past and stop at one empty line, which is the visitor's own: they can type
 * on it. What they type stays on this page. Nothing here says they have been selected; it is where the page
 * is heading.
 */
export function Roll({
  name,
  onName,
  turn = 0,
}: {
  name: string;
  /** Without it the name is only shown. */
  onName?: (name: string) => void;
  /** Changes to roll again. */
  turn?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        setSeen(true);
      },
      { threshold: 0.4 },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={box} className={`rl${seen ? " on" : ""}`}>
      <ul key={turn} className="rl-track" aria-hidden="true">
        {[...NAMES, "", ...AFTER].map((n, i) => (
          <li key={i} className={i > 9 ? "near" : undefined}>
            <span>{n}</span>
          </li>
        ))}
      </ul>
      <div key={`me-${turn}`} className="rl-me">
        <span className="rl-size">
          <span aria-hidden="true">{name || "Your name"}</span>
          {onName && (
            <input
              value={name}
              onChange={(e) => onName(e.target.value)}
              placeholder="Your name"
              aria-label="Type your name to see it on the list"
              maxLength={14}
              size={1}
              autoComplete="given-name"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="done"
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
          )}
          <Ring />
        </span>
      </div>
    </div>
  );
}
