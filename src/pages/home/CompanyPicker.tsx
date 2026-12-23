import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { track } from "@/lib/analytics";
import { COMPANIES } from "@/lib/companies";
import { readTarget } from "@/lib/targetCompany";

/** The first thing a visitor looks for: their own company, one tap from its rounds and practice. */
export default function CompanyPicker() {
  // Known from an ad link, a shared page or an earlier visit. It goes first.
  const [mine] = useState(() => readTarget()?.id);
  const list = [...COMPANIES].sort((a, b) => Number(b.id === mine) - Number(a.id === mine));
  return (
    <nav className="co-pick" aria-labelledby="co-pick-title" data-intro>
      <p id="co-pick-title">Which company are you preparing for?</p>
      <ul>
        {list.map((c) => (
          <li key={c.id}>
            <Link
              to={`/companies/${c.id}`}
              className={c.id === mine ? "on" : undefined}
              onClick={() => track("target_company_selected", { company: c.id, from: "home" })}
            >
              {c.name}
              {c.id === mine && <ArrowRight aria-hidden />}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
