import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireUser } from "../_shared/guard.ts";
import { NUMBER_NOTICE, WHATSAPP_CONSENT, toMobile } from "../_shared/contact.ts";

// A signed-in student's own mobile number. The table is closed to the browser, and every request here is
// tied to the caller's Clerk user id. A number is kept with the words shown beside it, and WhatsApp
// reminders are a separate choice. The number is not verified: do not trust it for sign-in until it is.
// Never log the request body: it holds the number.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const SOURCES = new Set(["setup", "home", "profile"]);
const COLUMNS = "phone, whatsapp_at, skips, skipped_at";
type Row = {
  phone: string | null;
  whatsapp_at: string | null;
  skips: number;
  skipped_at: string | null;
} | null;
const shape = (row: Row) => ({
  contact: {
    phone: row?.phone ?? null,
    whatsapp: !!row?.whatsapp_at,
    skips: row?.skips ?? 0,
    skippedAt: row?.skipped_at ?? null,
  },
});

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const userId = await requireUser(req, corsHeaders, { scope: "student-contact", max: 120 });
  if (userId instanceof Response) return userId;

  const body = await req.json().catch(() => ({}));
  const db = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );
  const now = new Date().toISOString();
  const read = async (): Promise<Row> => {
    const { data, error } = await db
      .from("student_contacts")
      .select(COLUMNS)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    return data;
  };
  const write = async (values: Record<string, unknown>) => {
    const { data, error } = await db
      .from("student_contacts")
      .upsert({ user_id: userId, ...values, updated_at: now }, { onConflict: "user_id" })
      .select(COLUMNS)
      .single();
    if (error) throw error;
    return json(shape(data));
  };

  const whatsapp = (on: boolean) => ({
    whatsapp_at: on ? now : null,
    whatsapp_text: on ? WHATSAPP_CONSENT : null,
  });

  try {
    if (body.action === "get") return json(shape(await read()));

    if (body.action === "save") {
      const phone = toMobile(body.phone);
      if (!phone) return json({ error: "Enter a 10-digit Indian mobile number." }, 400);
      return await write({
        phone,
        agreed_at: now,
        agreed_text: NUMBER_NOTICE,
        ...whatsapp(body.whatsapp === true),
        source: SOURCES.has(body.from) ? body.from : "profile",
      });
    }

    if (body.action === "whatsapp") {
      const row = await read();
      if (!row?.phone) return json({ error: "Add your number first." }, 400);
      return await write(whatsapp(body.on === true));
    }

    if (body.action === "skip") {
      const row = await read();
      if (row?.phone) return json(shape(row));
      return await write({ skips: Math.min(9, (row?.skips ?? 0) + 1), skipped_at: now });
    }

    // Takes the number and every permission away together, and stops us asking again.
    if (body.action === "remove")
      return await write({
        phone: null,
        agreed_at: null,
        agreed_text: null,
        ...whatsapp(false),
        source: null,
        skips: 2,
        skipped_at: now,
      });

    return json({ error: "Unknown action" }, 400);
  } catch (error) {
    console.error("[student-contact]", (error as { code?: string })?.code ?? "failed");
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
