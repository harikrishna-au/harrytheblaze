import { COMPANIES, getCompany, type Company } from "@/lib/companies";

/**
 * The company a visitor came for. Set by job, company and landing pages, and kept on this device so it
 * survives sign-up and the first-run questions.
 */
const KEY = "htb_target_company_v1";
export const TARGET_CHANGED = "htb:target-changed";

const words = (v: string) =>
  ` ${v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;

const ALIASES: Record<string, string[]> = {
  tcs: ["tcs", "tata consultancy services"],
  hcltech: ["hcltech", "hcl tech", "hcl technologies", "hcl"],
};

/** Finds the company we have preparation for from a job's free-text company name. */
export function matchCompany(name: string | null | undefined): Company | undefined {
  if (!name) return undefined;
  const text = words(name);
  return COMPANIES.find((c) =>
    [c.name, ...(ALIASES[c.id] ?? [])].some((alias) => text.includes(words(alias))),
  );
}

export function rememberTarget(id: string) {
  if (!getCompany(id)) return;
  try {
    if (localStorage.getItem(KEY) === id) return;
    localStorage.setItem(KEY, id);
  } catch {
    /* the current page still works */
  }
  window.dispatchEvent(new Event(TARGET_CHANGED));
}

export function readTarget(): Company | undefined {
  try {
    return getCompany(localStorage.getItem(KEY) ?? undefined);
  } catch {
    return undefined;
  }
}

/** Each company's own communication round. Results are saved under the same path. */
export const COMMUNICATION_ROUND: Record<string, string> = {
  accenture: "/game/communication",
  cognizant: "/game/communication-p2",
  capgemini: "/game/communication-capgemini",
};

/** Opens the company's diagnostic directly. */
export const diagnosticPath = (id: string) => `/plan?company=${id}&diagnostic=1`;
