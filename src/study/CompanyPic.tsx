import type { CSSProperties } from "react";
import { COMPANIES, GENERAL, getCompany } from "@/lib/companies";
import { companyMonogram } from "./ui";
import "./companyPic.css";

/** The ground each picture stands on. They are drawn on white, which this shows through, like Icon3d. */
const GROUND: Record<string, string> = {
  infosys: "#e0f0f4",
  accenture: "#f1e6f7",
  cognizant: "#e4ebf9",
  tcs: "#dff1ea",
  wipro: "#fff0cf",
  capgemini: "#e0effb",
  hcltech: "#e8e6fa",
  [GENERAL.id]: "#f3ebdf",
};

/**
 * A company by something students know it for, never its logo, letters or colours. Files are in
 * public/icons3d as co-<id>.webp. Companies a student added show initials.
 */
export function CompanyPic({ id, size }: { id: string; size?: number }) {
  const ground = GROUND[id];
  return (
    <span
      className="co-pic"
      style={{ "--ground": ground, inlineSize: size } as CSSProperties}
      aria-hidden="true"
    >
      {ground ? (
        <img
          src={`/icons3d/co-${id === GENERAL.id ? "other" : id}.webp`}
          alt=""
          width={160}
          height={160}
          decoding="async"
          // Offline, or an old copy of the page: the colour alone, never a broken picture.
          onError={(e) => {
            e.currentTarget.hidden = true;
          }}
        />
      ) : (
        <b>{companyMonogram(getCompany(id)?.name ?? "", id)}</b>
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
        <label key={id} className="cpk">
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
