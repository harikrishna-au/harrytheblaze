import { useEffect } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { CANDIDATE_LOADED, CANDIDATE_SETTLED, useCandidateSync } from "@/app/candidateSync";
import { useCodingProgress } from "@/hooks/useCodingProgress";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { useSeAccess } from "@/hooks/useSeAccess";
import { loadActivityResults } from "@/lib/activityResults";
import { trackStudentEvent } from "@/lib/agents";
import type { SkillId } from "@/lib/companies";
import { countTime } from "./explored";
import {
  accountId,
  completeToday,
  publish,
  reloadSaved,
  saveScore,
  setSolver,
  useStudy,
} from "./store";

/** Set once someone has signed in here, so the next visit opens on "Sign in" and not "Create account". */
const HAS_ACCOUNT = "st_has_account";
export const hasAccountHere = () => {
  try {
    return localStorage.getItem(HAS_ACCOUNT) === "1";
  } catch {
    return false;
  }
};

/** An account made moments ago has nothing saved yet, so its owner goes straight on instead of waiting. */
const JUST_JOINED_MS = 2 * 60_000;
const justJoined = (createdAt?: Date | null) =>
  !!createdAt && Date.now() - createdAt.getTime() < JUST_JOINED_MS;

const skillOf = (activity: string): SkillId | null =>
  activity.startsWith("/game/communication") || activity === "/try/communication"
    ? "english"
    : activity.startsWith("/game/")
      ? "cognitive"
      : activity.startsWith("/ai-interview") || activity === "/try/interview"
        ? "interview"
        : null;

/** Connects the study store to the student's account. Mounted once, renders nothing. */
export function StudyLive() {
  useCandidateSync();
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const { isPremium, loading, tier, expiresAt, daysLeft } = usePremiumStatus();
  const { infyUntil } = useSeAccess();
  const { done, toggle } = useCodingProgress();
  const { setupDone } = useStudy();
  const uid = user?.id ?? null;
  const name = user?.fullName || user?.firstName || "";
  const isNew = justJoined(user?.createdAt);
  const email = user?.primaryEmailAddress?.emailAddress ?? "";

  useEffect(() => {
    if (!isLoaded) return;
    if (!uid) {
      publish({ user: null, ready: true, syncFailed: false });
      return;
    }
    try {
      localStorage.setItem(HAS_ACCOUNT, "1");
    } catch {
      /* they will see "Create account" first next time */
    }
    publish({
      user: { id: uid, name: name || email.split("@")[0] || "Student", email },
      // Someone new signed in: wait for their plan before deciding they have none.
      ...(accountId() !== uid ? { ready: isNew } : {}),
    });
    // `isNew` turns false as time passes. That must not send anyone back to waiting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, uid, name, email]);

  useEffect(() => (uid ? countTime(uid) : undefined), [uid]);

  useEffect(() => {
    const onSettled = (e: Event) => {
      reloadSaved();
      publish({ ready: true, syncFailed: !(e as CustomEvent<{ ok: boolean }>).detail.ok });
    };
    window.addEventListener(CANDIDATE_SETTLED, onSettled);
    window.addEventListener(CANDIDATE_LOADED, reloadSaved);
    window.addEventListener("htb-activity", reloadSaved);
    window.addEventListener("storage", reloadSaved);
    return () => {
      window.removeEventListener(CANDIDATE_SETTLED, onSettled);
      window.removeEventListener(CANDIDATE_LOADED, reloadSaved);
      window.removeEventListener("htb-activity", reloadSaved);
      window.removeEventListener("storage", reloadSaved);
    };
  }, []);

  // A plan already on this device is this student's own (candidateSync clears anyone else's), so nobody
  // with one waits for the server.
  useEffect(() => {
    if (uid && setupDone) publish({ ready: true });
  }, [uid, setupDone]);

  useEffect(() => {
    if (loading) return;
    publish({
      pass:
        isPremium && tier !== "free"
          ? { id: tier, until: expiresAt ? expiresAt.slice(0, 10) : null, daysLeft }
          : null,
    });
  }, [loading, isPremium, tier, expiresAt, daysLeft]);

  useEffect(() => {
    publish({
      infy: infyUntil
        ? {
            until: infyUntil.slice(0, 10),
            daysLeft: Math.max(0, Math.ceil((Date.parse(infyUntil) - Date.now()) / 86_400_000)),
          }
        : null,
    });
  }, [infyUntil]);

  useEffect(() => publish({ solved: [...done] }), [done]);
  useEffect(() => setSolver((id) => void toggle(id)), [toggle]);

  // Finishing a game, a communication round or an interview counts like a practice set.
  useEffect(() => {
    if (!uid) return;
    const onRecorded = (e: Event) => {
      const id = String((e as CustomEvent<{ activityId?: string }>).detail?.activityId ?? "");
      const skill = skillOf(id);
      if (!skill) return;
      const r = loadActivityResults(uid)[id];
      if (r?.lastScore != null && r.lastTotal) {
        saveScore(skill, Math.max(0, Math.min(r.lastScore, r.lastTotal)), r.lastTotal);
        trackStudentEvent(
          {
            kind: skill === "cognitive" ? "game_done" : "practice_done",
            topic: skill,
            score: r.lastScore,
            max_score: r.lastTotal,
          },
          () => getToken(),
        );
      } else completeToday(skill);
    };
    window.addEventListener("hb:activity-recorded", onRecorded);
    return () => window.removeEventListener("hb:activity-recorded", onRecorded);
  }, [uid, getToken]);

  return null;
}
