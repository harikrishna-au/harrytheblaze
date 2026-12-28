import { useState, type FormEvent } from "react";

export interface PassCouponList {
  id: string;
  name: string;
  /** What the pass costs without a coupon. */
  price: number;
  codes: { code: string; price: number; active: boolean; used: number }[];
}

const card = "rounded-xl border border-stone-200 bg-white p-4 shadow-sm";
const input =
  "mt-1 block min-h-[44px] w-full rounded-lg border border-stone-400 bg-white px-3 text-base text-stone-900";
const button =
  "min-h-[44px] rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-50";

/** The coupon codes of one pass. They work on that pass and on nothing else. */
export default function PassCoupons({
  pass,
  change,
}: {
  pass: PassCouponList;
  change: (body: Record<string, unknown>) => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const run = async (body: Record<string, unknown>, done: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await change(body);
      setMessage({ ok: true, text: done });
      return true;
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "That did not work." });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const name = code.trim().toUpperCase();
    const amount = Number(price);
    if (
      await run(
        { action: "coupon_save", plan: pass.id, code: name, price: amount },
        `${name} is on for the ${pass.name}. Buyers pay ₹${amount}.`,
      )
    ) {
      setCode("");
      setPrice("");
    }
  };

  return (
    <section aria-labelledby={`${pass.id}-codes`} className="space-y-3 font-['Inter']">
      <div>
        <h2 id={`${pass.id}-codes`} className="font-head text-xl font-bold text-stone-900">
          {pass.name} coupons
        </h2>
        <p className="text-xs text-stone-600">
          These codes work on the ₹{pass.price} {pass.name} only.
        </p>
      </div>

      <form
        onSubmit={save}
        className={`${card} grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end`}
      >
        <label className="text-sm font-medium text-stone-800">
          Code
          <input
            className={input}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            required
            minLength={3}
            maxLength={30}
            pattern="[A-Za-z0-9_\-]+"
            title="Letters, numbers, dashes and underscores"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </label>
        <label className="text-sm font-medium text-stone-800">
          Buyer pays (₹)
          <input
            className={input}
            type="number"
            inputMode="numeric"
            min={1}
            max={pass.price - 1}
            step={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </label>
        <button type="submit" className={button} disabled={busy}>
          {busy ? "Saving" : "Save code"}
        </button>
        <p className="text-xs text-stone-600 sm:col-span-3">
          To change a price, save the same code again. Another pass can use the same code at its own
          price.
        </p>
      </form>

      <p
        role="status"
        className={`text-sm empty:hidden ${message?.ok ? "text-green-800" : "text-red-700"}`}
      >
        {message?.text}
      </p>

      {pass.codes.length === 0 ? (
        <p className={`${card} text-sm text-stone-600`}>No codes yet.</p>
      ) : (
        <ul className={`${card} divide-y divide-stone-200 !py-1`}>
          {pass.codes.map((c) => (
            <li key={c.code} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="break-all text-sm font-semibold text-stone-900">{c.code}</p>
                <p className="text-xs text-stone-600">
                  Buyer pays ₹{c.price} · used {c.used} times ·{" "}
                  {!c.active ? "off" : c.price < pass.price ? "on" : "no effect at this price"}
                </p>
              </div>
              <button
                type="button"
                className={button}
                disabled={busy}
                onClick={() =>
                  void run(
                    { action: "coupon_active", plan: pass.id, code: c.code, active: !c.active },
                    `${c.code} is ${c.active ? "off" : "on"}.`,
                  )
                }
              >
                Turn {c.active ? "off" : "on"}
                <span className="sr-only"> {c.code}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
