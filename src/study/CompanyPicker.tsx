import { useState, type CSSProperties } from "react";
import { COMPANIES } from "@/lib/companies";
import { CompanyTile } from "./ui";
import "./picker.css";

/** Choose the company to prepare for: real radio buttons, drawn as cards with each company’s picture. */
export function CompanyPicker({
  legend,
  value,
  onPick,
  error,
  compact,
}: {
  legend: string;
  value: string;
  onPick: (id: string) => void;
  error?: string;
  /** Small cards, four and three across on a phone, so what follows is still on screen. */
  compact?: boolean;
}) {
  // Only a choice made here and now gets the burst, not one that was already saved.
  const [picked, setPicked] = useState("");
  return (
    <div className={compact ? "cp-wrap compact" : "cp-wrap"}>
      <fieldset
        className="cp-grid"
        aria-invalid={!!error}
        aria-describedby={error ? "company-error" : undefined}
      >
        <legend>{legend}</legend>
        {COMPANIES.map((c, i) => (
          <label key={c.id} className="cp-card" style={{ "--i": i } as CSSProperties}>
            <input
              type="radio"
              name="company"
              value={c.id}
              checked={value === c.id}
              onChange={() => {
                setPicked(c.id);
                onPick(c.id);
              }}
            />
            <span className="cp-pic">
              <CompanyTile name={c.name} id={c.id} size="xl" />
              {picked === c.id && value === c.id && (
                <span className="cp-burst" aria-hidden="true">
                  {Array.from({ length: 8 }, (_, n) => (
                    <i key={n} style={{ "--n": n } as CSSProperties} />
                  ))}
                </span>
              )}
            </span>
            <span className="cp-name">{c.name}</span>
            <span className="st-micro">{c.rounds.length} rounds</span>
          </label>
        ))}
      </fieldset>
      {error && (
        <p id="company-error" role="alert" className="st-err">
          {error}
        </p>
      )}
    </div>
  );
}
