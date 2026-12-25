import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, ChevronDown, Loader2 } from "lucide-react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { OPEN_SUPPORT_EVENT } from "@/lib/support";
import BuntyClip from "@/components/BuntyClip";

const CATEGORIES = [
  "Payment issue",
  "Technical problem",
  "Feature request",
  "Account help",
  "Other",
];

export default function CustomerSupport({ onReady }: { onReady?: () => void }) {
  const { user } = useUser();
  const { getToken } = useAuth();
  const [paymentRef, setPaymentRef] = useState("");
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState(user?.primaryEmailAddress?.emailAddress ?? "");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const c = (e as CustomEvent).detail?.category;
      if (c && CATEGORIES.includes(c)) setCategory(c);
      const ref = (e as CustomEvent).detail?.paymentRef;
      if (typeof ref === "string" && ref) setPaymentRef(ref);
      setSubmitted(false);
      setOpen(true);
    };
    window.addEventListener(OPEN_SUPPORT_EVENT, onOpen);
    onReady?.();
    return () => window.removeEventListener(OPEN_SUPPORT_EVENT, onOpen);
  }, [onReady]);

  useEffect(() => {
    // The email box starts empty if Clerk hadn't loaded yet on first render.
    const e = user?.primaryEmailAddress?.emailAddress;
    if (e) setEmail((cur) => cur || e);
  }, [user]);

  const handleSubmit = async () => {
    if (!message.trim()) {
      toast.error("Please describe your issue.");
      return;
    }
    if (!email.trim()) {
      toast.error("Please enter your email.");
      return;
    }

    if (category === "Payment issue" && !user) {
      toast.error("Please sign in with the account you paid from.");
      return;
    }

    setLoading(true);
    try {
      const token = await getToken();
      const { data, error } = await supabase.functions.invoke("support-ticket", {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: {
          action: "create",
          category: category || "Other",
          message: message.trim(),
          email: email.trim(),
          name: user?.fullName || null,
          payment_ref: paymentRef.trim() || null,
        },
      });
      if (error || data?.error) {
        const body = await (error as { context?: Response } | null)?.context
          ?.json?.()
          .catch(() => null);
        throw new Error(data?.error || body?.error || "");
      }

      setSubmitted(true);
      setMessage("");
      setCategory("");
      setPaymentRef("");
    } catch (e) {
      toast.error(
        e instanceof Error && e.message
          ? e.message
          : "Failed to send. Email us at support@youreselected.in",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setTimeout(() => setSubmitted(false), 400);
  };

  return (
    <>
      {/* Opened from Bunty (components/BuntyCompanion) or openSupport() from anywhere. */}
      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            data-support-panel
            className="fixed bottom-5 right-3 z-[199] w-[min(320px,calc(100vw-24px))] sm:right-6 rounded-3xl bg-white border border-stone-100 shadow-2xl overflow-hidden"
            style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.12)" }}
          >
            {/* Header */}
            <div
              className="px-5 py-4 border-b border-stone-100 flex items-center justify-between"
              style={{ background: "var(--color-paper)" }}
            >
              <div className="flex items-center gap-3">
                {/* Bunty listens, writes while you type, talks while sending, and gives a thumbs-up when it is sent. */}
                <BuntyClip
                  mood={submitted ? "sent" : loading ? "talk" : message ? "write" : "listen"}
                  loop={!submitted}
                  label="Bunty is helping"
                  className="-my-1 w-14 shrink-0"
                />
                <div>
                  <p className="font-head font-bold text-[14px] text-stone-900">Support</p>
                  <p className="font-['Inter'] text-xs text-stone-400 mt-0.5">
                    We reply within 24 hours
                  </p>
                </div>
              </div>
              <span className="flex items-center gap-2">
                <button
                  onClick={handleClose}
                  aria-label="Close support"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-stone-500 hover:bg-stone-100 active:scale-95 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </span>
            </div>

            <div className="p-5">
              <AnimatePresence mode="wait">
                {submitted ? (
                  <motion.div
                    key="done"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-center py-6 space-y-3"
                  >
                    <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center mx-auto">
                      <Send className="w-5 h-5 text-emerald-600" />
                    </div>
                    <p className="font-head font-bold text-stone-900 text-[15px]">Message sent!</p>
                    <p className="font-['Inter'] text-[12px] text-stone-500">
                      We'll get back to you at
                      <br />
                      <span className="font-semibold text-stone-700">{email}</span>
                    </p>
                    <button
                      onClick={handleClose}
                      className="mt-2 text-[12px] font-['Inter'] font-medium text-stone-500 underline underline-offset-2"
                    >
                      Close
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-3"
                  >
                    {/* Category */}
                    <div className="relative">
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full appearance-none bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 font-['Inter'] text-base sm:text-[13px] text-stone-700 focus:outline-none focus:ring-2 focus:ring-stone-300 pr-8"
                      >
                        <option value="">Select a topic</option>
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-2.5 top-3 w-3.5 h-3.5 text-stone-400 pointer-events-none" />
                    </div>

                    {/* Email */}
                    <input
                      type="email"
                      placeholder="Your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 font-['Inter'] text-base sm:text-[13px] text-stone-700 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-300"
                    />

                    {category === "Payment issue" && (
                      <input
                        type="text"
                        placeholder="Payment ID (pay_...) from your receipt"
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 font-['Inter'] text-base sm:text-[13px] text-stone-700 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-300"
                      />
                    )}

                    {/* Message */}
                    <textarea
                      placeholder={
                        category === "Payment issue"
                          ? "I paid but Premium is not active..."
                          : "Describe your issue..."
                      }
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={3}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 font-['Inter'] text-base sm:text-[13px] text-stone-700 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-300 resize-none"
                    />

                    <button
                      onClick={handleSubmit}
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-stone-900 text-white font-['Inter'] font-semibold text-[13px] hover:bg-stone-700 active:scale-[0.98] transition-all disabled:opacity-60"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" /> Send message
                        </>
                      )}
                    </button>

                    <p className="text-center font-['Inter'] text-xs text-stone-400">
                      Or email us at{" "}
                      <a
                        href="mailto:support@youreselected.in"
                        className="text-stone-600 underline underline-offset-2"
                      >
                        support@youreselected.in
                      </a>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
