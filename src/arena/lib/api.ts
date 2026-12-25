// src/lib/api.ts
// Centralized API endpoint definitions

// In dev: Vite proxies /api → localhost:4000
// In production: VITE_API_URL must be set to the Railway backend URL
// The arena server's address. Set VITE_ARENA_URL in Vercel; locally it defaults to the arena server on port 4000.
const ARENA_ORIGIN: string = (
  import.meta.env.VITE_ARENA_URL ?? (import.meta.env.PROD ? "" : "http://localhost:4000")
).replace(/\/$/, "");
/** False on a build with no arena server, such as staging: progress then stays on the device. */
export const HAS_ARENA = ARENA_ORIGIN !== "" || import.meta.env.MODE === "mock";
const API_BASE_URL = `${ARENA_ORIGIN}/api`;

export const API_ENDPOINTS = {
  QUEUE_COUNT: `${API_BASE_URL}/queue/count`,
  CANCEL_QUEUE: `${API_BASE_URL}/queue/cancel`,
  END_ROOM: `${API_BASE_URL}/session/end-room`,
  HEARTBEAT: `${API_BASE_URL}/users/heartbeat`,
  USER_INACTIVE: `${API_BASE_URL}/users/inactive`,
  ACTIVE_USERS: `${API_BASE_URL}/active-users`,
  VALIDATE_SESSION: `${API_BASE_URL}/session/validate`,
  EXECUTE: `${API_BASE_URL}/execute`,
  PRACTICE: `${API_BASE_URL}/practice`,
  QUESTION_AVAILABILITY: `${API_BASE_URL}/questions/availability`,
  CANDIDATE: `${API_BASE_URL}/candidate`,
  SESSION_RESULTS: `${API_BASE_URL}/session/results`,
  SAVE_SESSION_RESULTS: `${API_BASE_URL}/session/save-results`,
  USER_STATS: `${API_BASE_URL}/users/stats`,
  USER_HISTORY: `${API_BASE_URL}/users/history`,
  USERS_BASE: `${API_BASE_URL}/users`,
  LEADERBOARD: `${API_BASE_URL}/leaderboard`,
  INVITE_CREATE: `${API_BASE_URL}/invite/create`,
  INVITE_BASE: `${API_BASE_URL}/invite`,
};
