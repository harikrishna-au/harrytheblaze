import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/** The first few of a long list, and one button for the rest, so a page is not a long scroll. */
export function Short<T>({
  items,
  n,
  what,
  first,
  children,
}: {
  items: T[];
  n: number;
  /** "questions", for the button. */
  what: string;
  /** Which ones to show while it is short: what is still to do. All of them count if none is left. */
  first?: (item: T) => boolean;
  children: (shown: T[]) => ReactNode;
}) {
  const [all, setAll] = useState(false);
  // Hiding one or two would cost more than it saves.
  const long = items.length > n + 2;
  const some = first ? items.filter(first) : items;
  return (
    <>
      {children(long && !all ? (some.length ? some : items).slice(0, n) : items)}
      {long && (
        <button
          type="button"
          className="st-btn wide sh-more"
          aria-expanded={all}
          onClick={() => setAll(!all)}
        >
          {all ? "Show fewer" : `Show all ${items.length} ${what}`}
          <ChevronDown aria-hidden="true" />
        </button>
      )}
    </>
  );
}
