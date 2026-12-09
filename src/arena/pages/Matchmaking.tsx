import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Zap } from "lucide-react";
import { useSocket } from "@/arena/context/SocketContext";
import { useSessionAuth } from "@/arena/context/SessionAuthContext";
import { useMatchmaking } from "@/arena/context/MatchmakingContext";
import ActiveUserHeartbeat from "@/arena/components/ActiveUserHeartbeat";
import ArenaLoading from "@/arena/components/ArenaLoading";
import { toast } from "sonner";

const Matchmaking = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSessionAuth();
  const { socket, connected } = useSocket();
  const {
    phase,
    countdown,
    matchFound,
    matchedRoomId,
    matchedQuestion,
    queueStatus,
    joinQueue: ctxJoinQueue,
    leaveQueue,
  } = useMatchmaking();

  const locationState = location.state || { mode: "friendly", difficulty: "easy" };
  const [mode] = useState(locationState.mode || "friendly");
  const [difficulty] = useState(locationState.difficulty || "easy");

  const hasJoinedRef = useRef(false);

  // Join the queue once socket is connected
  useEffect(() => {
    if (!user || !socket || !connected || hasJoinedRef.current) return;
    hasJoinedRef.current = true;

    // Handle matchError — e.g. no questions available
    const onMatchError = (data: { message: string }) => {
      console.error("[Matchmaking] matchError:", data.message);
      toast.error(data.message || "Matchmaking failed. Please try again.");
      sessionStorage.removeItem("inQueue");
      hasJoinedRef.current = false;
      navigate("/arena");
    };
    socket.on("matchError", onMatchError);

    // Handle rejoin response
    const onQueueRejoined = (data: { waiting: boolean; mode?: string; difficulty?: string }) => {
      console.log("[Matchmaking] queueRejoined:", data);
      if (!data.waiting) {
        // Not in queue anymore — join fresh with current mode/difficulty
        ctxJoinQueue(mode, difficulty);
      }
      // waiting=true means backend re-added us to the in-memory queue — matchFound will fire
    };
    socket.once("queueRejoined", onQueueRejoined);

    const inQueue = sessionStorage.getItem("inQueue") === "1";
    if (inQueue) {
      console.log("[Matchmaking] Returning user — emitting rejoinQueue", mode);
      socket.emit("rejoinQueue", { type: mode });
    } else {
      console.log("[Matchmaking] New user — joining queue", mode, difficulty);
      ctxJoinQueue(mode, difficulty);
    }

    return () => {
      socket.off("matchError", onMatchError);
      socket.off("queueRejoined", onQueueRejoined);
      hasJoinedRef.current = false;
    };
  }, [user, socket, connected]); // eslint-disable-line react-hooks/exhaustive-deps

  // Navigate when match is found and we have a roomId
  useEffect(() => {
    if (matchedRoomId) {
      navigate(`/arena/session/${matchedRoomId}`, {
        state: { mode, difficulty, question: matchedQuestion },
      });
    }
  }, [matchedRoomId, matchedQuestion, navigate, mode, difficulty]);

  // Cancel queue handler
  const handleCancelQueue = () => {
    // Always allow navigation away, even if user/socket is missing
    if (socket && connected) {
      try {
        socket.emit("leaveQueue");
      } catch (e) {
        console.error("Error emitting leaveQueue:", e);
      }
    }

    sessionStorage.removeItem("inQueue");
    sessionStorage.removeItem("queueMode");
    sessionStorage.removeItem("queueDifficulty");
    hasJoinedRef.current = false;
    navigate("/arena");
  };

  const isChallenge = mode === "challenge";
  const accent = isChallenge ? "var(--coral-bright)" : "var(--teal-bright)";

  const subtitle = (
    <>
      <span
        className="capitalize px-2 py-0.5 rounded-full font-semibold"
        style={
          isChallenge
            ? {
                color: "var(--coral-bright)",
                background: "rgba(229,67,45,0.14)",
                border: "1px solid rgba(229,67,45,0.25)",
              }
            : {
                color: "var(--teal-bright)",
                background: "rgba(244,182,63,0.12)",
                border: "1px solid rgba(244,182,63,0.25)",
              }
        }
      >
        {isChallenge ? "Ranked" : "Friendly"}
      </span>
      <span className="capitalize px-2 py-0.5 rounded-full text-[var(--fg-dim)] border border-[var(--line)]">
        {difficulty}
      </span>
    </>
  );

  // ── Countdown phase ──
  if (phase === "countdown") {
    return (
      <>
        {user && <ActiveUserHeartbeat userId={user.id} />}
        <ArenaLoading
          title="Get ready"
          statusText="session starting"
          showProgress={false}
          centerpiece={
            <div
              className="ct-scene relative mb-10 flex items-center justify-center"
              style={{ width: 220, height: 150 }}
            >
              <div
                className="absolute w-44 h-44 rounded-full blur-3xl"
                style={{
                  background: "radial-gradient(circle, rgba(244,182,63,0.3), transparent 70%)",
                }}
              />
              <div
                key={countdown}
                className="font-display font-extrabold text-[7rem] leading-none ct-text-duel"
                style={{ animation: "ct-rise 0.4s ease both" }}
              >
                {countdown}
              </div>
            </div>
          }
        />
      </>
    );
  }

  // ── Matching phase ──
  return (
    <>
      {user && <ActiveUserHeartbeat userId={user.id} />}
      <ArenaLoading
        title={
          matchFound ? "Match found!" : connected ? "Finding a partner" : "Connecting to arena"
        }
        subtitle={subtitle}
        statusText={
          matchFound
            ? "Preparing your session"
            : connected
              ? "Searching the queue"
              : "Waiting for a connection"
        }
        showProgress={false}
      >
        {/* Live queue status — appears after first server tick (~5s) */}
        {queueStatus && !matchFound && (
          <div
            className="mt-7 w-full max-w-xs space-y-2 rounded-lg border border-[var(--line-strong)] bg-[var(--panel)] px-5 py-4 text-sm"
            role="status"
            aria-live="polite"
          >
            <div className="flex justify-between">
              <span className="text-[var(--fg-faint)]">Position</span>
              <span className="font-semibold text-[var(--fg)] tabular-nums">
                #{queueStatus.position} of {queueStatus.queueSize}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--fg-faint)]">Wait time</span>
              <span className="font-semibold text-[var(--fg)] tabular-nums">
                {queueStatus.waitSeconds < 60
                  ? `${queueStatus.waitSeconds}s`
                  : `${Math.floor(queueStatus.waitSeconds / 60)}m ${queueStatus.waitSeconds % 60}s`}
              </span>
            </div>
            {isChallenge && (
              <div className="flex justify-between">
                <span className="text-[var(--fg-faint)]">Rating window</span>
                <span className="font-semibold tabular-nums" style={{ color: accent }}>
                  ±{queueStatus.ratingWindow}
                </span>
              </div>
            )}
          </div>
        )}

        {matchFound && (
          <div
            className="mt-6 flex items-center gap-2 text-[var(--teal-bright)] font-semibold"
            style={{ animation: "ct-rise 0.4s ease both" }}
          >
            <Zap className="w-5 h-5 animate-bounce" />
            Opponent locked in
            <Zap className="w-5 h-5 animate-bounce" />
          </div>
        )}

        {!matchedRoomId && !matchFound && (
          <div className="mt-7 flex flex-col items-center gap-3">
            <p className="max-w-xs text-sm text-[var(--fg-dim)]">
              Stay here while we search. You can leave the queue at any time.
            </p>
            <button
              type="button"
              onClick={handleCancelQueue}
              className="min-h-11 rounded-lg border border-[var(--line-strong)] bg-[var(--panel)] px-6 py-2.5 text-sm font-semibold text-[var(--fg)] transition-colors hover:bg-[var(--wash-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fg)]"
            >
              Leave queue
            </button>
          </div>
        )}
      </ArenaLoading>
    </>
  );
};

export default Matchmaking;
