import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { Company } from "@/lib/companies";
import { matchCompany } from "@/lib/targetCompany";

interface Job {
  id: string;
  code: string | null;
  title: string;
  company: string;
  location: string | null;
  package_lpa: string | null;
}

/** Up to three open jobs at one company. Empty when there are none, or when they cannot be loaded. */
export function useOpenJobs(company: Company) {
  const [jobs, setJobs] = useState<Job[]>([]);
  useEffect(() => {
    let live = true;
    setJobs([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the jobs table is not in the generated types
    (supabase as any)
      .from("jobs")
      .select("id,code,title,company,location,package_lpa")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .then(({ data }: { data: Job[] | null }) => {
        if (live)
          setJobs(
            (data ?? []).filter((j) => matchCompany(j.company)?.id === company.id).slice(0, 3),
          );
      });
    return () => {
      live = false;
    };
  }, [company.id]);
  return jobs;
}

/** Open jobs at one company. Shows nothing when there are none. */
export default function CompanyJobs({ company }: { company: Company }) {
  const jobs = useOpenJobs(company);
  if (!jobs.length) return null;
  return (
    <section className="ws-panel" aria-labelledby="co-jobs-h">
      <div className="ws-panel-h">
        <h2 id="co-jobs-h" className="ws-h2">
          Open at {company.name}
        </h2>
        <Link to="/hiring" className="ws-link">
          All jobs
        </Link>
      </div>
      <ul className="ws-target">
        {jobs.map((j) => (
          <li key={j.id}>
            <Link to={`/placement/${j.code || j.id}`}>
              <span>{j.title}</span>
              <span className="ws-faint">
                {[j.location, j.package_lpa].filter(Boolean).join(" · ")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
