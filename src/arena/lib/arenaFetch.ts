/**
 * fetch() for the arena server. The sign-in token is sent only in an Authorization header.
 *
 * Pages start loading before the token has arrived, so requests wait for the first answer from
 * sign-in. Without that they go out unsigned and the server refuses them.
 */
const TOKEN_WAIT_MS = 10_000;

let token: string | null = null;
let settle: (() => void) | null = null;
let settled: Promise<void>;

/** Forget the token. Requests wait again until setArenaToken is called. */
export const resetArenaToken = () => {
  token = null;
  if (settle) return; // Still waiting for the first answer: keep those requests waiting.
  settled = new Promise((resolve) => {
    settle = resolve;
  });
};
resetArenaToken();

/** Null means sign-in has answered and there is no token. */
export const setArenaToken = (t: string | null) => {
  token = t;
  settle?.();
  settle = null;
};

const send = (input: RequestInfo | URL, init: RequestInit) => {
  const headers = new Headers(init.headers);
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
  return fetch(input, { ...init, headers });
};

export const arenaFetch = async (input: RequestInfo | URL, init: RequestInit = {}) => {
  // Keepalive requests are sent while the page is closing, so they cannot wait.
  if (!token && !init.keepalive) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      settled,
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, TOKEN_WAIT_MS);
      }),
    ]);
    clearTimeout(timer);
  }
  return send(input, init);
};
