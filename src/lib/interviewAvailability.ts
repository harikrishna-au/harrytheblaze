import { useEffect, useState } from "react";

const API_BASE_URL = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/$/, "");

/** Older deployments return 404; keep new rounds closed until the service is updated. */
export function useScenarioInterviewAvailable(enabled = true) {
  const [available, setAvailable] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!enabled || !API_BASE_URL) {
      setChecking(false);
      return;
    }
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 5000);
    fetch(`${API_BASE_URL}/api/interview/capabilities`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return false;
        const data = await response.json();
        return (
          Array.isArray(data.types) &&
          data.types.includes("case_study") &&
          data.types.includes("group_discussion")
        );
      })
      .then((ready) => {
        if (active) setAvailable(ready);
      })
      .catch(() => {
        if (active) setAvailable(false);
      })
      .finally(() => {
        clearTimeout(timeout);
        if (active) setChecking(false);
      });
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [enabled]);

  return { available, checking };
}
