import { getAdminSecret } from "@/lib/admin-auth";

export async function adminSupport<T = Record<string, unknown>>(
  body: Record<string, unknown>,
): Promise<T> {
  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-support`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      "x-admin-key": getAdminSecret(),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(
      res.status === 401
        ? "Admin session expired. Log out and log in again."
        : data?.error || `Request failed (${res.status})`,
    );
  return data as T;
}
