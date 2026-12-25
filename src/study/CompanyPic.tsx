import { Building2 } from "lucide-react";
import { COMPANIES, GENERAL, getCompany } from "@/lib/companies";
import { COMPANY_ICON } from "./companyIcons";
import { companyMonogram } from "./ui";
import "./companyPic.css";

/** A company by something students know it for, never its logo. Companies without a drawing show initials. */
export function CompanyPic({ id, size }: { id: string; size?: number }) {
  const icon = COMPANY_ICON[id];
  const name = getCompany(id)?.name ?? "";
  return (
    <span className="co-pic" style={{ background: icon?.bg, inlineSize: size }} aria-hidden="true">
      {icon ? (
        <svg viewBox="0 0 64 64">{icon.art}</svg>
      ) : id === GENERAL.id || !name ? (
        <Building2 />
      ) : (
        <b>{companyMonogram(name, id)}</b>
      )}
    </span>
  );
}

/** The one way to pick a company with pictures: the landing page and setup. */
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
        <label key={id} className="cp-card cpk">
          <input
            type="radio"
            className="sr"
            name={name}
            value={id}
            checked={value === id}
            onChange={() => onPick(id)}
          />
          <CompanyPic id={id} />
          <span>{id === GENERAL.id ? other : getCompany(id)?.name}</span>
        </label>
      ))}
    </>
  );
}
