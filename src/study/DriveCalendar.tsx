import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Flag } from "lucide-react";
import { addDays, daysBetween } from "@/lib/companies";
import "./calendar.css";

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** A drive further off than this is not a date anyone knows yet. */
const MONTHS_AHEAD = 12;
const local = (iso: string) => new Date(`${iso}T00:00:00`);
const monthOf = (iso: string) => `${iso.slice(0, 7)}-01`;
const shift = (month: string, by: number) => {
  const d = local(month);
  const n = d.getFullYear() * 12 + d.getMonth() + by;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}-01`;
};
const long = (iso: string) =>
  local(iso).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/**
 * Pick the drive date. The days between today and the drive are filled in, so the time left can be seen.
 * Arrow keys move a day or a week, Page Up and Page Down a month, Home and End along the week.
 */
export function DriveCalendar({
  id,
  labelledBy,
  describedBy,
  today,
  value,
  invalid,
  onPick,
}: {
  id: string;
  labelledBy: string;
  describedBy?: string;
  today: string;
  /** The chosen date, or an empty string. */
  value: string;
  invalid?: boolean;
  onPick: (iso: string) => void;
}) {
  const first = monthOf(today);
  const last = shift(first, MONTHS_AHEAD);
  const end = addDays(shift(last, 1), -1);
  const [month, setMonth] = useState(() => monthOf(value >= today ? value : today));
  const [way, setWay] = useState(0);
  // The one day the Tab key lands on.
  const [at, setAt] = useState(() => (value >= today ? value : today));
  const grid = useRef<HTMLTableElement>(null);
  const moveFocus = useRef(false);

  const show = (m: string) => {
    if (m === month || m < first || m > last) return;
    setWay(m > month ? 1 : -1);
    setMonth(m);
  };
  // A quick choice can land in another month.
  useEffect(() => {
    if (!value || value < today || value > end) return;
    setAt(value);
    setMonth((m) => {
      const next = monthOf(value);
      if (next !== m) setWay(next > m ? 1 : -1);
      return next;
    });
  }, [value, today, end]);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${at}"]`)?.focus();
  }, [at, month]);

  const go = (iso: string) => {
    const day = iso < today ? today : iso > end ? end : iso;
    moveFocus.current = true;
    setAt(day);
    show(monthOf(day));
  };
  const onKey = (e: KeyboardEvent) => {
    const weekday = (local(at).getDay() + 6) % 7;
    const sameDay = (by: number) => {
      const m = shift(monthOf(at), by);
      const days = daysBetween(m, shift(m, 1));
      return addDays(m, Math.min(Number(at.slice(8)), days) - 1);
    };
    const to: Record<string, () => string> = {
      ArrowLeft: () => addDays(at, -1),
      ArrowRight: () => addDays(at, 1),
      ArrowUp: () => addDays(at, -7),
      ArrowDown: () => addDays(at, 7),
      Home: () => addDays(at, -weekday),
      End: () => addDays(at, 6 - weekday),
      PageUp: () => sameDay(-1),
      PageDown: () => sameDay(1),
    };
    if (!to[e.key]) return;
    e.preventDefault();
    go(to[e.key]());
  };

  const lead = (local(month).getDay() + 6) % 7;
  const count = daysBetween(month, shift(month, 1));
  const cells = [
    ...Array<string | null>(lead).fill(null),
    ...Array.from({ length: count }, (_, i) => addDays(month, i)),
  ];
  while (cells.length % 7) cells.push(null);
  // Weeks that are over cannot be picked, so they are left out.
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) =>
    cells.slice(i * 7, i * 7 + 7),
  ).filter((week) => week.some((d) => d && d >= today));
  const has = value >= today;
  // Tab must always find a day, also after turning the page with the arrows above.
  const stop = monthOf(at) === month ? at : month < today ? today : month;
  const from = month > today ? month : today;

  return (
    <div className="dc" id={id} aria-invalid={invalid || undefined}>
      <div className="dc-head">
        <button
          type="button"
          aria-label="Previous month"
          disabled={month <= first}
          onClick={() => show(shift(month, -1))}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <p aria-live="polite" id={`${id}-month`}>
          {local(month).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
        </p>
        <button
          type="button"
          aria-label="Next month"
          disabled={month >= last}
          onClick={() => show(shift(month, 1))}
        >
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
      <table
        ref={grid}
        role="grid"
        aria-labelledby={`${labelledBy} ${id}-month`}
        aria-describedby={describedBy}
        onKeyDown={onKey}
      >
        <thead>
          <tr>
            {WEEK.map((d) => (
              <th key={d} scope="col">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody key={month} className={way > 0 ? "next" : way < 0 ? "back" : undefined}>
          {weeks.map((week, w) => (
            <tr key={w}>
              {week.map((day, d) => {
                if (!day) return <td key={d} />;
                const picked = has && day === value;
                const inside = has && day >= today && day < value;
                return (
                  <td
                    key={d}
                    role="gridcell"
                    aria-selected={picked}
                    className={
                      [inside && "in", picked && "end", picked && value > today && "joined"]
                        .filter(Boolean)
                        .join(" ") || undefined
                    }
                    style={
                      inside || picked
                        ? // Keyed to the date, so a new choice fills again from the start.
                          ({ "--d": Math.min(30, daysBetween(from, day)) } as CSSProperties)
                        : undefined
                    }
                  >
                    <button
                      type="button"
                      key={picked ? `p-${value}` : inside ? `i-${value}` : "day"}
                      data-day={day}
                      disabled={day < today}
                      tabIndex={day === stop ? 0 : -1}
                      aria-current={day === today ? "date" : undefined}
                      aria-label={`${long(day)}${day === today ? ", today" : ""}${picked ? ", your drive" : ""}`}
                      onClick={() => {
                        setAt(day);
                        onPick(day);
                      }}
                    >
                      {Number(day.slice(8))}
                      {picked && <Flag aria-hidden="true" />}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
