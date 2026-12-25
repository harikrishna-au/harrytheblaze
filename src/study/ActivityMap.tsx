import { RefreshCw } from "lucide-react";
import { registerCells } from "@/app/practice";
import { ACTIVITY_PLATFORMS, type useExternalActivity } from "@/hooks/useExternalActivity";
import { niceDate } from "./ui";

const WEEKS = 20;
type External = ReturnType<typeof useExternalActivity>;
type ByDay = Map<string, { label: string; n: number }[]>;

/** For each day: which sites had activity, and how much. Ours comes first. */
export function mergeActivity(own: string[], external: External["sources"]): ByDay {
  const byDay: ByDay = new Map();
  const put = (day: string, label: string, n: number) =>
    byDay.set(day, [...(byDay.get(day) ?? []), { label, n }]);
  own.forEach((d) => put(d, "Here", 0));
  for (const { id, label } of ACTIVITY_PLATFORMS)
    for (const [d, n] of Object.entries(external[id]?.days ?? {})) if (n > 0) put(d, label, n);
  return byDay;
}

/** Twenty weeks, one square a day. A darker square means more sites had activity. */
export function ActivityMap({
  byDay,
  today,
  external,
}: {
  byDay: ByDay;
  today: string;
  external: External;
}) {
  const cells = registerCells([...byDay.keys()], today, WEEKS);
  const active = cells.filter((c) => !c.future && byDay.has(c.date)).length;
  const month = (w: number) => cells[w * 7].date.slice(5, 7);
  const syncing = Object.values(external.sources).some((s) => s?.status === "loading");
  const failed = ACTIVITY_PLATFORMS.filter((p) => external.sources[p.id]?.status === "error");
  return (
    <section className="st-card am" aria-labelledby="am-h">
      <div className="st-split">
        <h2 id="am-h">Last {WEEKS} weeks</h2>
        <span className="st-small">
          {active} active {active === 1 ? "day" : "days"}
        </span>
      </div>
      {/* The newest weeks matter most, so a narrow screen opens on them. */}
      <div className="am-scroll" tabIndex={0} role="group" aria-label="Activity calendar">
        <div
          className="am-grid"
          role="img"
          aria-label={`${active} active days in the last ${WEEKS} weeks`}
        >
          {Array.from({ length: WEEKS }, (_, w) => (
            <span key={w} className="am-m" style={{ gridColumn: w + 1 }}>
              {w === 0 || month(w) !== month(w - 1)
                ? new Date(`${cells[w * 7].date}T00:00:00`).toLocaleDateString("en-IN", {
                    month: "short",
                  })
                : ""}
            </span>
          ))}
          {cells.map((c, i) => {
            const list = byDay.get(c.date) ?? [];
            return (
              <i
                key={c.date}
                className={
                  [c.future && "later", c.today && "today"].filter(Boolean).join(" ") || undefined
                }
                style={{ gridArea: `${(i % 7) + 2} / ${Math.floor(i / 7) + 1}` }}
                data-n={Math.min(3, list.length)}
                title={
                  c.future
                    ? undefined
                    : `${niceDate(c.date)}: ${
                        list.map((s) => (s.n ? `${s.label} ${s.n}` : s.label)).join(", ") ||
                        "no activity"
                      }`
                }
              />
            );
          })}
        </div>
      </div>
      <div className="st-split">
        <p className="st-small">
          {external.connected.length
            ? "A day counts if you practised here or on a linked site."
            : "Link a coding site below and its active days count too."}
        </p>
        {external.connected.length > 0 && (
          <button
            type="button"
            className="st-action-link am-sync"
            onClick={external.refresh}
            disabled={syncing}
          >
            <RefreshCw aria-hidden="true" /> {syncing ? "Updating" : "Update"}
          </button>
        )}
      </div>
      {failed.length > 0 && (
        <p className="st-small" role="status">
          Could not update {failed.map((p) => p.label).join(", ")}. Try again in a minute.
        </p>
      )}
    </section>
  );
}
