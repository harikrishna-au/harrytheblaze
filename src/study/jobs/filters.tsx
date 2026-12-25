import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown, Lock, SlidersHorizontal, X } from "lucide-react";
import { SearchBox } from "../SearchBox";
import "../filters.css";
import {
  GOOD,
  NO_FILTERS,
  STRONG,
  citiesOf,
  counter,
  findCities,
  modeOf,
  tally,
  type JobFilters,
  type ScoredJob,
} from "./match";

// ─── The address ─────────────────────────────────────────────────────────────

/** Filters live in the address, so a list can be shared and survives a refresh or the Back button. */
export function readFilters(p: URLSearchParams): JobFilters {
  const many = (k: string) => p.getAll(k).filter(Boolean);
  const num = (k: string) => Math.max(0, Number(p.get(k)) || 0);
  return {
    q: p.get("q") ?? "",
    type: many("type"),
    mode: many("mode"),
    city: many("city"),
    pay: num("pay"),
    match: num("match"),
    days: num("days"),
    fresher: p.get("fresher") === "1",
  };
}
export function writeFilters(p: URLSearchParams, f: JobFilters) {
  const next = new URLSearchParams(p);
  for (const k of Object.keys(NO_FILTERS)) next.delete(k);
  if (f.q) next.set("q", f.q);
  for (const k of ["type", "mode", "city"] as const) f[k].forEach((v) => next.append(k, v));
  for (const k of ["pay", "match", "days"] as const) if (f[k]) next.set(k, String(f[k]));
  if (f.fresher) next.set("fresher", "1");
  return next;
}

// ─── The groups ──────────────────────────────────────────────────────────────

type GroupId = "match" | "place" | "type" | "pay" | "days";
interface Group {
  id: GroupId;
  label: string;
  /** What taking this filter off is called. */
  any: string;
  off: Partial<JobFilters>;
  /** What is picked, for the button. Empty when nothing is. */
  picked: (f: JobFilters) => string[];
}

const PAYS = [3, 5, 8, 12];
const DAYS: [number, string][] = [
  [3, "Last 3 days"],
  [7, "Last week"],
  [30, "Last month"],
];
const GROUPS: Group[] = [
  {
    id: "match",
    label: "Match",
    any: "Any match",
    off: { match: 0 },
    picked: (f) =>
      f.match
        ? [f.match === STRONG ? "Strong match" : f.match === GOOD ? "Good match" : `${f.match}+`]
        : [],
  },
  {
    id: "place",
    label: "Place",
    any: "Any place",
    off: { mode: [], city: [] },
    picked: (f) => [...f.city, ...f.mode],
  },
  {
    id: "type",
    label: "Job type",
    any: "Any job type",
    off: { type: [] },
    picked: (f) => f.type,
  },
  {
    id: "pay",
    label: "Pay",
    any: "Any pay",
    off: { pay: 0 },
    picked: (f) => (f.pay ? [`₹${f.pay} LPA+`] : []),
  },
  {
    id: "days",
    label: "Posted",
    any: "Posted any time",
    off: { days: 0 },
    picked: (f) => (f.days ? [DAYS.find(([n]) => n === f.days)?.[1] ?? `Last ${f.days} days`] : []),
  },
];

/** Match comes first for those who can use it, last for those who cannot. */
const groupsFor = (hasPass: boolean) => (hasPass ? GROUPS : [...GROUPS.slice(1), GROUPS[0]]);

/** How many of the filter buttons are on. The search box is not one of them. */
export const filtersOn = (f: JobFilters) =>
  GROUPS.filter((g) => g.picked(f).length).length + (f.fresher ? 1 : 0);

/** Which single filter to take off to see roles again, most roles first. */
export function waysOut(rows: ScoredJob[], f: JobFilters) {
  const tries: { label: string; off: Partial<JobFilters> }[] = [
    ...GROUPS.filter((g) => g.picked(f).length).map((g) => ({ label: g.any, off: g.off })),
    ...(f.fresher ? [{ label: "Any experience", off: { fresher: false } }] : []),
    ...(f.q.trim() ? [{ label: `Without “${f.q.trim()}”`, off: { q: "" } }] : []),
  ];
  return tries
    .map((t) => ({ ...t, n: counter(rows, f, t.off)({}) }))
    .filter((t) => t.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);
}

export interface FilterProps {
  /** The roles being filtered, for the count beside each choice. */
  rows: ScoredJob[];
  f: JobFilters;
  set: (patch: Partial<JobFilters>) => void;
  /** How many roles fit right now. */
  found: number;
  hasPass: boolean;
  /** The student has told us their skills. */
  ready: boolean;
  onAddSkills: () => void;
}

const flip = (l: string[], v: string) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
const roles = (n: number) => `${n} ${n === 1 ? "role" : "roles"}`;

function Choice({
  type,
  name,
  on,
  n,
  onPick,
  children,
}: {
  type: "checkbox" | "radio";
  name?: string;
  on: boolean;
  /** Roles this choice would show, with the other filters as they are. */
  n: number;
  onPick: () => void;
  children: ReactNode;
}) {
  return (
    <label className={n || on ? undefined : "empty"}>
      <input type={type} name={name} checked={on} onChange={onPick} />
      <span>
        {children} <small>{n}</small>
        <span className="sr">{n === 1 ? "role" : "roles"}</span>
      </span>
    </label>
  );
}

function Part({ title, bare, children }: { title: string; bare?: boolean; children: ReactNode }) {
  return (
    <fieldset className="jb-set">
      <legend className={bare ? "sr" : undefined}>{title}</legend>
      {children}
    </fieldset>
  );
}

const FEW_CITIES = 10;
function Cities({ rows, f, set, bare }: FilterProps & { bare?: boolean }) {
  const [text, setText] = useState("");
  const [all, setAll] = useState(false);
  const names = tally(
    rows.map((r) => r.job),
    citiesOf,
  ).map(([c]) => c);
  // A city picked in a shared link stays on show, even when no open role is there any more.
  const every = [...names, ...f.city.filter((c) => !names.includes(c))];
  if (!every.length) return null;
  const long = every.length > FEW_CITIES;
  const shown = text.trim()
    ? findCities(every, text)
    : all || !long
      ? every
      : every.filter((c, i) => i < FEW_CITIES || f.city.includes(c));
  const count = counter(rows, f, { city: [] });
  return (
    <Part title="City" bare={bare}>
      {long && (
        <SearchBox
          small
          value={text}
          onChange={setText}
          label="Find a city"
          placeholder="Find a city"
        />
      )}
      <div className="jb-picks">
        {shown.map((c) => (
          <Choice
            key={c}
            type="checkbox"
            on={f.city.includes(c)}
            n={count({ city: [c] })}
            onPick={() => set({ city: flip(f.city, c) })}
          >
            {c}
          </Choice>
        ))}
      </div>
      {shown.length === 0 && <p className="st-small">No open role in “{text.trim()}” right now.</p>}
      {long && !text.trim() && (
        <button type="button" className="st-link st-small" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `All ${every.length} cities`}
        </button>
      )}
    </Part>
  );
}

/** The choices of one group. `bare` when its name is already on the panel around it. */
function Fields({ id, bare, ...p }: FilterProps & { id: GroupId; bare?: boolean }) {
  const { rows, f, set } = p;
  const name = useId();
  const one = (title: string, key: "match" | "pay" | "days", items: [number, string][]) => {
    const count = counter(rows, f, { [key]: 0 });
    return (
      <Part title={title} bare={bare}>
        <div className="jb-picks">
          {items.map(([n, label]) => (
            <Choice
              key={n}
              type="radio"
              name={name}
              on={f[key] === n}
              n={count({ [key]: n })}
              onPick={() => set({ [key]: n })}
            >
              {label}
            </Choice>
          ))}
        </div>
      </Part>
    );
  };
  const many = (title: string, key: "type" | "mode", values: string[], hide?: boolean) => {
    const count = counter(rows, f, { [key]: [] });
    return (
      <Part title={title} bare={hide}>
        <div className="jb-picks">
          {[...values, ...f[key].filter((v) => !values.includes(v))].map((v) => (
            <Choice
              key={v}
              type="checkbox"
              on={f[key].includes(v)}
              n={count({ [key]: [v] })}
              onPick={() => set({ [key]: flip(f[key], v) })}
            >
              {v}
            </Choice>
          ))}
        </div>
      </Part>
    );
  };
  const jobs = rows.map((r) => r.job);

  if (id === "match") {
    if (p.hasPass && p.ready)
      return one("Match", "match", [
        [0, "Any"],
        [GOOD, `Good, ${GOOD}+`],
        [STRONG, `Strong, ${STRONG}+`],
      ]);
    return (
      <Part title="Match" bare={bare}>
        <p className="st-small">
          {p.hasPass
            ? "Tell us your skills, then see only the roles that fit them."
            : "With a pass you can see only the roles that fit your skills."}
        </p>
        {p.hasPass ? (
          <button type="button" className="st-link" onClick={p.onAddSkills}>
            Add my skills
          </button>
        ) : (
          <Link to="/pass?return_to=%2Fhiring" className="st-link">
            See passes
          </Link>
        )}
      </Part>
    );
  }
  if (id === "place") {
    const modes = tally(jobs, (j) => [modeOf(j)]).map(([v]) => v);
    return (
      <>
        {(modes.length > 0 || f.mode.length > 0) && many("Where you work", "mode", modes)}
        <Cities {...p} />
      </>
    );
  }
  if (id === "type")
    return many(
      "Job type",
      "type",
      tally(jobs, (j) => [j.type]).map(([v]) => v),
      bare,
    );
  if (id === "pay")
    return (
      <>
        {one("Pay", "pay", [[0, "Any"], ...PAYS.map((n): [number, string] => [n, `₹${n} LPA+`])])}
        <p className="st-small">Roles that do not state their pay show only under Any.</p>
      </>
    );
  return one("Posted", "days", [[0, "Any time"], ...DAYS]);
}

function FresherButton({ f, set }: Pick<FilterProps, "f" | "set">) {
  return (
    <button
      type="button"
      className="st-pill"
      aria-pressed={f.fresher}
      onClick={() => set({ fresher: !f.fresher })}
    >
      {f.fresher && <Check aria-hidden="true" />} No experience asked
    </button>
  );
}

// ─── On the page ─────────────────────────────────────────────────────────────

/** One filter button. On a wide screen its choices open right under it. */
function Pill({
  group,
  open,
  onOpen,
  onClose,
  ...p
}: FilterProps & { group: Group; open: boolean; onOpen: () => void; onClose: () => void }) {
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const picked = group.picked(p.f);
  const locked = group.id === "match" && !p.hasPass;

  // Keep the panel inside the bar, and its choices short enough that "Show roles" stays on screen.
  useLayoutEffect(() => {
    const el = panel.current;
    const bar = wrap.current?.closest(".jb-bar-row");
    if (!open || !el || !bar || !wrap.current) return;
    const place = () => {
      const start = wrap.current!.getBoundingClientRect().left;
      const room = bar.getBoundingClientRect().right - start;
      el.style.insetInlineStart = `${Math.min(0, room - el.offsetWidth)}px`;
    };
    place();
    const body = el.firstElementChild as HTMLElement;
    const foot = el.offsetHeight - body.offsetHeight;
    const below = window.innerHeight - wrap.current.getBoundingClientRect().bottom - foot - 24;
    body.style.maxBlockSize = `${Math.min(480, Math.max(220, below))}px`;
    el.scrollIntoView({ block: "nearest" });
    const watch = new ResizeObserver(place);
    watch.observe(bar);
    return () => watch.disconnect();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open, onClose]);

  return (
    <div
      ref={wrap}
      className="st-pill-wrap"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.preventDefault();
        onClose();
        button.current?.focus();
      }}
      onBlur={(e) => {
        if (open && e.relatedTarget && !wrap.current?.contains(e.relatedTarget)) onClose();
      }}
    >
      <button
        ref={button}
        type="button"
        className={`st-pill${picked.length ? " on" : ""}`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={open ? onClose : onOpen}
      >
        {locked && <Lock aria-hidden="true" />}
        {picked.length > 0 && <span className="sr">{group.label}: </span>}
        <span className="st-pill-text">{picked[0] ?? group.label}</span>
        {picked.length > 1 && <span>+{picked.length - 1}</span>}
        <ChevronDown aria-hidden="true" className="st-chev" />
      </button>
      {open && (
        <div ref={panel} id={id} className="jb-pop" role="group" aria-label={group.label}>
          <div className="jb-pop-body">
            <Fields {...p} id={group.id} bare />
          </div>
          <div className="jb-pop-foot">
            <button
              type="button"
              className="st-link st-small"
              hidden={!picked.length}
              onClick={() => {
                p.set(group.off);
                button.current?.focus();
              }}
            >
              Clear
            </button>
            <button
              type="button"
              className="st-btn"
              onClick={() => {
                onClose();
                button.current?.focus();
              }}
            >
              {p.found ? `Show ${roles(p.found)}` : "No roles fit"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** On a phone the choices open as a sheet: one group from its button, or all of them. */
function Sheet({
  show,
  onClose,
  ...p
}: FilterProps & { show: Group | "all"; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const done = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const close = () => dialog.current?.close();
  const all = show === "all";
  const some = all ? filtersOn(p.f) > 0 : show.picked(p.f).length > 0;
  const props = {
    ...p,
    onAddSkills: () => {
      close();
      p.onAddSkills();
    },
  };
  return (
    <dialog
      ref={dialog}
      className="st-dialog jb-dialog"
      aria-labelledby="fs-h"
      onClose={onClose}
      // The dialog has no padding, so a tap on the dialog itself is a tap outside the sheet.
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="jb-dialog-head">
        <h1 id="fs-h">{all ? "Filters" : show.label}</h1>
        <button type="button" className="gu-x" aria-label="Close filters" onClick={close}>
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="jb-dialog-body">
        {all ? (
          <>
            {groupsFor(p.hasPass).map((g) => (
              <div key={g.id} className="jb-part">
                <Fields {...props} id={g.id} />
              </div>
            ))}
            <div className="jb-part">
              <Part title="Experience">
                <FresherButton f={p.f} set={p.set} />
              </Part>
            </div>
          </>
        ) : (
          <div className="jb-part">
            <Fields {...props} id={show.id} bare />
          </div>
        )}
      </div>
      <div className="jb-dialog-foot">
        {some && (
          <button
            type="button"
            className="st-btn"
            onClick={() => {
              p.set(all ? { ...NO_FILTERS, q: p.f.q } : show.off);
              done.current?.focus();
            }}
          >
            {all ? "Clear all" : "Clear"}
          </button>
        )}
        <button ref={done} type="button" className="st-btn main" onClick={close}>
          {p.found ? `Show ${roles(p.found)}` : "No roles fit"}
        </button>
      </div>
    </dialog>
  );
}

export function FilterBar(p: FilterProps) {
  const [open, setOpen] = useState<GroupId | null>(null);
  const [sheet, setSheet] = useState<Group | "all" | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const on = filtersOn(p.f);
  const closePanel = useRef(() => setOpen(null)).current;
  return (
    <div className="jb-bar-row" role="group" aria-label="Filters">
      <button type="button" className="st-pill jb-all" onClick={() => setSheet("all")}>
        <SlidersHorizontal aria-hidden="true" /> Filters
        {on > 0 && (
          <span className="jb-count">
            {on}
            <span className="sr"> on</span>
          </span>
        )}
      </button>
      <div className="jb-pills" ref={row}>
        {groupsFor(p.hasPass).map((g) => (
          <Pill
            key={g.id}
            {...p}
            group={g}
            open={open === g.id}
            onOpen={() =>
              window.matchMedia("(min-width: 720px)").matches ? setOpen(g.id) : setSheet(g)
            }
            onClose={closePanel}
          />
        ))}
        <FresherButton f={p.f} set={p.set} />
        {on > 0 && (
          <button
            type="button"
            className="st-link st-small st-pill-clear"
            onClick={() => {
              p.set({ ...NO_FILTERS, q: p.f.q });
              row.current?.querySelector("button")?.focus();
            }}
          >
            Clear all
          </button>
        )}
      </div>
      {sheet && <Sheet {...p} show={sheet} onClose={() => setSheet(null)} />}
    </div>
  );
}
