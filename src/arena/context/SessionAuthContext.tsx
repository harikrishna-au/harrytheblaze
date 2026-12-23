import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { resetArenaToken, setArenaToken } from "@/arena/lib/arenaFetch";
import { disconnectSocket } from "@/arena/lib/socket";

interface SessionAuthContextValue {
  user: any;
  sessionToken: string | null;
  loading: boolean;
  refreshToken: () => Promise<void>;
}

const SessionAuthContext = createContext<SessionAuthContextValue>({
  user: null,
  sessionToken: null,
  loading: true,
  refreshToken: async () => {},
});

export const SessionAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoaded: userLoaded } = useUser();
  const { getToken, isLoaded: authLoaded, isSignedIn, userId } = useAuth();
  const [tokenState, setTokenState] = useState<{ userId: string; token: string | null } | null>(
    null,
  );
  const [tokenLoading, setTokenLoading] = useState(true);
  // Changes with the account and on unmount, so a slow refresh cannot apply an old token.
  const session = useRef(0);
  const sessionToken = isSignedIn && userId === tokenState?.userId ? tokenState.token : null;

  useEffect(() => {
    if (!authLoaded) return;
    let current = true;
    session.current += 1;

    // Clear cookies written by older builds. Requests use the bearer header.
    document.cookie = "sessionToken=; path=/; max-age=0; SameSite=Lax";

    const fetchToken = async () => {
      if (isSignedIn && userId) {
        try {
          const token = await getToken({ skipCache: true });
          if (current) {
            setArenaToken(token);
            setTokenState({ userId, token });
          }
        } catch (error) {
          console.error("Error fetching Clerk token:", error);
          if (current) {
            setArenaToken(null);
            setTokenState({ userId, token: null });
          }
        }
      } else {
        if (current) {
          setArenaToken(null);
          setTokenState(null);
        }
      }
      if (current) setTokenLoading(false);
    };

    fetchToken();
    // Clerk session JWTs are short-lived. Renew while the Arena socket is active,
    // well before the server-enforced expiry, without reconnecting the match.
    const interval = setInterval(fetchToken, 30 * 1000);
    return () => {
      current = false;
      session.current += 1;
      clearInterval(interval);
      resetArenaToken();
    };
  }, [isSignedIn, authLoaded, userId, getToken]);

  useEffect(() => () => disconnectSocket(), []);

  const loading =
    !userLoaded || !authLoaded || tokenLoading || (isSignedIn && tokenState?.userId !== userId);

  return (
    <SessionAuthContext.Provider
      value={{
        user: user || null,
        sessionToken,
        loading,
        refreshToken: async () => {
          if (isSignedIn && userId) {
            const startedIn = session.current;
            try {
              const token = await getToken({ skipCache: true });
              if (session.current !== startedIn) return;
              setArenaToken(token);
              setTokenState({ userId, token });
            } catch (e) {
              console.error("Failed to refresh token:", e);
            }
          }
        },
      }}
    >
      {children}
    </SessionAuthContext.Provider>
  );
};

export const useSessionAuth = () => useContext(SessionAuthContext);
