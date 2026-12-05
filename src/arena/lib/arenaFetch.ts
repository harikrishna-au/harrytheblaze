/**
 * fetch() for the arena server. The sign-in token is sent as an Authorization header, because a cookie set on
 * youreselected.in is never sent to the arena server on another address.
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
