import { arenaFetch } from "@/arena/lib/arenaFetch";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useSessionAuth } from "@/arena/context/SessionAuthContext";
import { useSocket } from "@/arena/context/SocketContext";
import { API_ENDPOINTS } from "@/arena/lib/api";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Copy, Check, Link, Users, Loader2, Lock } from "lucide-react";

type Difficulty = "easy" | "medium" | "hard";
type Mode = "friendly" | "challenge";

interface RoomState {
  code: string;
  roomId: string;
  mode: Mode;
  difficulty: Difficulty;
  question: unknown;
}

const PrivateRoom = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionToken } = useSessionAuth();
  const { socket } = useSocket();

  // If navigated here with existing room state, go straight to waiting view
  const preloaded = location.state as RoomState | null;

  const [mode, setMode] = useState<Mode>(preloaded?.mode ?? "friendly");
  const [difficulty, setDifficulty] = useState<Difficulty>(preloaded?.difficulty ?? "easy");
  const [creating, setCreating] = useState(false);
  const [roomState, setRoomState] = useState<RoomState | null>(preloaded ?? null);
  const [copied, setCopied] = useState(false);
  const [friendJoined, setFriendJoined] = useState(false);
  const hasListened = useRef(false);

  // Listen for matchFound once the room is created
  useEffect(() => {
    if (!socket || !roomState || hasListened.current) return;
    hasListened.current = true;

    const onMatchFound = (data: { roomId: string; question?: unknown }) => {
      if (data.roomId !== roomState.roomId) return;
      setFriendJoined(true);
      setTimeout(() => {
        navigate(`/arena/session/${roomState.roomId}`, {
          state: {
            mode: roomState.mode,
            difficulty: roomState.difficulty,
            question: data.question ?? roomState.question,
          },
        });
      }, 1500);
    };

    socket.on("matchFound", onMatchFound);
    return () => {
      socket.off("matchFound", onMatchFound);
      hasListened.current = false;
    };
  }, [socket, roomState, navigate]);

  const handleCreate = async () => {
    if (!sessionToken) {
      toast.error("Sign in to create a private room.");
      return;
    }
    setCreating(true);
    try {
      const res = await arenaFetch(API_ENDPOINTS.INVITE_CREATE, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ mode, difficulty }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create room");
        setCreating(false);
        return;
      }
      setRoomState({
        code: data.code,
        roomId: data.roomId,
        mode,
        difficulty,
        question: data.question,
      });
    } catch {
      toast.error("Network error");
    } finally {
      setCreating(false);
    }
  };

  const handleCancel = async () => {
    if (roomState && sessionToken) {
      try {
        await arenaFetch(`${API_ENDPOINTS.INVITE_BASE}/room/${roomState.roomId}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
      } catch {
        /* best-effort */
      }
    }
    navigate("/arena");
  };

  const copyCode = () => {
    if (!roomState) return;
    navigator.clipboard.writeText(roomState.code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const copyLink = () => {
    if (!roomState) return;
    navigator.clipboard
      .writeText(`${window.location.origin}/arena/join/${roomState.code}`)
      .then(() => {
        toast.success("Link copied!");
      });
  };

  const difficultyOptions: Difficulty[] = ["easy", "medium", "hard"];
  const modeOptions: { value: Mode; label: string }[] = [
    { value: "friendly", label: "Collaborative" },
    { value: "challenge", label: "Competitive" },
  ];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -right-[10%] w-[60%] h-[60%] rounded-full blur-[120px] bg-primary/10" />
      </div>

      <div className="relative z-10 bg-card border border-border rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-lg text-center">
        {!roomState ? (
          /* ── Setup: pick mode + difficulty ── */
          <>
            <div className="w-16 h-16 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center mx-auto mb-5">
              <Lock className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-1">Private Room</h2>
            <p className="text-muted-foreground text-sm mb-7">
              Create a room and send the invite code to a friend.
            </p>

            <div className="space-y-4 text-left mb-7">
              <div>
                <p className="text-xs font-semibold text-foreground mb-2 uppercase tracking-wide">
                  Mode
                </p>
                <div className="flex gap-2">
                  {modeOptions.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      onClick={() => setMode(o.value)}
                      aria-pressed={mode === o.value}
                      className={`flex-1 min-h-11 px-3 py-2 rounded-lg text-sm font-semibold border-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary
                        ${
                          mode === o.value
                            ? "bg-primary/10 border-primary text-foreground"
                            : "bg-card border-border text-muted-foreground hover:border-foreground/50"
                        }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground mb-2 uppercase tracking-wide">
                  Difficulty
                </p>
                <div className="flex gap-2">
                  {difficultyOptions.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      aria-pressed={difficulty === d}
                      className={`flex-1 min-h-11 px-3 py-2 rounded-lg text-sm font-semibold capitalize border-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary
                        ${
                          difficulty === d
                            ? "bg-primary/10 border-primary text-foreground"
                            : "bg-card border-border text-muted-foreground hover:border-foreground/50"
                        }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Button
              onClick={handleCreate}
              disabled={creating}
              size="lg"
              variant="default"
              className="w-full min-h-12 gap-2 font-semibold"
            >
              {creating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              {creating ? "Creating…" : "Create Room"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="mt-3 text-muted-foreground w-full"
              onClick={() => navigate("/arena")}
            >
              Cancel
            </Button>
          </>
        ) : friendJoined ? (
          /* ── Friend joined ── */
          <div className="animate-fade-in space-y-4 py-4">
            <div className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center mx-auto">
              <Users className="w-8 h-8 text-[var(--ok)]" />
            </div>
            <h2 className="text-2xl font-bold text-foreground">Friend joined!</h2>
            <p className="text-muted-foreground text-sm">Starting session…</p>
          </div>
        ) : (
          /* ── Waiting for opponent ── */
          <>
            <div className="w-16 h-16 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center mx-auto mb-5">
              <Link className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-1">Private Room</h2>
            <p className="text-muted-foreground text-sm mb-6">Share this code with your friend</p>

            <div className="space-y-3 mb-6">
              <div className="flex items-center justify-between gap-2 bg-muted/50 border border-border/50 rounded-xl px-4 py-3">
                <span className="font-mono text-3xl font-bold tracking-[0.25em] text-foreground">
                  {roomState.code}
                </span>
                <button
                  type="button"
                  aria-label={copied ? "Code copied" : "Copy room code"}
                  onClick={copyCode}
                  className="p-2 rounded-lg hover:bg-[var(--wash-2)] transition-colors text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-[var(--ok)]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
              <Button variant="outline" size="sm" className="w-full gap-2" onClick={copyLink}>
                <Link className="w-3.5 h-3.5" />
                Copy invite link
              </Button>
            </div>

            <div className="flex items-center justify-center gap-3 mb-6 text-sm text-muted-foreground">
              <span className="capitalize font-medium text-foreground/70">{roomState.mode}</span>
              <span className="text-border">•</span>
              <span className="capitalize font-medium text-foreground/70">
                {roomState.difficulty}
              </span>
            </div>

            <div className="flex items-center justify-center gap-2 mb-6">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
              </span>
              <span className="text-sm text-muted-foreground" role="status">
                Waiting for your friend to join…
              </span>
            </div>

            <Button variant="outline" size="sm" onClick={handleCancel}>
              Close room
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default PrivateRoom;
