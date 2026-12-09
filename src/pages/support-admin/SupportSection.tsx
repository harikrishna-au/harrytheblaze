import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, CheckCircle2, Loader2, Mail, RefreshCw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { adminSupport } from "@/lib/support-admin";

interface Payment {
  txnid: string;
  amount: number | string;
  status: string;
  provider_reference_id: string | null;
  created_at: string;
}
interface Ticket {
  id: string;
  user_id: string | null;
  email: string;
  name: string | null;
  category: string;
  message: string;
  payment_ref: string | null;
  status: "open" | "resolved" | "rejected";
  admin_note: string | null;
  premium_granted: boolean;
  created_at: string;
  resolved_at: string | null;
  is_premium: boolean | null;
  payments: Payment[];
  legacy?: boolean;
}
type Filter = "open" | "resolved" | "rejected" | "all" | "mail";
interface SentEmail {
  id: string;
  ticket_id: string | null;
  kind: string;
  to_email: string;
  subject: string;
  body: string;
  status: "sent" | "failed";
  error: string | null;
  created_at: string;
}
const KIND_LABEL: Record<string, string> = {
  reply: "Reply",
  premium_granted: "Premium granted",
  ticket_closed: "Ticket closed",
};

const FILTERS: { key: Filter; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "resolved", label: "Resolved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
  { key: "mail", label: "Sent mail" },
];
const STATUS_STYLE: Record<string, string> = {
  open: "bg-[#fdf8f0] text-[#8a6a3a] border-[#e8d5b0]",
  resolved: "bg-[#f4f8f5] text-[#4a7060] border-[#bfd4c8]",
  rejected: "bg-stone-100 text-stone-600 border-stone-300",
};
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

function TicketCard({ t, onChanged }: { t: Ticket; onChanged: () => void }) {
  const [note, setNote] = useState(t.admin_note ?? "");
  const [busy, setBusy] = useState(false);
  const isPayment = t.category === "Payment issue";
  const [mailOpen, setMailOpen] = useState(false);
  const [subject, setSubject] = useState(`Re: ${t.category}`);
  const [mailBody, setMailBody] = useState("");
  const { saved, add, remove } = useSavedTemplates();
  const [tplName, setTplName] = useState("");
  const [saving, setSaving] = useState(false);
  const all: Template[] = [...TEMPLATES, ...saved];
  const saveTemplate = () => {
    const label = tplName.trim().slice(0, 60);
    if (!label || !mailBody.trim()) {
      toast.error("Write the message and give the template a name.");
      return;
    }
    if (TEMPLATES.some((x) => x.label === label)) {
      toast.error("That name is used by a built-in template.");
      return;
    }
    add({ label, subject, body: mailBody });
    toast.success(`Saved template "${label}"`);
    setTplName("");
    setSaving(false);
  };
  const [resolveAfter, setResolveAfter] = useState(t.status === "open");

  const sendMail = async () => {
    if (!mailBody.trim()) {
      toast.error("Write a message first.");
      return;
    }
    setBusy(true);
    try {
      const r = await adminSupport<{ to: string }>({
        action: "reply",
        id: t.id,
        subject,
        message: mailBody,
        resolve: resolveAfter,
      });
      toast.success(`Email sent to ${r.to}`);
      setMailOpen(false);
      setMailBody("");
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send");
    } finally {
      setBusy(false);
    }
  };
  const paidRows = t.payments.filter((p) => p.status === "success");

  const run = async (body: Record<string, unknown>, ok: string) => {
    setBusy(true);
    try {
      const r = await adminSupport<{ emailed?: boolean }>({ id: t.id, admin_note: note, ...body });
      toast.success(r.emailed ? `${ok}. Email sent to ${t.email}` : ok);
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const grant = () => {
    const warn =
      paidRows.length === 0
        ? "No successful payment is recorded for this user. Grant premium anyway?"
        : "Grant lifetime premium to this user and resolve the ticket?";
    if (window.confirm(warn)) run({ action: "grant_premium" }, "Premium granted, ticket resolved");
  };

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-head font-bold text-stone-900 text-[15px]">{t.name || t.email}</p>
          <p className="font-['Inter'] text-xs text-stone-500 break-all">
            {t.email} · {when(t.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {t.legacy && (
            <span className="rounded-full border border-stone-200 px-2 py-0.5 font-['Inter'] text-xs text-stone-400">
              message
            </span>
          )}
          <span className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 font-['Inter'] text-xs font-semibold text-stone-600">
            {t.category}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 font-['Inter'] text-xs font-semibold capitalize ${STATUS_STYLE[t.status]}`}
          >
            {t.status}
          </span>
        </div>
      </div>

      <p className="whitespace-pre-wrap font-['Inter'] text-[13px] text-stone-700">{t.message}</p>

      {isPayment && (
        <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 space-y-1.5 font-['Inter'] text-xs text-stone-600">
          <p>
            <span className="font-semibold text-stone-800">Payment ID they gave:</span>{" "}
            {t.payment_ref || "not provided"}
          </p>
          <p>
            <span className="font-semibold text-stone-800">Premium right now:</span>{" "}
            {t.is_premium === null
              ? "no linked account"
              : t.is_premium
                ? "already active"
                : "not active"}
          </p>
          <div>
            <span className="font-semibold text-stone-800">Payment records for this account:</span>
            {t.payments.length === 0 ? (
              " none"
            ) : (
              <ul className="mt-1 space-y-0.5">
                {t.payments.map((p) => (
                  <li key={p.txnid} className="break-all">
                    ₹{p.amount} ·{" "}
                    <span
                      className={p.status === "success" ? "font-semibold text-emerald-700" : ""}
                    >
                      {p.status}
                    </span>
                    {" · "}order {p.txnid}
                    {p.provider_reference_id ? ` · pay ${p.provider_reference_id}` : ""} ·{" "}
                    {when(p.created_at)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <div>
        <button
          onClick={() => setMailOpen((v) => !v)}
          className="flex items-center gap-1.5 font-['Inter'] text-xs font-semibold text-stone-600 hover:text-stone-900"
        >
          <Mail className="h-3.5 w-3.5" /> {mailOpen ? "Close email" : "Reply by email"}
        </button>
        {mailOpen && (
          <div className="mt-2 space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3">
            <select
              value=""
              onChange={(e) => {
                const t = all[Number(e.target.value)];
                if (t) {
                  setSubject(t.subject);
                  setMailBody(t.body);
                }
              }}
              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 font-['Inter'] text-[13px] text-stone-600"
            >
              <option value="">Use a template…</option>
              {all.map((t, i) => (
                <option key={t.label} value={i}>
                  {i >= TEMPLATES.length ? `★ ${t.label}` : t.label}
                </option>
              ))}
            </select>
            <p className="font-['Inter'] text-xs text-stone-500">
              To: <span className="font-semibold text-stone-800 break-all">{t.email}</span>
            </p>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={150}
              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 font-['Inter'] text-[13px] text-stone-700 focus:outline-none focus:ring-2 focus:ring-stone-300"
            />
            <textarea
              value={mailBody}
              onChange={(e) => setMailBody(e.target.value)}
              rows={5}
              maxLength={4000}
              placeholder="Write your reply. They can answer straight to support@youreselected.in."
              className="w-full resize-none rounded-lg border border-stone-200 bg-white px-3 py-2 font-['Inter'] text-[13px] text-stone-700 focus:outline-none focus:ring-2 focus:ring-stone-300"
            />
            <div className="space-y-1.5">
              {saving ? (
                <div className="flex gap-2">
                  <input
                    value={tplName}
                    onChange={(e) => setTplName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && saveTemplate()}
                    placeholder="Template name"
                    autoFocus
                    maxLength={60}
                    className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-['Inter'] text-[12px] focus:outline-none focus:ring-2 focus:ring-stone-300"
                  />
                  <button
                    onClick={saveTemplate}
                    className="rounded-lg bg-stone-900 px-3 py-1.5 font-['Inter'] text-[12px] font-semibold text-white"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setSaving(false)}
                    className="font-['Inter'] text-[12px] text-stone-500"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setSaving(true)}
                  className="font-['Inter'] text-[12px] font-medium text-stone-500 underline underline-offset-2"
                >
                  Save this as a template
                </button>
              )}
              {saved.length > 0 && (
                <p className="font-['Inter'] text-xs text-stone-400">
                  Your templates (★):{" "}
                  {saved.map((x) => (
                    <span key={x.label} className="mr-2 whitespace-nowrap">
                      {x.label}{" "}
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete template "${x.label}"?`)) remove(x.label);
                        }}
                        className="text-red-500 hover:underline"
                      >
                        delete
                      </button>
                    </span>
                  ))}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 font-['Inter'] text-xs text-stone-600">
                <input
                  type="checkbox"
                  checked={resolveAfter}
                  onChange={(e) => setResolveAfter(e.target.checked)}
                />
                {t.legacy ? "Mark read after sending" : "Mark resolved after sending"}
              </label>
              <button
                onClick={sendMail}
                disabled={busy}
                className="flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 font-['Inter'] text-[12px] font-semibold text-white hover:bg-stone-700 disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Mail className="h-3.5 w-3.5" />
                )}{" "}
                Send email
              </button>
            </div>
          </div>
        )}
      </div>

      {t.status === "open" ? (
        <div className="space-y-2">
          {!t.legacy && (
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={1000}
              placeholder="Reply shown to the user (optional)"
              className="w-full resize-none rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 font-['Inter'] text-[13px] text-stone-700 focus:outline-none focus:ring-2 focus:ring-stone-300"
            />
          )}
          <div className="flex flex-wrap gap-2">
            {isPayment && t.user_id && !t.is_premium && (
              <button
                onClick={grant}
                disabled={busy}
                className="flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 font-['Inter'] text-[12px] font-semibold text-white hover:bg-stone-700 disabled:opacity-50"
              >
                <BadgeCheck className="h-3.5 w-3.5" /> Grant premium &amp; resolve
              </button>
            )}
            <button
              onClick={() => run({ action: "update", status: "resolved" }, "Marked resolved")}
              disabled={busy}
              className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 font-['Inter'] text-[12px] font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> {t.legacy ? "Mark read" : "Mark resolved"}
            </button>
            {!t.legacy && (
              <button
                onClick={() => run({ action: "update", status: "rejected" }, "Marked rejected")}
                disabled={busy}
                className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 font-['Inter'] text-[12px] font-semibold text-stone-500 hover:bg-stone-50 disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" /> Reject
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-['Inter'] text-xs text-stone-500">
            {t.admin_note ? <>Reply: {t.admin_note}</> : "No reply sent."}
            {t.premium_granted && (
              <span className="ml-2 font-semibold text-emerald-700">Premium granted</span>
            )}
          </p>
          <button
            onClick={() => run({ action: "update", status: "open" }, "Reopened")}
            disabled={busy}
            className="font-['Inter'] text-xs font-medium text-stone-500 underline underline-offset-2 disabled:opacity-50"
          >
            Reopen
          </button>
        </div>
      )}
    </div>
  );
}

const TEMPLATES: { label: string; subject: string; body: string }[] = [
  {
    label: "Premium is now active",
    subject: "Your you’re selected Premium is now active",
    body: "Hi,\n\nThanks for your patience, and sorry for the delay. We checked your payment and your Premium access is now active. Please refresh the page, or sign out and sign in again, and everything will be unlocked.\n\nIf anything still looks locked, just reply to this email.",
  },
  {
    label: "Send payment ID",
    subject: "Re: your payment",
    body: "Hi,\n\nWe could not find a payment under this email address. Please reply with the payment ID (it starts with pay_) or a screenshot of your payment receipt, and the email you sign in with on the site. We will check it and unlock your Premium right away.",
  },
  {
    label: "Payment refunded, pay again",
    subject: "Re: your payment",
    body: "Hi,\n\nSorry about this. The payment made through the QR code was refunded automatically because the checkout session had already expired, so your money was returned (your bank can take a few days to show it). Please pay again from the Premium button while signed in, and Premium activates immediately. If it does not, reply with your payment ID and we will fix it right away.",
  },
  {
    label: "Verification / sign-up trouble",
    subject: "Re: trouble signing up",
    body: "Hi,\n\nSorry for the trouble. Please check your spam or promotions folder for the verification email, and try again with the same email address. If it still does not arrive, reply with the email you used and we will help you get in.",
  },
  {
    label: "We are fixing this",
    subject: "Re: the problem you reported",
    body: "Hi,\n\nThanks for reporting this, and sorry for the trouble. We have noted the issue and are working on it. If you can tell us which device and browser you use, it will help us fix it faster.",
  },
  {
    label: "Feature request noted",
    subject: "Re: your suggestion",
    body: "Hi,\n\nThanks for the suggestion, we have added it to our list. We will let you know if it goes live.",
  },
  {
    label: "Meeting link",
    subject: "Re: your session",
    body: "Hi,\n\nSorry about the missing meeting link. Your booking is confirmed, and we have the link ready. Please reply and we will send it right away, or rebook a new slot for you at no cost.",
  },
];

// Templates you save from the reply box. Kept in this browser (localStorage), next to the built-in ones.
const SAVED_KEY = "hb_support_templates";
type Template = { label: string; subject: string; body: string };
function useSavedTemplates() {
  const [saved, setSaved] = useState<Template[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
    } catch {
      return [];
    }
  });
  const persist = (next: Template[]) => {
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      /* storage full or blocked */
    }
  };
  return {
    saved,
    add: (t: Template) => persist([...saved.filter((x) => x.label !== t.label), t]),
    remove: (label: string) => persist(saved.filter((x) => x.label !== label)),
  };
}

function EmailLog() {
  const [rows, setRows] = useState<SentEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    adminSupport<{ rows: SentEmail[] }>({ action: "emails" })
      .then((d) => setRows(d.rows))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load"))
      .finally(() => setLoading(false));
  }, []);
  if (loading) return <Loader2 className="mx-auto my-10 h-5 w-5 animate-spin text-stone-400" />;
  if (error)
    return (
      <p className="rounded-lg border border-red-200 bg-red-50 p-3 font-['Inter'] text-sm text-red-700">
        {error}
      </p>
    );
  if (!rows.length)
    return (
      <p className="py-16 text-center font-['Inter'] text-sm text-stone-400">
        No emails sent from the app yet.
      </p>
    );
  return (
    <div className="space-y-2">
      <p className="font-['Inter'] text-xs text-stone-400">
        Emails sent from the app only. Mail you write in GoDaddy webmail isn't logged here.
      </p>
      {rows.map((m) => (
        <details key={m.id} className="rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
          <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 font-['Inter'] text-[13px]">
            <span className="min-w-0 break-all">
              <span className="font-semibold text-stone-800">{m.to_email}</span> · {m.subject}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="text-xs text-stone-400">
                {KIND_LABEL[m.kind] ?? m.kind} · {when(m.created_at)}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${m.status === "sent" ? STATUS_STYLE.resolved : "border-red-200 bg-red-50 text-red-700"}`}
              >
                {m.status}
              </span>
            </span>
          </summary>
          <p className="mt-2 whitespace-pre-wrap font-['Inter'] text-[13px] text-stone-600">
            {m.body}
          </p>
          {m.error && (
            <p className="mt-2 break-all font-['Inter'] text-xs text-red-600">{m.error}</p>
          )}
        </details>
      ))}
    </div>
  );
}

function GrantByEmail() {
  const [email, setEmail] = useState("");
  const [users, setUsers] = useState<
    { user_id: string; name: string | null; emails: string[]; is_premium: boolean }[] | null
  >(null);
  const [busy, setBusy] = useState(false);
  const find = async () => {
    setBusy(true);
    try {
      setUsers(
        (await adminSupport<{ users: NonNullable<typeof users> }>({ action: "find_user", email }))
          .users,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Lookup failed");
    } finally {
      setBusy(false);
    }
  };
  const grant = async (id: string) => {
    if (!window.confirm("Give this account lifetime Premium?")) return;
    setBusy(true);
    try {
      await adminSupport({ action: "grant_user", user_id: id });
      toast.success("Premium granted");
      await find();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm space-y-2">
      <p className="font-['Inter'] text-xs font-semibold uppercase tracking-widest text-stone-400">
        Grant Premium by email
      </p>
      <div className="flex gap-2">
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && find()}
          placeholder="their sign-in email"
          className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 font-['Inter'] text-[13px] focus:outline-none focus:ring-2 focus:ring-stone-300"
        />
        <button
          onClick={find}
          disabled={busy || !email.trim()}
          className="rounded-lg border border-stone-200 px-3 py-2 font-['Inter'] text-[12px] font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
        >
          Find
        </button>
      </div>
      {users && users.length === 0 && (
        <p className="font-['Inter'] text-xs text-stone-500">
          No account with this email. They need to sign up on the site first.
        </p>
      )}
      {users?.map((u) => (
        <div
          key={u.user_id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stone-50 p-2 font-['Inter'] text-xs text-stone-600"
        >
          <span className="break-all">
            {u.name || "No name"} · {u.emails.join(", ")} · {u.user_id}
          </span>
          {u.is_premium ? (
            <span className="font-semibold text-emerald-700">Already Premium</span>
          ) : (
            <button
              onClick={() => grant(u.user_id)}
              disabled={busy}
              className="rounded-lg bg-stone-900 px-3 py-1.5 font-semibold text-white hover:bg-stone-700 disabled:opacity-50"
            >
              Grant Premium
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export default function SupportSection({ onOpenCount }: { onOpenCount?: (n: number) => void }) {
  const [filter, setFilter] = useState<Filter>("open");
  const [rows, setRows] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (filter === "mail") {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await adminSupport<{ rows: Ticket[]; open: number }>({
        action: "list",
        status: filter === "all" ? null : filter,
      });
      setRows(data.rows);
      onOpenCount?.(data.open);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load tickets");
    } finally {
      setLoading(false);
    }
  }, [filter, onOpenCount]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-head text-xl font-bold text-stone-900">Support</h2>
          <p className="font-['Inter'] text-xs text-stone-500">
            Payment problems and help requests from users.
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          aria-label="Refresh"
          className="rounded-lg border border-stone-200 bg-white p-2 text-stone-600 hover:bg-stone-50 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
        </button>
      </div>

      <GrantByEmail />

      <div className="flex gap-1 border-b border-stone-200">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`-mb-px border-b-2 px-3 py-2 font-['Inter'] text-[13px] font-semibold transition-colors ${filter === f.key ? "border-stone-900 text-stone-900" : "border-transparent text-stone-400 hover:text-stone-600"}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filter === "mail" && <EmailLog />}
      {filter !== "mail" && error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 font-['Inter'] text-sm text-red-700">
          {error}
        </p>
      )}
      {filter !== "mail" && !error && !loading && rows.length === 0 && (
        <p className="py-16 text-center font-['Inter'] text-sm text-stone-400">
          {filter === "open" ? "All caught up. No open tickets." : "Nothing here."}
        </p>
      )}
      <div className="space-y-3">
        {filter !== "mail" && rows.map((t) => <TicketCard key={t.id} t={t} onChanged={load} />)}
      </div>
    </div>
  );
}
