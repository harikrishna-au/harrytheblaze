// Admin side of support tickets (/admin → Support). Same x-admin-key guard as the other admin tools.
//   list          -> tickets + the reporter's premium flag and payment records, so the admin can verify the claim
//   update        -> set status / note without touching premium
//   grant_premium -> give the ticket's user lifetime premium (DB + Clerk), mark the ticket resolved
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireAdmin } from "../_shared/guard.ts";
import { esc } from "../_shared/email.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-admin-key, x-client-info",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

// Same Resend setup as the Connect emails (RESEND_API_KEY + FROM_EMAIL secrets). Best effort: a mail
// problem must never undo the grant or the status change the admin just made.
async function mailUser(
  db: ReturnType<typeof createClient>,
  meta: { ticketId: string; kind: "reply" | "premium_granted" | "ticket_closed" },
  to: string,
  subject: string,
  text: string,
): Promise<boolean> {
  const key = Deno.env.get("RESEND_API_KEY");
  let ok = false;
  let error: string | null = null;
  if (!key || !to) {
    error = "RESEND_API_KEY missing";
  } else {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: Deno.env.get("FROM_EMAIL") ?? "onboarding@resend.dev",
          reply_to: "support@harrytheblaze.site",
          to: [to],
          subject,
          html: `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;padding:28px;color:#44403c"><h2 style="color:#1c1917">Harry The Blaze · Support</h2><p style="line-height:1.7;white-space:pre-wrap">${esc(text)}</p><p style="color:#78716c;font-size:12px">Just reply to this email if anything still looks wrong.</p></div>`,
        }),
      });
      ok = res.ok;
      if (!ok) error = `Resend ${res.status}: ${(await res.text()).slice(0, 300)}`;
    } catch (e) {
      error = e instanceof Error ? e.message : "send error";
    }
  }
  if (error) console.error("support email failed", error);
  // Logging must never break the admin action that triggered the mail.
  try {
    await db.from("support_emails").insert({
      ticket_id: meta.ticketId, kind: meta.kind, to_email: to, subject, body: text,
      status: ok ? "sent" : "failed", error,
    });
  } catch (e) {
    console.error("support email log failed", e);
  }
  return ok;
}

// The address on a ticket is typed by whoever filed it, so never mail it. Only mail the primary
// address Clerk has verified for the linked account; tickets without an account get no email.
async function verifiedEmail(userId: string | null): Promise<string | null> {
  const secret = Deno.env.get("CLERK_SECRET_KEY");
  if (!userId || !secret) return null;
  try {
    const res = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    if (!res.ok) return null;
    const u = await res.json();
    const primary = (u.email_addresses ?? []).find((e: any) => e.id === u.primary_email_address_id);
    return primary?.verification?.status === "verified" ? primary.email_address : null;
  } catch {
    return null;
  }
}

const LIMIT = 300;
const STATUSES = ["open", "resolved", "rejected"];

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const denied = requireAdmin(req, corsHeaders, { scope: "admin-support", max: 120 });
  if (denied) return denied;

  try {
    const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
    const body = await req.json().catch(() => ({}));

    // Look up a Clerk account by email so Premium can be granted to someone with no payment on record.
    if (body.action === "find_user") {
      const secret = Deno.env.get("CLERK_SECRET_KEY");
      const email = String(body.email ?? "").trim().toLowerCase();
      if (!secret) return json({ error: "CLERK_SECRET_KEY is not set on this function." }, 500);
      if (!email) return json({ error: "Enter an email." }, 400);
      const res = await fetch(`https://api.clerk.com/v1/users?email_address=${encodeURIComponent(email)}`, { headers: { Authorization: `Bearer ${secret}` } });
      if (!res.ok) return json({ error: `Clerk lookup failed (${res.status})` }, 502);
      // Only accounts where THIS address is verified: Clerk also matches addresses someone typed but never proved they own.
      const users = ((await res.json()) as any[]).filter((u) =>
        (u.email_addresses ?? []).some((e: any) => e.email_address?.toLowerCase() === email && e.verification?.status === "verified"));
      const out = [];
      for (const u of users) {
        const { data: pr } = await db.from("profiles").select("is_premium").eq("user_id", u.id).maybeSingle();
        out.push({
          user_id: u.id,
          name: [u.first_name, u.last_name].filter(Boolean).join(" ") || null,
          emails: (u.email_addresses ?? []).map((e: any) => `${e.email_address}${e.verification?.status === "verified" ? "" : " (unverified)"}`),
          created_at: u.created_at,
          is_premium: Boolean(pr?.is_premium),
        });
      }
      return json({ ok: true, users: out });
    }

    if (body.action === "grant_user") {
      const userId = String(body.user_id ?? "");
      const secret = Deno.env.get("CLERK_SECRET_KEY");
      if (!userId.startsWith("user_") || !secret) return json({ error: "Invalid user" }, 400);
      const check = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}`, { headers: { Authorization: `Bearer ${secret}` } });
      if (!check.ok) return json({ error: "That Clerk account does not exist." }, 404);
      const acct = await check.json();
      if (!(acct.email_addresses ?? []).some((e: any) => e.verification?.status === "verified")) {
        return json({ error: "That account has no verified email address, so Premium was not granted." }, 400);
      }
      const { error: pErr } = await db.from("profiles").upsert(
        { user_id: userId, is_premium: true, plan_type: "lifetime", premium_expires_at: null, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );
      if (pErr) return json({ error: pErr.message }, 500);
      const sync = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}/metadata`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
        body: JSON.stringify({ public_metadata: { isPremium: true, planType: "lifetime", premiumExpiry: null } }),
      });
      return json({ ok: true, clerk_synced: sync.ok });
    }

    if (body.action === "emails") {
      const { data, error } = await db.from("support_emails").select("*").order("created_at", { ascending: false }).limit(LIMIT);
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true, rows: data ?? [] });
    }

    if (body.action === "count") {
      const { count, error } = await db.from("support_tickets").select("id", { count: "exact", head: true }).eq("status", "open");
      if (error) return json({ error: error.message }, 500);
      const { count: unread } = await db.from("messages").select("id", { count: "exact", head: true }).is("expert_id", null).eq("is_read", false);
      return json({ ok: true, open: (count ?? 0) + (unread ?? 0) });
    }

    // Admin-written email to whoever filed the ticket. The admin sees the recipient in the UI and writes
    // the whole message, so the address is a deliberate choice, unlike the automatic mails below.
    if (body.action === "reply") {
      const id = String(body.id ?? "");
      const subject = String(body.subject ?? "").trim().slice(0, 150) || "An update on your Harry The Blaze support request";
      const message = String(body.message ?? "").trim().slice(0, 4000);
      if (!message) return json({ error: "Write a message first." }, 400);
      const legacy = id.startsWith("msg:");
      let to: string | null = null;
      if (legacy) {
        const { data } = await db.from("messages").select("sender_email").eq("id", id.slice(4)).is("expert_id", null).maybeSingle();
        to = data?.sender_email ?? null;
      } else {
        const { data } = await db.from("support_tickets").select("email").eq("id", id).maybeSingle();
        to = data?.email ?? null;
      }
      if (!to) return json({ error: "Ticket not found" }, 404);
      if (!(await mailUser(db, { ticketId: id, kind: "reply" }, to, subject, message))) {
        return json({ error: "The email could not be sent. Check RESEND_API_KEY and FROM_EMAIL in Supabase." }, 502);
      }
      if (body.resolve) {
        if (legacy) await db.from("messages").update({ is_read: true }).eq("id", id.slice(4));
        else await db.from("support_tickets").update({ status: "resolved", resolved_at: new Date().toISOString(), admin_note: message.slice(0, 1000) }).eq("id", id);
      }
      return json({ ok: true, to });
    }

    if (body.action === "update" || body.action === "grant_premium") {
      const id = String(body.id ?? "");
      if (id.startsWith("msg:")) {
        // Older widget messages live in `messages`; only read/unread applies to them.
        if (body.action !== "update" || !["open", "resolved"].includes(body.status)) return json({ error: "Invalid action" }, 400);
        const { error } = await db.from("messages").update({ is_read: body.status === "resolved" }).eq("id", id.slice(4)).is("expert_id", null);
        if (error) return json({ error: error.message }, 500);
        return json({ ok: true });
      }
      const { data: ticket, error: tErr } = await db.from("support_tickets").select("*").eq("id", id).maybeSingle();
      if (tErr) return json({ error: tErr.message }, 500);
      if (!ticket) return json({ error: "Ticket not found" }, 404);

      const note = typeof body.admin_note === "string" ? body.admin_note.trim().slice(0, 1000) : ticket.admin_note;
      const patch: Record<string, unknown> = { admin_note: note || null };

      if (body.action === "grant_premium") {
        if (!ticket.user_id) return json({ error: "This ticket has no linked account, so premium can't be granted." }, 400);
        const { error: pErr } = await db.from("profiles").upsert(
          { user_id: ticket.user_id, is_premium: true, plan_type: "lifetime", premium_expires_at: null, updated_at: new Date().toISOString() },
          { onConflict: "user_id" },
        );
        if (pErr) return json({ error: pErr.message }, 500);

        // Best effort: mirror to Clerk so the header badge flips without waiting for the client auto-heal.
        let clerkSynced = false;
        const clerkSecret = Deno.env.get("CLERK_SECRET_KEY");
        if (clerkSecret) {
          try {
            const res = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(ticket.user_id)}/metadata`, {
              method: "PATCH",
              headers: { Authorization: `Bearer ${clerkSecret}`, "Content-Type": "application/json" },
              body: JSON.stringify({ public_metadata: { isPremium: true, planType: "lifetime", premiumExpiry: null } }),
            });
            clerkSynced = res.ok;
            if (!res.ok) console.error("Clerk sync failed", res.status, await res.text());
          } catch (e) {
            console.error("Clerk sync error", e);
          }
        }
        Object.assign(patch, {
          premium_granted: true,
          status: "resolved",
          resolved_at: new Date().toISOString(),
          admin_note: note || "Your payment was verified and Premium is now active. Refresh the page to see it.",
        });
        const { error: uErr } = await db.from("support_tickets").update(patch).eq("id", id);
        if (uErr) return json({ error: uErr.message }, 500);
        const to = await verifiedEmail(ticket.user_id);
        const emailed = to
          ? await mailUser(db, { ticketId: id, kind: "premium_granted" }, to, "Your Harry The Blaze Premium is now active", `Hi,\n\n${patch.admin_note}\n\nThanks for your patience, and sorry for the delay.`)
          : false;
        return json({ ok: true, clerk_synced: clerkSynced, emailed });
      }

      if (!STATUSES.includes(body.status)) return json({ error: "Invalid status" }, 400);
      patch.status = body.status;
      patch.resolved_at = body.status === "open" ? null : new Date().toISOString();
      const { error: uErr } = await db.from("support_tickets").update(patch).eq("id", id);
      if (uErr) return json({ error: uErr.message }, 500);
      // Closing with a reply: tell the user. (Reopening or closing silently sends nothing.)
      let emailed = false;
      if (body.status !== "open" && note && note !== ticket.admin_note) {
        const to = await verifiedEmail(ticket.user_id);
        if (to) emailed = await mailUser(db, { ticketId: id, kind: "ticket_closed" }, to, "An update on your Harry The Blaze support request", note);
      }
      return json({ ok: true, emailed });
    }

    // list
    const status = STATUSES.includes(body.status) ? body.status : null;
    let q = db.from("support_tickets").select("*").order("created_at", { ascending: false }).limit(LIMIT);
    if (status) q = q.eq("status", status);
    const { data: tickets, error } = await q;
    if (error) return json({ error: error.message }, 500);

    const userIds = [...new Set((tickets ?? []).map((t) => t.user_id).filter(Boolean))] as string[];
    const profiles: Record<string, { is_premium: boolean | null; plan_type: string | null }> = {};
    const payments: Record<string, unknown[]> = {};
    if (userIds.length) {
      const [{ data: pr }, { data: tx }] = await Promise.all([
        db.from("profiles").select("user_id, is_premium, plan_type").in("user_id", userIds),
        db.from("payment_transactions").select("user_id, txnid, amount, status, provider_reference_id, created_at").in("user_id", userIds).order("created_at", { ascending: false }),
      ]);
      for (const p of pr ?? []) profiles[p.user_id] = p;
      for (const t of tx ?? []) (payments[t.user_id] ??= []).push(t);
    }

    const rows = (tickets ?? []).map((t) => ({
      ...t,
      is_premium: t.user_id ? Boolean(profiles[t.user_id]?.is_premium) : null,
      payments: t.user_id ? payments[t.user_id] ?? [] : [],
    }));
    // Older widget messages (support form wrote to `messages` before tickets existed).
    let legacy: unknown[] = [];
    if (status !== "rejected") {
      let mq = db.from("messages").select("*").is("expert_id", null).order("created_at", { ascending: false }).limit(LIMIT);
      if (status === "open") mq = mq.eq("is_read", false);
      if (status === "resolved") mq = mq.eq("is_read", true);
      const { data: msgs } = await mq;
      legacy = (msgs ?? []).map((m) => ({
        id: `msg:${m.id}`, user_id: null, email: m.sender_email, name: m.sender_name,
        category: m.subject || "Support Request", message: m.body, payment_ref: null,
        status: m.is_read ? "resolved" : "open", admin_note: null, premium_granted: false,
        created_at: m.created_at, resolved_at: null, is_premium: null, payments: [], legacy: true,
      }));
    }
    const all = [...rows, ...legacy].sort((a: any, b: any) => +new Date(b.created_at) - +new Date(a.created_at));
    const { count: open } = await db.from("support_tickets").select("id", { count: "exact", head: true }).eq("status", "open");
    const { count: unread } = await db.from("messages").select("id", { count: "exact", head: true }).is("expert_id", null).eq("is_read", false);
    return json({ ok: true, open: (open ?? 0) + (unread ?? 0), rows: all });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "Unexpected error" }, 500);
  }
});
