import { COMPANIES, GENERAL, getCompany } from "@/lib/companies";
import "./companyPicker.css";

/**
 * The one way to pick a company: the landing page and setup. Each is its name in our own big letters, grey
 * until it is picked. Never a logo, a company's own lettering, or its colours.
 */
export function CompanyPicker({
  name,
  value,
  onPick,
  other,
  extra = [],
}: {
  name: string;
  value: string;
  onPick: (id: string) => void;
  /** What the last choice says. */
  other: string;
  /** Companies the student added. */
  extra?: string[];
}) {
  return (
    <>
      {[...COMPANIES.map((c) => c.id), ...extra, GENERAL.id].map((id) => (
        <label key={id} className="cpk">
          <input
            type="radio"
            className="sr"
            name={name}
            value={id}
            checked={value === id}
            onChange={() => onPick(id)}
          />
          <span>{id === GENERAL.id ? other : getCompany(id)?.name}</span>
        </label>
      ))}
    </>
  );
}
