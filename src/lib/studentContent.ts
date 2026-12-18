// Calls the student-content edge function with the signed-in user's Clerk token.
// Resumes and blog posts are no longer reachable with the public Supabase key.

const URL_ = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/student-content`;

export async function studentContent<T = Record<string, unknown>>(
  getToken: () => Promise<string | null>,
  body: Record<string, unknown>,
): Promise<T> {
  const token = await getToken();
  if (!token) throw new Error("Please sign in again");
  const res = await fetch(URL_, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}
