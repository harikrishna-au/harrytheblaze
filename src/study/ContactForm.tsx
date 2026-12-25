import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Smartphone } from "lucide-react";
import { track } from "@/lib/analytics";
import {
  NUMBER_NOTICE,
  WHATSAPP_CONSENT,
  mayAsk,
  toMobile,
} from "../../supabase/functions/_shared/contact";
import { useContact, type ContactSource } from "./contact";
import "./contact.css";

export interface ContactDraft {
  phone: string;
  whatsapp: boolean;
}
export const EMPTY_DRAFT: ContactDraft = { phone: "", whatsapp: false };

/** What is wrong with it, or nothing. An empty box is fine: the number is their choice. */
export const draftError = (d: ContactDraft) =>
  d.phone.trim() && !toMobile(d.phone) ? "Enter a 10-digit Indian mobile number." : "";

/** The number, what it is for, and a separate tick for WhatsApp, which is never ticked for them. */
export function ContactFields({
  draft,
  onChange,
  error,
  label = "Mobile number",
  onSeen,
}: {
  draft: ContactDraft;
  onChange: (d: ContactDraft) => void;
  error: string;
  label?: string;
  /** Called when the box has been on screen. Passing by one they never saw is not a "Not now". */
  onSeen?: () => void;
}) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef(onSeen);
  seen.current = onSeen;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // The bottom of a phone is covered by the save button.
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        seen.current?.();
      },
      { rootMargin: "0px 0px -90px 0px" },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div className="ct-fields">
      <label htmlFor={id} className="st-label">
        {label}
      </label>
      <div className="ct-phone" ref={box}>
        <span aria-hidden="true">+91</span>
        <input
          id={id}
          type="tel"
          name="mobile"
          autoComplete="tel-national"
          inputMode="tel"
          maxLength={20}
          className="st-input"
          value={draft.phone}
          onChange={(e) => onChange({ ...draft, phone: e.target.value })}
          aria-invalid={!!error}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
        />
      </div>
      <p id={`${id}-hint`} className="st-small">
        {NUMBER_NOTICE}
      </p>
      {draft.phone.trim() !== "" && (
        <label className="st-check ct-agree">
          <input
            type="checkbox"
            checked={draft.whatsapp}
            onChange={(e) => onChange({ ...draft, whatsapp: e.target.checked })}
          />
          <span>{WHATSAPP_CONSENT}</span>
        </label>
      )}
      {error && (
        <p id={`${id}-error`} className="st-err" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** The number on its own, with its own button: on Home and on the profile. */
export function ContactForm({
  from,
  onDone,
  onCancel,
  cancel,
  whatsapp = false,
}: {
  from: ContactSource;
  onDone?: () => void;
  onCancel: () => void;
  cancel: string;
  /** Their own earlier choice, when they are changing the number. */
  whatsapp?: boolean;
}) {
  const { save } = useContact();
  const [draft, setDraft] = useState({ ...EMPTY_DRAFT, whatsapp });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const wrong = draft.phone.trim() ? draftError(draft) : "Enter your mobile number.";
    setError(wrong);
    if (wrong) {
      form.querySelector<HTMLInputElement>("[type=tel]")?.focus();
      return;
    }
    setBusy(true);
    try {
      await save(draft, from);
      track("contact_saved", { from, whatsapp: draft.whatsapp });
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save it. Try again.");
      setBusy(false);
    }
  };
  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="ct-form">
      <ContactFields
        draft={draft}
        error={error}
        onChange={(d) => {
          setDraft(d);
          setError("");
        }}
      />
      <div className="st-actions">
        <button type="submit" className="st-btn" disabled={busy}>
          {busy ? "Saving" : "Save number"}
        </button>
        <button type="button" className="st-link" onClick={onCancel}>
          {cancel}
        </button>
      </div>
    </form>
  );
}

/** On Home, for students who joined before we asked. Once, once more after two weeks, then never. */
export function ContactAsk() {
  const { contact, skip } = useContact();
  const [state, setState] = useState<"ask" | "saved" | "gone">("ask");
  if (state === "saved")
    return (
      <aside className="hc-alert ct-ok" role="status">
        <Smartphone aria-hidden="true" />
        <p>
          <strong>Number saved.</strong> Change or delete it any time on your profile.
        </p>
      </aside>
    );
  if (state === "gone" || typeof contact === "string" || !mayAsk(contact)) return null;
  return (
    <section className="ct-ask" aria-labelledby="ct-h">
      <h2 id="ct-h">Add your mobile number</h2>
      <ContactForm
        from="home"
        cancel="Not now"
        onDone={() => setState("saved")}
        onCancel={() => {
          setState("gone");
          track("contact_skipped", { from: "home" });
          // If this does not reach the server they are asked again next time, which is fine.
          void skip().catch(() => {});
        }}
      />
    </section>
  );
}
