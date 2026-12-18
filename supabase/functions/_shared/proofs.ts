// Expert placement proofs (offer letters, ID cards) live in the private
// "expert-proofs" bucket. The database keeps only "expert-proofs/<user>/<file>";
// the owner and the admin get a short-lived signed link when they list profiles.

// deno-lint-ignore no-explicit-any
type Db = any;

const BUCKET = "expert-proofs";
const MARKER = `/${BUCKET}/`;
const SIGNED_SECONDS = 60 * 60;

/** The object path inside the bucket, from a stored value or any of our URLs. */
export function proofObjectPath(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const v = value.trim();
  let path: string | null = null;
  if (v.startsWith(`${BUCKET}/`)) path = v.slice(BUCKET.length + 1);
  else {
    try {
      const url = new URL(v);
      const i = url.pathname.indexOf(MARKER);
      if (i !== -1) path = decodeURIComponent(url.pathname.slice(i + MARKER.length));
    } catch {
      return null;
    }
  }
  if (!path || path.includes("..") || !/^[A-Za-z0-9_-]+\/[A-Za-z0-9._-]+$/.test(path)) return null;
  return path;
}

/**
 * What to store for a proof the caller submitted. A file in our bucket must sit in
 * the caller's own folder; anything else (an outside link) is kept as text.
 */
export function storedProof(value: unknown, userId: string): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const path = proofObjectPath(value);
  if (path) {
    const owner = userId.replace(/[^a-zA-Z0-9_-]/g, "");
    return path.startsWith(`${owner}/`) ? `${BUCKET}/${path}` : null;
  }
  if (value.includes(MARKER)) return null; // looks like ours but did not parse
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.toString().slice(0, 1000) : null;
  } catch {
    return null;
  }
}

/** A signed link for a stored proof, or the stored outside link as is. */
export async function signProof(db: Db, stored: unknown): Promise<string | null> {
  if (typeof stored !== "string" || !stored) return null;
  const path = proofObjectPath(stored);
  if (!path) return stored.includes(MARKER) ? null : stored;
  const { data, error } = await db.storage.from(BUCKET).createSignedUrl(path, SIGNED_SECONDS);
  if (error) return null;
  return data?.signedUrl ?? null;
}

// deno-lint-ignore no-explicit-any
export async function withSignedProofs<T extends { proof_url?: any }>(db: Db, rows: T[]): Promise<T[]> {
  return await Promise.all(rows.map(async (row) => ({ ...row, proof_url: await signProof(db, row.proof_url) })));
}
