import { useState } from "react";
import { Check } from "lucide-react";
import PaymentPopup from "@/components/PaymentPopup";
import PassBadge, { GOLD, GOLD_INK, TIER_LOOK } from "@/components/PassBadge";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { PASS_COPY, usePricing, wasPrice } from "@/lib/passes";

const card = "border border-[var(--line)] bg-[var(--surface)] p-5";

function Meter({ left, total, color }: { left: number; total: number; color: string }) {
  const pct = Math.max(0, Math.min(100, (left / total) * 100));
  return (
    <div
      className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--raised)]"
      role="meter"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={left}
      aria-label="Days left on your pass"
    >
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

/** The profile's plan card. What it says depends on who is looking. */
export default function PlanCard() {
  const { tier, daysLeft, expiresAt, loading } = usePremiumStatus();
  const pricing = usePricing();
  const [open, setOpen] = useState(false);
  if (loading) return null;

  const look = TIER_LOOK[tier];
  const until = expiresAt
    ? new Date(expiresAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;
  const days = daysLeft ?? 0;
  const btn =
    "inline-flex items-center justify-center rounded-full px-4 py-2 text-[13px] font-semibold";

  let body: React.ReactNode;
  if (tier === "founder") {
    body = (
      <div
        className="rounded-[20px] p-5"
        style={{
          background: GOLD,
          color: GOLD_INK,
          boxShadow: `inset 0 0 0 1px ${look.ring}, 0 8px 24px -12px rgba(160, 110, 10, 0.55)`,
        }}
      >
        <PassBadge tier="founder" daysLeft={null} />
        <p className="mt-3 text-2xl" style={{ fontFamily: "var(--display)", color: GOLD_INK }}>
          Season Pass, for good
        </p>
        <p className="mt-1 text-[14px] opacity-90">
          You bought Premium before passes existed. Your Season Pass never ends, and new tools come
          to you first. Thank you for backing us early.
        </p>
      </div>
    );
  } else if (tier === "drive" || tier === "season") {
    const total = tier === "drive" ? 60 : 180;
    const ending = tier === "drive" ? days <= 7 : days <= 14;
    const color = ending ? "var(--sindoor)" : look.color;
    body = (
      <div className="rounded-[20px] border-2 p-5" style={{ borderColor: look.ring }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PassBadge tier={tier} daysLeft={daysLeft} />
          <span className="text-[12px] text-[var(--ink-3)]">Runs until {until}</span>
        </div>
        <p className="mt-3 text-3xl tabular-nums" style={{ fontFamily: "var(--display)", color }}>
          {days} {days === 1 ? "day" : "days"} left
        </p>
        <Meter left={days} total={total} color={color} />
        <p className="mt-3 text-[13px] text-[var(--ink-3)]">
          {tier === "drive"
            ? ending
              ? "Your Drive Pass ends this week. Facing more drives? The Season Pass covers six months."
              : "Full access until your drive. More drives coming? The Season Pass covers six months."
            : ending
              ? "Your Season Pass ends soon. Renew to keep every company and every tool."
              : "Every company and every tool, for the whole season."}
        </p>
        {pricing.live && (tier === "drive" || ending) && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={`${btn} mt-3 bg-[var(--ink)] !text-[var(--ground)]`}
          >
            {tier === "drive"
              ? `Move to Season Pass · ₹${pricing.season?.price ?? ""}`
              : `Renew Season Pass · ₹${pricing.season?.price ?? ""}`}
          </button>
        )}
      </div>
    );
  } else if (tier === "premium") {
    body = (
      <div className="rounded-[20px] border border-[var(--line-strong)] p-5">
        <PassBadge tier="premium" daysLeft={null} />
        <p className="mt-3 text-[14px]">
          Full access{until ? ` until ${until}` : ""}. Thanks for being a member.
        </p>
      </div>
    );
  } else {
    body =
      pricing.live && pricing.drive && pricing.season ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[pricing.drive, pricing.season].map((p) => (
            <div
              key={p.id}
              className="rounded-[20px] border-2 p-4"
              style={{ borderColor: TIER_LOOK[p.id].ring }}
            >
              <PassBadge tier={p.id} daysLeft={null} />
              <p className="mt-2 text-3xl" style={{ fontFamily: "var(--display)" }}>
                ₹{p.price}
                {wasPrice(p) && (
                  <span className="ml-2 align-middle text-base line-through opacity-60">
                    ₹{wasPrice(p)}
                  </span>
                )}
              </p>
              <p className="text-[13px] text-[var(--ink-3)]">{PASS_COPY[p.id].tagline}</p>
              <ul className="mt-2 space-y-1 text-[13px]">
                {PASS_COPY[p.id].points.map((pt) => (
                  <li key={pt} className="flex gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {pt}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={`${btn} bg-[var(--agni)] text-white sm:col-span-2`}
          >
            Pick a pass
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[14px]">
            You are on the free plan. Premium unlocks every level, all coding questions and the AI
            mock interview.
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={`${btn} bg-[var(--agni)] text-white`}
          >
            Unlock · {pricing.priceLabel}
          </button>
        </div>
      );
  }

  return (
    <section className={card} aria-label="Your plan">
      <h2 className="mb-3 text-lg" style={{ fontFamily: "var(--display)" }}>
        Your plan
      </h2>
      {body}
      <PaymentPopup isOpen={open} onClose={() => setOpen(false)} />
    </section>
  );
}
