import { Check } from "lucide-react";
import { registerCells } from "./practice";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

/**
 * The register: a ruled attendance sheet of the last 12 weeks. One column per week, Monday at the top.
 * An ink tick marks a day you practised; today carries the flame ring.
 */
export default function Register({ dates, today }: { dates: string[]; today: string }) {
  const cells = registerCells(dates, today);
  const weeks = cells.length / 7;
  const days = cells.filter((c) => c.count > 0).length;

  // Month label above the first column of each month.
  const labels = Array.from({ length: weeks }, (_, w) => {
    const m = Number(cells[w * 7].date.slice(5, 7)) - 1;
    const prev = w === 0 ? -1 : Number(cells[(w - 1) * 7].date.slice(5, 7)) - 1;
    return m !== prev ? MONTHS[m] : "";
  });

  return (
    <div className="ws-reg">
      <p className="sr">
        Practice register for the last {weeks} weeks: {days} {days === 1 ? "day" : "days"}{" "}
        practised.
      </p>
      <div className="ws-reg-wrap" aria-hidden="true">
        <div className="ws-reg-days">
          <span>M</span>
          <span />
          <span>W</span>
          <span />
          <span>F</span>
          <span />
          <span />
        </div>
        <div>
          <div className="ws-reg-months">
            {labels.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </div>
          <div className="ws-reg-grid">
            {cells.map((c) => (
              <span
                key={c.date}
                className="ws-reg-cell"
                data-on={c.count > 0}
                data-future={c.future}
                data-today={c.today}
                title={`${fmt(c.date)}${c.count > 0 ? ": practised" : c.future ? "" : ": nothing logged"}`}
              >
                {c.count > 0 && <Check strokeWidth={3} />}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
