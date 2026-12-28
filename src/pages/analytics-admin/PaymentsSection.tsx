import { useCallback, useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Loader2, RefreshCw } from "lucide-react";
import { getAdminSecret } from "@/lib/admin-auth";
import PassCoupons, { type PassCouponList } from "./PassCoupons";

interface Coupon {
  code: string;
  count: number;
  firstUsed: string;
  lastUsed: string;
  variants: string[];
}
interface SeSales {
  count: number;
  revenue: number;
  today: number;
  last7: number;
  emailPending: number;
  lastPaidAt: string | null;
}
interface Result {
  totalRedemptions: number;
  rows: number;
  truncated: boolean;
  coupons: Coupon[];
  se?: SeSales | null;
  passes?: PassCouponList[] | null;
  infySales?: { count: number; revenue: number } | null;
}

/** Reads the page's numbers. With an action it changes a coupon first. */
async function call(body: Record<string, unknown> = {}): Promise<Result> {
  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-coupons`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      "x-admin-key": getAdminSecret(),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(
      res.status === 401
        ? "Admin session expired. Log out and log in again."
        : data?.error || `Request failed (${res.status})`,
    );
  return data as Result;
}

const card = "rounded-xl border border-stone-200 bg-white p-4 shadow-sm";
const h3 = "font-['Inter'] text-xs font-semibold uppercase tracking-widest text-stone-400";
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function PaymentsSection() {
  const [data, setData] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await call());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load coupon stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-head text-xl font-bold text-stone-900">Payments</h2>
          <p className="font-['Inter'] text-xs text-stone-500">
            Infosys SE Playbook and Infy Pass sales, coupons for each pass, and coupon usage.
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

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 font-['Inter'] text-sm text-red-700">
          {error}
        </div>
      )}

      {data && data.se && (
        <section aria-label="Infosys SE Playbook sales" className="space-y-3">
          <div>
            <h2 className="font-head text-xl font-bold text-stone-900">Infosys SE Playbook</h2>
            <p className="font-['Inter'] text-xs text-stone-500">
              Paid orders for the ₹99 pack, all time
              {data.se.lastPaidAt && ` · last sale ${day(data.se.lastPaidAt)}`}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className={`${card} !border-amber-300 !bg-amber-50`}>
              <p className={h3}>SE sales</p>
              <p className="mt-1 font-head text-3xl font-bold text-stone-900">
                {data.se.count.toLocaleString("en-IN")}
              </p>
              <p className="font-['Inter'] text-xs text-stone-500">
                ₹{data.se.revenue.toLocaleString("en-IN")} collected
              </p>
            </div>
            <div className={card}>
              <p className={h3}>Today</p>
              <p className="mt-1 font-head text-3xl font-bold text-stone-900">
                {data.se.today.toLocaleString("en-IN")}
              </p>
              <p className="font-['Inter'] text-xs text-stone-500">since midnight IST</p>
            </div>
            <div className={card}>
              <p className={h3}>Last 7 days</p>
              <p className="mt-1 font-head text-3xl font-bold text-stone-900">
                {data.se.last7.toLocaleString("en-IN")}
              </p>
              <p className="font-['Inter'] text-xs text-stone-500">sales</p>
            </div>
            <div
              className={`${card} ${data.se.emailPending > 0 ? "!border-red-300 !bg-red-50" : ""}`}
            >
              <p className={h3}>PDF email not sent</p>
              <p
                className={`mt-1 font-head text-3xl font-bold ${data.se.emailPending > 0 ? "text-red-700" : "text-stone-900"}`}
              >
                {data.se.emailPending.toLocaleString("en-IN")}
              </p>
              <p className="font-['Inter'] text-xs text-stone-500">
                {data.se.emailPending > 0
                  ? "buyers paid but have no PDF yet"
                  : "every buyer has their PDF"}
              </p>
            </div>
          </div>
        </section>
      )}

      {data?.infySales && (
        <p className={`${card} font-['Inter'] text-sm text-stone-800`}>
          Infy Passes sold: {data.infySales.count.toLocaleString("en-IN")}, ₹
          {data.infySales.revenue.toLocaleString("en-IN")} collected.
        </p>
      )}
      {data?.passes?.map((pass) => (
        <PassCoupons key={pass.id} pass={pass} change={async (body) => setData(await call(body))} />
      ))}

      {data && (
        <>
          <div>
            <h2 className="font-head text-xl font-bold text-stone-900">Coupon usage</h2>
            <p className="font-['Inter'] text-xs text-stone-500">
              All passes together, since the last reset. Upper and lower case count as the same
              coupon.
              {data.truncated && " Showing the oldest part only."}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className={card}>
              <p className={h3}>Total redemptions</p>
              <p className="mt-1 font-head text-3xl font-bold text-stone-900">
                {data.totalRedemptions.toLocaleString("en-IN")}
              </p>
            </div>
            <div className={card}>
              <p className={h3}>Different coupons</p>
              <p className="mt-1 font-head text-3xl font-bold text-stone-900">
                {data.coupons.length}
              </p>
            </div>
            <div className={`${card} col-span-2 sm:col-span-1`}>
              <p className={h3}>Most used</p>
              <p className="mt-1 truncate font-head text-xl font-bold text-stone-900">
                {data.coupons[0]?.code ?? "—"}
              </p>
              {data.coupons[0] && (
                <p className="font-['Inter'] text-xs text-stone-500">
                  {data.coupons[0].count} redemptions
                </p>
              )}
            </div>
          </div>

          {data.coupons.length === 0 ? (
            <div className={`${card} text-center font-['Inter'] text-sm text-stone-500`}>
              No coupons used yet.
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.coupons.map((c) => (
                  <div key={c.code} className={card}>
                    <p
                      className="truncate font-['Inter'] text-sm font-semibold text-stone-900"
                      title={c.code}
                    >
                      {c.code}
                    </p>
                    <p className="mt-1 font-head text-2xl font-bold text-stone-900">{c.count}</p>
                    <p className="font-['Inter'] text-xs text-stone-500">
                      redemptions · last used {day(c.lastUsed)}
                    </p>
                    {c.variants.length > 1 && (
                      <p className="mt-2 font-['Inter'] text-xs text-stone-400">
                        Merged from: {c.variants.join(", ")}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className={card}>
                <p className={h3}>Redemptions by coupon</p>
                <div className="mt-3 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.coupons} margin={{ left: -18, right: 8, top: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis
                        dataKey="code"
                        tick={{ fontSize: 11, fill: "#78716c" }}
                        interval={0}
                        angle={-20}
                        textAnchor="end"
                        height={60}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#78716c" }} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      <Bar
                        dataKey="count"
                        name="Redemptions"
                        fill="#d97706"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
