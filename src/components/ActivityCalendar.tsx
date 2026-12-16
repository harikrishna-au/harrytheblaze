import { CalendarDays, RefreshCw } from "lucide-react";
import { registerCells } from "@/app/practice";
import { ACTIVITY_PLATFORMS, type useExternalActivity } from "@/hooks/useExternalActivity";

export const WEEKS = 20;

type External = ReturnType<typeof useExternalActivity>;

/** For each day: which sites had activity, and how much. YourSelected comes first. */
export function mergeActivity(own: string[], external: External["sources"]) {
  const byDay = new Map<string, { label: string; n: number }[]>();
  const put = (day: string, label: string, n: number) => {
    const list = byDay.get(day) ?? [];
    list.push({ label, n });
    byDay.set(day, list);
  };
  own.forEach((d) => put(d, "YourSelected", 0));
  for (const { id, label } of ACTIVITY_PLATFORMS) {
    const days = external[id]?.days ?? {};
    for (const [d, n] of Object.entries(days)) if (n > 0) put(d, label, n);
  }
  return byDay;
}

// Shade by how many sites were active that day: 1 to 5.
const shade = (sites: number) =>
  sites === 0
    ? "var(--raised)"
    : `color-mix(in srgb, var(--agni) ${Math.min(100, 35 + (sites - 1) * 20)}%, var(--raised))`;

const fmt = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** The profile's "Last 20 weeks" calendar: a day counts if any connected site had activity. */
export default function ActivityCalendar({
  byDay,
  today,
  external,
}: {
  byDay: Map<string, { label: string; n: number }[]>;
  today: string;
  external: External;
}) {
  const cells = registerCells([...byDay.keys()], today, WEEKS);
  const shown = cells.filter((c) => !c.future);
  const active = shown.filter((c) => byDay.has(c.date)).length;
  const months = Array.from({ length: WEEKS }, (_, w) => {
    const first = cells[w * 7].date;
    const prev = w ? cells[(w - 1) * 7].date : "";
    return !prev || first.slice(5, 7) !== prev.slice(5, 7)
      ? new Date(`${first}T00:00:00`).toLocaleDateString("en-IN", { month: "short" })
      : "";
  });
  const syncing = Object.values(external.sources).some((s) => s?.status === "loading");

  return (
    <section
      className="border border-[var(--line)] bg-[var(--surface)] p-5"
      aria-label="Activity calendar"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg" style={{ fontFamily: "var(--display)" }}>
          <CalendarDays className="h-4 w-4" aria-hidden /> Last 20 weeks
        </h2>
        <span className="text-[12px] text-[var(--ink-3)]">
          {active} active {active === 1 ? "day" : "days"} across every site
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div
          className="inline-grid gap-1"
          style={{ gridTemplateColumns: `auto repeat(${WEEKS}, 14px)` }}
        >
          <span />
          {months.map((m, i) => (
            <span
              key={i}
              className="h-4 overflow-visible whitespace-nowrap text-[10px] text-[var(--ink-3)]"
            >
              {m}
            </span>
          ))}
          {["Mon", "", "Wed", "", "Fri", "", "Sun"].map((d, row) => (
            <div key={row} className="contents">
              <span className="pr-1 text-[10px] leading-[14px] text-[var(--ink-3)]">{d}</span>
              {Array.from({ length: WEEKS }, (_, w) => {
                const c = cells[w * 7 + row];
                const list = byDay.get(c.date) ?? [];
                const title = c.future
                  ? ""
                  : list.length
                    ? `${fmt(c.date)}: ${list.map((s) => (s.n ? `${s.label} ${s.n}` : s.label)).join(", ")}`
                    : `${fmt(c.date)}: no activity`;
                return (
                  <span
                    key={c.date}
                    title={title}
                    aria-label={title || undefined}
                    className="h-3.5 w-3.5 rounded-[3px]"
                    style={{
                      background: c.future ? "transparent" : shade(list.length),
                      outline: c.today ? "2px solid var(--line-strong)" : undefined,
                      outlineOffset: 1,
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--ink-3)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[var(--line)] px-2 py-0.5 text-[var(--ink)]">
            YourSelected ✓
          </span>
          {ACTIVITY_PLATFORMS.map(({ id, label }) => {
            const s = external.sources[id];
            const mark = !s
              ? "not added"
              : s.status === "loading"
                ? "syncing…"
                : s.status === "ok"
                  ? "✓"
                  : "failed";
            return (
              <span
                key={id}
                title={s?.error}
                className="rounded-full border border-[var(--line)] px-2 py-0.5"
                style={{
                  color:
                    s?.status === "ok"
                      ? "var(--ink)"
                      : s?.status === "error"
                        ? "var(--sindoor)"
                        : undefined,
                }}
              >
                {label} {mark}
              </span>
            );
          })}
          {external.connected.length > 0 && (
            <button
              type="button"
              onClick={external.refresh}
              disabled={syncing}
              className="inline-flex items-center gap-1 underline disabled:opacity-50"
            >
              <RefreshCw className="h-3 w-3" aria-hidden /> Sync
            </button>
          )}
        </div>
        <div className="flex items-center gap-1" aria-hidden>
          Less
          {[0, 1, 2, 3, 5].map((n) => (
            <span key={n} className="h-3 w-3 rounded-[3px]" style={{ background: shade(n) }} />
          ))}
          More sites
        </div>
      </div>
      {external.connected.length === 0 && (
        <p className="mt-2 text-[12px] text-[var(--ink-3)]">
          Add your GitHub, LeetCode, Codeforces or GFG username below. A day counts if you were
          active on any of them.
        </p>
      )}
    </section>
  );
}
