/**
 * fetch() for the arena server. The sign-in token is sent only in an Authorization header.
 */
let token: string | null = null;

export const setArenaToken = (t: string | null) => {
  token = t;
};

export const arenaFetch = (input: RequestInfo | URL, init: RequestInit = {}) => {
  const headers = new Headers(init.headers);
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
  return fetch(input, { ...init, headers });
};
