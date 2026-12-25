import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown, LayoutGrid, Plus, X } from "lucide-react";
import {
  COMPANIES,
  GENERAL,
  OWN_ROUNDS,
  daysBetween,
  getCompany,
  isOwnCompany,
  todayISO,
} from "@/lib/companies";
import { STAGE_LABEL } from "./StageBar";
import {
  addOwnCompany,
  removeCompany,
  switchCompany,
  targetCompany,
  useStudy,
  type Profile,
} from "./store";
import { CompanyTile } from "./ui";
import "./company.css";

const dateLine = (drive: string | null) => {
  if (!drive) return "No date yet";
  const n = daysBetween(todayISO(), drive);
  return n > 0 ? `${n} ${n === 1 ? "day" : "days"} left` : n === 0 ? "Today" : "Date passed";
};
const profileLine = (id: string, p: Pick<Profile, "drive" | "stage">) =>
  [p.stage && STAGE_LABEL[p.stage], dateLine(p.drive), isOwnCompany(id) && "Rounds added by you"]
    .filter(Boolean)
    .join(" · ");

/** The company on screen. One tap shows the others and adds more. */
export function CompanySwitch({ wide = false }: { wide?: boolean }) {
  const s = useStudy();
  const company = targetCompany(s);
  const [open, setOpen] = useState(false);
  if (!s.user || !company) return null;
  return (
    <>
      <button
        type="button"
        className={`co-switch${wide ? " wide" : ""}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <CompanyTile name={company.name} id={company.id} size="sm" active />
        <span className="co-switch-t">
          <span className="sr">Company: </span>
          <strong>{company.id === GENERAL.id ? "General" : company.name}</strong>
          {wide && <small>{dateLine(s.drive)}</small>}
        </span>
        <ChevronDown aria-hidden="true" />
      </button>
      {open && <CompanySheet onClose={() => setOpen(false)} />}
    </>
  );
}

function CompanySheet({ onClose }: { onClose: () => void }) {
  const s = useStudy();
  const dialog = useRef<HTMLDialogElement>(null);
  const [adding, setAdding] = useState(false);
  const [dropping, setDropping] = useState<string | null>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const close = () => dialog.current?.close();
  const mine = [
    ...(s.company ? [{ id: s.company, p: { drive: s.drive, stage: s.stage } }] : []),
    ...Object.entries(s.profiles).map(([id, p]) => ({ id, p })),
  ];
  const has = new Set(mine.map((x) => x.id));
  const rest = [...COMPANIES, GENERAL].filter((c) => !has.has(c.id));

  return (
    <dialog
      ref={dialog}
      className="st-dialog co-sheet"
      aria-labelledby="co-h"
      onClose={onClose}
      {...({ closedby: "any" } as object)}
    >
      <div className="co-sheet-head">
        <h1 id="co-h">Your companies</h1>
        <button type="button" className="gu-x" aria-label="Close" onClick={close}>
          <X aria-hidden="true" />
        </button>
      </div>
      <ul className="co-mine">
        {mine.map(({ id, p }) => {
          const c = getCompany(id);
          if (!c) return null;
          const on = id === s.company;
          return (
            <li key={id}>
              <button
                type="button"
                className="co-row"
                aria-current={on ? "true" : undefined}
                onClick={() => {
                  switchCompany(id);
                  close();
                }}
              >
                <CompanyTile name={c.name} id={id} size="md" active={on} />
                <span className="st-row-main">
                  <span className="st-row-t">{id === GENERAL.id ? "General" : c.name}</span>
                  <span className="st-small">{profileLine(id, p)}</span>
                </span>
                {on && <Check aria-hidden="true" />}
              </button>
              {/* Its date and finished days go too, so it takes a second tap. */}
              {!on &&
                (dropping === id ? (
                  <button type="button" className="st-link" onClick={() => removeCompany(id)}>
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    className="gu-x"
                    aria-label={`Remove ${c.name} and its plan`}
                    onClick={() => setDropping(id)}
                  >
                    <X aria-hidden="true" />
                  </button>
                ))}
            </li>
          );
        })}
      </ul>
      <p className="st-micro">
        Your scores count for every company. Each keeps its own date and plan.
      </p>

      <section aria-labelledby="co-add-h" className="co-add">
        <h2 id="co-add-h">Add a company</h2>
        <div className="co-chips">
          {rest.map((c) => (
            <button
              key={c.id}
              type="button"
              className="co-chip"
              onClick={() => {
                switchCompany(c.id);
                close();
              }}
            >
              <Plus aria-hidden="true" /> {c.id === GENERAL.id ? "Not sure yet" : c.name}
            </button>
          ))}
          {!adding && (
            <button type="button" className="co-chip" onClick={() => setAdding(true)}>
              <Plus aria-hidden="true" /> Another company
            </button>
          )}
        </div>
        {adding && <OwnCompanyForm onDone={close} />}
      </section>

      <Link to="/more" className="co-all" onClick={close}>
        <LayoutGrid aria-hidden="true" /> Explore every tool on the site
      </Link>
    </dialog>
  );
}

/** Any other company: its name, and the rounds the student has been told about. */
function OwnCompanyForm({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState("");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const rounds = data.getAll("round").map(String);
    if (!/[a-z0-9]/i.test(name)) return setError("Type the company’s name.");
    if (!rounds.length) return setError("Tick at least one round.");
    addOwnCompany(name, rounds);
    onDone();
  };
  return (
    <form className="co-own" onSubmit={submit} noValidate>
      <label className="st-label" htmlFor="co-name">
        Company name
      </label>
      <input
        id="co-name"
        name="name"
        className="st-input"
        maxLength={40}
        autoComplete="off"
        autoFocus
      />
      <fieldset>
        <legend className="st-label">Which rounds did your college tell you about?</legend>
        <div className="co-picks">
          {OWN_ROUNDS.map((r) => (
            <label key={r.id}>
              <input type="checkbox" name="round" value={r.id} />
              <span>{r.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="st-err">
          {error}
        </p>
      )}
      <button type="submit" className="st-btn main wide">
        Add company
      </button>
      <p className="st-micro">
        We have no page for this company, so your plan follows the rounds you tick.
      </p>
    </form>
  );
}
