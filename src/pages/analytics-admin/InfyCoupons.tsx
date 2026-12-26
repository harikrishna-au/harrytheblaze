import { useState, type FormEvent } from "react";

export interface InfyAdmin {
  /** What the pass costs without a coupon. */
  price: number;
  codes: { code: string; price: number; active: boolean; created_at: string }[];
  sales: { count: number; revenue: number } | null;
}

const card = "rounded-xl border border-stone-200 bg-white p-4 shadow-sm";
const input =
  "mt-1 block min-h-[44px] w-full rounded-lg border border-stone-400 bg-white px-3 text-base text-stone-900";
const button =
  "min-h-[44px] rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-50";

/** Coupon codes that work on the Infy Pass and on nothing else. */
export default function InfyCoupons({
  infy,
  used,
  change,
}: {
  infy: InfyAdmin;
  /** How many times each code was used. */
  used: Record<string, number>;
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
        { action: "infy_save", code: name, price: amount },
        `${name} is on. Buyers pay ₹${amount}.`,
      )
    ) {
      setCode("");
      setPrice("");
    }
  };

  return (
    <section aria-labelledby="infy-h" className="space-y-3 font-['Inter']">
      <div>
        <h2 id="infy-h" className="font-head text-xl font-bold text-stone-900">
          Infy Pass coupons
        </h2>
        <p className="text-xs text-stone-600">
          These codes work on the ₹{infy.price} Infy Pass only, never on the Drive or Season Pass.
          {infy.sales &&
            ` Infy Passes sold: ${infy.sales.count.toLocaleString("en-IN")}, ₹${infy.sales.revenue.toLocaleString("en-IN")} collected.`}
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
            max={infy.price - 1}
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
          To change a price, save the same code again.
        </p>
      </form>

      <p
        role="status"
        className={`text-sm empty:hidden ${message?.ok ? "text-green-800" : "text-red-700"}`}
      >
        {message?.text}
      </p>

      {infy.codes.length === 0 ? (
        <p className={`${card} text-sm text-stone-600`}>No Infy codes yet.</p>
      ) : (
        <ul className={`${card} divide-y divide-stone-200 !py-1`}>
          {infy.codes.map((c) => (
            <li key={c.code} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="break-all text-sm font-semibold text-stone-900">{c.code}</p>
                <p className="text-xs text-stone-600">
                  Buyer pays ₹{c.price} · used {used[c.code] ?? 0} times ·{" "}
                  {!c.active ? "off" : c.price < infy.price ? "on" : "no effect at this price"}
                </p>
              </div>
              <button
                type="button"
                className={button}
                disabled={busy}
                onClick={() =>
                  void run(
                    { action: "infy_active", code: c.code, active: !c.active },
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
