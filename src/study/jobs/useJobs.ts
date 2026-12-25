import { useCallback, useEffect, useMemo, useState } from "react";
import { useResume } from "@/hooks/useResume";
import { supabase } from "@/integrations/supabase/client";
import { useStudy } from "../store";
import type { Job, JobProfile } from "./match";

const COLUMNS =
  "id,code,title,company,type,location,skills_required,description,apply_url,package_lpa,created_at,details";

/** Every active role, newest first. */
export function useJobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const load = useCallback(async () => {
    setState("loading");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the jobs table is not in the generated types
    const { data, error } = await (supabase as any)
      .from("jobs")
      .select(COLUMNS)
      .eq("active", true)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("Jobs failed to load", error);
      setState("error");
      return;
    }
    setJobs((data as Job[]) ?? []);
    setState("ready");
  }, []);
  useEffect(() => void load(), [load]);
  return { jobs, state, load };
}

/** What a student is matched on: the skills they picked, plus the ones on their saved resume. */
export function useJobProfile(): JobProfile & { fromResume: string[] } {
  const { jobs } = useStudy();
  const { savedData } = useResume();
  return useMemo(() => {
    const s = savedData?.skills;
    const fromResume = [...(s?.languages ?? []), ...(s?.technical ?? []), ...(s?.tools ?? [])]
      .map((x) => x.trim())
      .filter(Boolean);
    return {
      skills: [...new Set([...jobs.skills, ...fromResume])],
      types: jobs.types,
      cities: jobs.cities,
      fromResume,
    };
  }, [jobs, savedData]);
}

/** Students without a pass see scores on this many of the newest roles. */
export const FREE_SCORES = 3;
