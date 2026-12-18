import { useState, useEffect, useCallback } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { studentContent } from "@/lib/studentContent";
import { ResumeData } from "@/pages/forge/types";

type SaveStatus = "idle" | "saving" | "saved" | "error";

export function useResume() {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const [savedData, setSavedData] = useState<ResumeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  // Load on mount
  useEffect(() => {
    if (!isLoaded) return;
    if (!user) {
      setLoading(false);
      return;
    }

    studentContent<{ data: ResumeData | null }>(getToken, { action: "resume_get" })
      .then(({ data }) => {
        if (data) setSavedData(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, isLoaded, getToken]);

  const save = useCallback(
    async (resumeData: ResumeData) => {
      if (!user) return;
      setSaveStatus("saving");
      let error: unknown = null;
      try {
        await studentContent(getToken, { action: "resume_save", data: resumeData });
      } catch (e) {
        error = e;
      }

      if (error) {
        setSaveStatus("error");
      } else {
        setSavedData(resumeData);
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2500);
      }
    },
    [user, getToken],
  );

  return { savedData, loading, save, saveStatus, isSignedIn: !!user };
}
