import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Blog, BlogType, BlogStatus } from "@/lib/blog-utils";
import { generateSlug, calcReadTime, generateExcerpt } from "@/lib/blog-utils";
import { useAuth } from "@clerk/clerk-react";
import { studentContent } from "@/lib/studentContent";
import { adminRequest } from "@/lib/admin-auth";

// ─── Published blogs (public) ─────────────────────────────────────────────────
export function usePublishedBlogs(filterType?: BlogType | "all") {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    let query = (supabase as any)
      .from("blogs")
      .select("*")
      .eq("status", "published")
      .order("published_at", { ascending: false });

    if (filterType && filterType !== "all") {
      query = query.eq("type", filterType);
    }

    const { data, error: err } = await query;
    if (err) setError(err.message);
    else setBlogs(data ?? []);
    setLoading(false);
  }, [filterType]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { blogs, loading, error, refetch: fetch };
}

// ─── Single blog by slug ──────────────────────────────────────────────────────
export function useBlogBySlug(slug: string) {
  const [blog, setBlog] = useState<Blog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      const { data, error: err } = await (supabase as any)
        .from("blogs")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .single();
      if (err) setError(err.message);
      else {
        setBlog(data);
        // atomic increment view count (fire-and-forget)
        if (data?.id) {
          (supabase as any).rpc("increment_blog_views", { blog_id: data.id });
        }
      }
      setLoading(false);
    })();
  }, [slug]);

  return { blog, loading, error };
}

// ─── Author's own blogs ───────────────────────────────────────────────────────
// The server reads the author from the Clerk token, so authorId only gates the call.
export function useMyBlogs(authorId: string) {
  const { getToken } = useAuth();
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!authorId) {
      setBlogs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await studentContent<{ blogs: Blog[] }>(getToken, { action: "blogs_mine" });
      setBlogs(data.blogs ?? []);
    } catch {
      setBlogs([]);
    }
    setLoading(false);
  }, [authorId, getToken]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { blogs, loading, refetch: fetch };
}

// ─── Admin: all blogs by status ────────────────────────────────────────────────
// Goes through connect-admin: the browser can no longer change or delete blog rows.
export function useAdminBlogs(statusFilter: BlogStatus | "all" = "pending") {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminRequest<{ blogs: Blog[] }>({
        action: "blogs_list",
        status: statusFilter,
      });
      setBlogs(data.blogs ?? []);
    } catch {
      setBlogs([]);
    }
    setLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const approve = async (id: string) => {
    await adminRequest({ action: "blog_moderate", id, decision: "approve" }).catch(() => {});
    fetch();
  };

  const reject = async (id: string, reason: string) => {
    await adminRequest({ action: "blog_moderate", id, decision: "reject", reason }).catch(() => {});
    fetch();
  };

  const deleteBlog = async (id: string) => {
    await adminRequest({ action: "blog_delete", id }).catch(() => {});
    fetch();
  };

  return { blogs, loading, refetch: fetch, approve, reject, deleteBlog };
}

// ─── Related blogs (same type, exclude current) ───────────────────────────────
export function useRelatedBlogs(type: string, excludeSlug: string, limit = 3) {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!type || !excludeSlug) {
      setBlogs([]);
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      const { data } = await (supabase as any)
        .from("blogs")
        .select(
          "id, title, slug, excerpt, cover_emoji, type, tags, author_name, read_time, views, published_at, created_at, updated_at, content, author_id, author_email, status, reject_reason",
        )
        .eq("status", "published")
        .eq("type", type)
        .neq("slug", excludeSlug)
        .order("published_at", { ascending: false })
        .limit(limit);
      setBlogs(data ?? []);
      setLoading(false);
    })();
  }, [type, excludeSlug, limit]);

  return { blogs, loading };
}

// ─── Submit a new blog ────────────────────────────────────────────────────────
// The server sets the author from the Clerk token and always saves the post as pending.
export async function submitBlog(
  params: {
    title: string;
    content: string;
    type: BlogType;
    tags: string[];
    cover_emoji: string;
    author_id: string;
    author_name: string;
    author_email?: string;
  },
  getToken: () => Promise<string | null>,
): Promise<{ data: Blog | null; error: string | null }> {
  if (params.content.trim().length < 500) {
    return { data: null, error: "Content must be at least 500 characters" };
  }

  const { author_id: _ignored, ...rest } = params;
  try {
    const data = await studentContent<{ blog: Blog }>(getToken, {
      action: "blog_submit",
      blog: {
        ...rest,
        slug: generateSlug(params.title),
        read_time: calcReadTime(params.content),
        excerpt: generateExcerpt(params.content),
      },
    });
    return { data: data.blog, error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : "Could not submit" };
  }
}
