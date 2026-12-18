import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireUser } from "../_shared/guard.ts";

// A signed-in student's own resume and blog posts.
//
// The browser used to read and write these tables directly with the public key, so
// the database had to allow anyone to touch any row. Now the tables are closed to
// the browser and every request here is tied to the caller's Clerk user id.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const BLOG_TYPES = new Set([
  "interview_experience",
  "aptitude_strategy",
  "company_profile",
  "communication_tips",
  "success_story",
  "resume_advice",
  "off_campus",
  "general",
]);
const MAX_RESUME_BYTES = 300_000;

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const userId = await requireUser(req, corsHeaders, { scope: "student-content", max: 600 });
  if (userId instanceof Response) return userId;

  const body = await req.json().catch(() => ({}));
  const db = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

  try {
    if (body.action === "resume_get") {
      const { data, error } = await db
        .from("resumes")
        .select("data")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      return json({ data: data?.data ?? null });
    }

    if (body.action === "resume_save") {
      const data = body.data;
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return json({ error: "Resume data is missing" }, 400);
      }
      if (JSON.stringify(data).length > MAX_RESUME_BYTES) {
        return json({ error: "Resume is too large to save" }, 413);
      }
      const { error } = await db
        .from("resumes")
        .upsert(
          { user_id: userId, data, updated_at: new Date().toISOString() },
          { onConflict: "user_id" },
        );
      if (error) throw error;
      return json({ ok: true });
    }

    if (body.action === "blogs_mine") {
      const { data, error } = await db
        .from("blogs")
        .select("*")
        .eq("author_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return json({ blogs: data ?? [] });
    }

    if (body.action === "blog_submit") {
      const p = body.blog ?? {};
      const title = text(p.title, 200);
      const content = typeof p.content === "string" ? p.content.slice(0, 50_000) : "";
      const slug = text(p.slug, 220);
      if (!title || !slug) return json({ error: "Title is required" }, 400);
      if (content.trim().length < 500) {
        return json({ error: "Content must be at least 500 characters" }, 400);
      }
      if (!/^[a-z0-9-]+$/.test(slug)) return json({ error: "Invalid slug" }, 400);
      const type = BLOG_TYPES.has(p.type) ? p.type : "general";
      const tags = Array.isArray(p.tags)
        ? p.tags.slice(0, 10).map((t: unknown) => text(t, 40)).filter(Boolean)
        : [];
      const { data, error } = await db
        .from("blogs")
        .insert({
          title,
          content,
          slug,
          type,
          tags,
          excerpt: text(p.excerpt, 400),
          read_time: Number.isFinite(p.read_time) ? Math.max(1, Math.min(120, Math.round(p.read_time))) : 1,
          cover_emoji: text(p.cover_emoji, 16),
          author_id: userId,
          author_name: text(p.author_name, 120) ?? "Anonymous",
          author_email: text(p.author_email, 254),
          status: "pending",
        })
        .select()
        .single();
      if (error) {
        if (error.code === "23505") return json({ error: "A post with this title already exists" }, 409);
        throw error;
      }
      return json({ blog: data });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (error) {
    console.error("[student-content]", error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
