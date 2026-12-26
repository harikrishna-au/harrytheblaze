import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { BookOpen, Check, CheckCircle2 } from "lucide-react";
import { useRazorpay } from "@/hooks/useRazorpay";
import { track } from "@/lib/analytics";
import { safeReturnPath } from "@/lib/authReturn";
import { checkCoupon, type AppliedCoupon } from "@/lib/checkCoupon";
import { addDays, todayISO, type SkillId } from "@/lib/companies";
import { normalizeCoupon } from "@/lib/coupon";
import { payContext } from "@/lib/payContext";
import { SE_PRICE } from "@/lib/sePremium";
import { openSupport } from "@/lib/support";
import { TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { SE_GUIDE } from "@/pages/infosys-se/data";
import { AskWhyNot } from "../Ask";
import { FULL_ITEMS, type PassId } from "../data";
import { FREE_SET_COUNT, QUESTION_COUNT, SET_COUNT } from "../sets";
import { passName, usePasses } from "../pricing";
import { useStudy, type StudyState } from "../store";
import { Loading, Page, PageHeader, SkillTile, niceDate } from "../ui";

const RENEW_DAYS = 14;
const EXTRAS =
  "Also: the Infosys SE Playbook and mock, the resume builder, job match and the HackWithInfy guides.";

const until = (pass: { until: string | null }) =>
  pass.until ? `until ${niceDate(pass.until)}` : "with no end date";

/** What the Infy Pass opens. Everything else on the site needs a Drive or Season Pass. */
const INFY_ITEMS: Array<{ skill: SkillId; name: string; what: string }> = [
  {
    skill: "aptitude",
    name: "Infosys SE Playbook",
    what: `The ${SE_GUIDE.pages}-page PDF guide, with solved questions and interview answers.`,
  },
  {
    skill: "reasoning",
    name: "Full Infosys SE mock",
    what: "54 questions, with each section on its own timer.",
  },
  {
    skill: "coding",
    name: `All ${TOTAL_PROBLEMS} coding questions`,
    what: "By topic, easy to hard, for the SP and DSE rounds.",
  },
  {
    skill: "interview",
    name: "HackWithInfy guides",
    what: "Syllabus, tips, resources and past problems.",
  },
];

/** Which passes this member can buy now: no second Drive Pass while one runs, and renewals only near the end. */
function canBuy(pass: StudyState["pass"], infy: StudyState["infy"]): PassId[] {
  // The other two include everything in it, so it is only for someone with neither.
  if (!pass)
    return infy && infy.daysLeft > RENEW_DAYS ? ["drive", "season"] : ["drive", "season", "infy"];
  const left = pass.daysLeft ?? Infinity;
  if (pass.id === "drive") return left > 0 ? ["season"] : ["drive", "season"];
  if (pass.id === "season") return left <= RENEW_DAYS ? ["drive", "season"] : [];
  return [];
}

export function Pass() {
  const { ready, user, pass, infy, setupDone } = useStudy();
  const passes = usePasses();
  const { initiatePayment, isLoading } = useRazorpay();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const couponInput = useRef<HTMLInputElement>(null);

  const buyable = canBuy(pass, infy);
  const sold: PassId[] = passes.live || passes.loading ? ["drive", "season"] : ["drive"];
  if (passes.sellsInfy) sold.push("infy");
  const want = params.get("plan");
  const asked: PassId = want === "season" || want === "infy" ? want : "drive";
  const plan = [asked, ...sold].find((id) => sold.includes(id) && buyable.includes(id)) ?? asked;
  const forInfy = plan === "infy";
  const back = safeReturnPath(params.get("return_to"));

  const [code, setCode] = useState(() => normalizeCoupon(params.get("coupon")));
  const [applied, setApplied] = useState<AppliedCoupon | null>(null);
  const [checking, setChecking] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [note, setNote] = useState("");
  // Most people have no code, so the field stays folded and the pay button sits higher.
  const [couponOpen, setCouponOpen] = useState(() => !!code);

  const change = (patch: Record<string, string>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        return next;
      },
      { replace: true },
    );

  useEffect(() => {
    track("premium_popup_view", { context: payContext(back ?? "/pass").id });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once per visit

  const apply = async (raw: string, quiet = false) => {
    setChecking(true);
    setCouponError("");
    const found = await checkCoupon(raw, passes.live, passes.sellsInfy);
    setChecking(false);
    setApplied(found);
    if (found) {
      setCode(found.code);
      change({ coupon: found.code });
    } else if (!quiet) {
      setCouponError("That coupon code does not work. Check the spelling, or pay without it.");
      couponInput.current?.focus();
    }
  };

  // The coupon they came with: typed before signing in, or from a referral link.
  useEffect(() => {
    if (passes.loading) return;
    let kept: string | null = null;
    try {
      kept = localStorage.getItem("referral_coupon");
      localStorage.removeItem("auto_open_payment");
    } catch {
      /* no kept coupon */
    }
    const start = normalizeCoupon(params.get("coupon") ?? kept);
    if (start) {
      setCode(start);
      setCouponOpen(true);
      void apply(start, !params.get("coupon"));
    }
  }, [passes.loading]); // eslint-disable-line react-hooks/exhaustive-deps -- once, when prices are known

  const lowered = (id: PassId) => {
    const amount = applied?.prices[id];
    return amount !== undefined && amount < passes[id].price ? amount : null;
  };
  const chosen = passes[plan];
  const total = lowered(plan) ?? chosen.price;
  const saved = chosen.price - total;
  const other =
    applied && !saved ? sold.find((id) => id !== plan && lowered(id) !== null) : undefined;

  const onApply = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setCouponError("Enter a coupon code.");
      couponInput.current?.focus();
      return;
    }
    void apply(code);
  };

  const pay = async () => {
    setNote("");
    track("payment_click", { context: payContext(back ?? "/pass").id, plan });
    if (!user) {
      const here = new URLSearchParams(params);
      here.set("plan", plan);
      if (saved && applied) here.set("coupon", applied.code);
      navigate(`/login?return_to=${encodeURIComponent(`/pass?${here}`)}`);
      return;
    }
    const opened = await initiatePayment(
      total,
      saved ? applied?.code : undefined,
      passes.live ? plan : undefined,
      (verified) => {
        if (!verified) {
          setNote(
            "Your payment went through, but the pass is taking longer than usual to start. Do not pay again. It usually opens within a few minutes.",
          );
          return;
        }
        navigate("/pass/done", {
          replace: true,
          state: { plan, paid: total, coupon: saved ? applied?.code : undefined, back },
        });
      },
    );
    if (!opened) setNote("The payment window did not open. Nothing was charged. Try again.");
  };

  if (!ready) return <Loading>Checking your account</Loading>;

  const home = user ? (setupDone ? "/today" : "/setup") : "/";

  return (
    <Page
      title="Drive Pass, Season Pass and Infy Pass"
      description="Open every paid practice round, the AI mock interview and all coding questions. One payment, no auto-renewal."
      wide
    >
      <PageHeader
        back={{ to: home, label: user ? "Home" : "Back" }}
        title={pass && !buyable.length ? "You are all set" : "Get a pass"}
        sub={
          pass && !buyable.length
            ? "Every paid practice round is already open on your account."
            : passes.sellsInfy
              ? "One payment, no auto-renewal. Take the whole site, or Infosys only."
              : "One payment, no auto-renewal. Opens every paid practice round."
        }
      />

      {pass && (
        <div className="st-note st-split">
          <span>
            Your {passName(pass)} is active {until(pass)}.
            {pass.id === "season" && !buyable.length && pass.until
              ? ` You can renew it in its last ${RENEW_DAYS} days.`
              : ""}
          </span>
          <Link to="/practice" className="st-action-link">
            Go to practice
          </Link>
        </div>
      )}

      {!pass && infy && (
        <p className="st-note">
          Your Infy Pass is active until {niceDate(infy.until)}. A Drive or Season Pass adds every
          other company, the games and the AI interviews.
        </p>
      )}

      <div className={buyable.length ? "st-cols st-pass-cols" : undefined}>
        <div className="st-col-main">
          {buyable.length > 0 && (
            <section aria-labelledby="pass-choose-heading">
              <fieldset className="st-pass-grid">
                <legend id="pass-choose-heading" className="st-label">
                  Choose a pass
                </legend>
                {sold.map((id) => {
                  const p = passes[id];
                  const low = lowered(id);
                  const open = buyable.includes(id);
                  return (
                    <label key={id} className="st-pass-card">
                      <span className="st-pass-card-top">
                        <input
                          type="radio"
                          name="pass"
                          value={id}
                          checked={plan === id}
                          disabled={!open}
                          onChange={() => {
                            setNote("");
                            change({ plan: id });
                            track("pass_selected", { plan: id });
                          }}
                        />
                        <span className="st-row-t">
                          {p.name}
                          {(pass ? pass.id === id : id === "infy" && infy) ? " (current)" : ""}
                        </span>
                      </span>
                      <span className="st-pass-price">₹{low ?? p.price}</span>
                      <span className="st-small">
                        {p.days} days · {p.note}
                      </span>
                      <span className="st-small">
                        About ₹{Math.max(1, Math.round((low ?? p.price) / p.days))} a day
                      </span>
                    </label>
                  );
                })}
              </fieldset>
              {sold.length > 1 && (
                <p className="st-small" style={{ marginTop: 10 }}>
                  {passes.sellsInfy
                    ? "Drive and Season open the whole site, for different lengths of time. The Infy Pass opens Infosys preparation only."
                    : "Both open the same practice. The only difference is how long they last."}
                </p>
              )}
            </section>
          )}

          <section
            className="st-card quiet st-pass-included"
            aria-labelledby="pass-included-heading"
          >
            <h2 id="pass-included-heading">
              {forInfy ? "What is in the Infy Pass" : "What is included"}
            </h2>
            <ul className="st-list">
              {!forInfy && (
                <li className="st-row" style={{ minBlockSize: 52 }}>
                  <SkillTile skill="aptitude" size="sm" />
                  <span className="st-row-main">
                    <span className="st-row-t">All {SET_COUNT} practice sets</span>
                    <span className="st-small">
                      {QUESTION_COUNT} explained questions across the six skills. {FREE_SET_COUNT}{" "}
                      sets are free.
                    </span>
                  </span>
                </li>
              )}
              {(forInfy ? INFY_ITEMS : FULL_ITEMS).map((item) => (
                <li key={item.name} className="st-row" style={{ minBlockSize: 52 }}>
                  <SkillTile skill={item.skill} size="sm" />
                  <span className="st-row-main">
                    <span className="st-row-t">{item.name}</span>
                    <span className="st-small">{item.what}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="st-small">
              {forInfy
                ? "Not included: the practice sets past the free ones, other companies’ rounds, the harder game levels, AI interviews, the resume builder and job match. We are independent of Infosys."
                : `${EXTRAS} Calls with seniors are booked and paid separately.`}
            </p>
          </section>
        </div>

        {buyable.length > 0 && (
          <aside className="st-col-side">
            <section className="st-card focus st-stack" aria-labelledby="pass-total-heading">
              <h2 id="pass-total-heading">Order summary</h2>
              <div className="st-split">
                <div className="st-tight">
                  <strong>{chosen.name}</strong>
                  <p className="st-small">
                    {chosen.days} days, ends {niceDate(addDays(todayISO(), chosen.days))}
                  </p>
                </div>
                <div className="st-tight" style={{ textAlign: "end" }}>
                  <span className="st-pass-price">₹{total}</span>
                </div>
              </div>

              <details
                className="st-coupon-fold"
                open={couponOpen || forInfy}
                onToggle={(e) => setCouponOpen(e.currentTarget.open)}
              >
                <summary>{forInfy ? "Have an Infy Pass coupon?" : "Have a coupon code?"}</summary>
                <form className="st-field" onSubmit={onApply} noValidate>
                  <label htmlFor="coupon">
                    {forInfy ? "Infy Pass coupon code" : "Coupon code"}
                  </label>
                  <div className="st-coupon">
                    <input
                      ref={couponInput}
                      id="coupon"
                      name="coupon"
                      type="text"
                      className="st-input"
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value.toUpperCase());
                        // The price shown is always for the code shown.
                        setApplied(null);
                        setCouponError("");
                      }}
                      autoCapitalize="characters"
                      autoComplete="off"
                      spellCheck={false}
                      aria-invalid={!!couponError}
                      aria-describedby={forInfy ? "coupon-hint coupon-status" : "coupon-status"}
                    />
                    <button type="submit" className="st-btn" disabled={checking || passes.loading}>
                      {checking ? "Checking" : "Apply"}
                    </button>
                  </div>
                  {forInfy && (
                    <p id="coupon-hint" className="st-small">
                      Infy coupons work on this pass only.
                    </p>
                  )}
                  <div id="coupon-status" role="status">
                    {couponError && <p className="st-err">{couponError}</p>}
                    {saved > 0 && applied && (
                      <p className="st-good st-small">
                        {applied.code} saves you ₹{saved}.
                      </p>
                    )}
                    {other && applied && (
                      <p className="st-small">
                        {applied.code} works on the {passes[other].name} only.{" "}
                        {buyable.includes(other) && (
                          <button
                            type="button"
                            className="st-link"
                            onClick={() => change({ plan: other })}
                          >
                            Switch to it for ₹{lowered(other)}
                          </button>
                        )}
                      </p>
                    )}
                  </div>
                </form>
              </details>

              {note && (
                <p className="st-note" role="status">
                  {note}
                </p>
              )}

              <button
                type="button"
                className="st-btn main wide"
                onClick={pay}
                disabled={isLoading || passes.loading || checking}
              >
                {isLoading
                  ? "Opening payment"
                  : user
                    ? `Pay ₹${total}`
                    : `Sign in to pay ₹${total}`}
              </button>
              <p className="st-small">
                {user
                  ? "Paid securely through Razorpay, by UPI, card or net banking."
                  : `You will sign in and come straight back to the ${chosen.name}.`}{" "}
                <Link to="/refund" className="st-link">
                  Refund policy
                </Link>
              </p>
              <button
                type="button"
                className="st-link"
                onClick={() => openSupport("Payment issue")}
              >
                Paid already but it is not open?
              </button>
            </section>
            {!pass && <AskWhyNot context={payContext(back ?? "/pass").id} />}
            {!pass && !infy && (
              <Link to="/playbook" className="st-hub-card">
                <span className="st-tile st-tile-aptitude st-tile-md" aria-hidden="true">
                  <BookOpen />
                </span>
                <span className="st-row-main">
                  <span className="st-row-t">Only need the Infosys SE test?</span>
                  <span className="st-small">
                    The SE Playbook and timed mock are ₹{SE_PRICE} on their own.
                  </span>
                </span>
              </Link>
            )}
          </aside>
        )}
      </div>
    </Page>
  );
}

interface ReceiptState {
  plan?: PassId;
  paid?: number;
  coupon?: string;
  back?: string | null;
}

export function PassDone() {
  const { ready, user, pass, infy } = useStudy();
  const receipt = (useLocation().state as ReceiptState | null) ?? {};
  // An earlier "Payment failed" message must not sit on top of a payment that then worked.
  useEffect(() => {
    toast.dismiss();
  }, []);

  if (!ready) return <Loading>Checking your account</Loading>;
  if (!user)
    return <Navigate to={`/login?return_to=${encodeURIComponent("/pass/done")}`} replace />;
  // Someone with an Infy Pass who buys a bigger one sees that one, once the account has been read again.
  const held =
    pass ??
    (infy && (!receipt.plan || receipt.plan === "infy") ? { id: "infy" as const, ...infy } : null);
  if (!held) {
    // Just paid: the server has confirmed it, and the account is being read again.
    if (typeof receipt.paid === "number") return <Loading>Opening your pass</Loading>;
    return <Navigate to="/pass" replace />;
  }

  const rows: Array<[string, string]> = [
    ["Pass", passName(held)],
    ["Active", until(held)],
    ...(typeof receipt.paid === "number"
      ? [
          ["Amount", `₹${receipt.paid}${receipt.coupon ? ` (${receipt.coupon})` : ""}`] as [
            string,
            string,
          ],
        ]
      : []),
    ["Account", user.email],
  ];

  return (
    <Page title="Pass active" narrow>
      <PageHeader
        lead={
          <span className="st-tile st-tile-pine st-tile-lg" aria-hidden="true">
            <Check />
          </span>
        }
        title="Your pass is active"
        sub={
          held.id === "infy"
            ? "The SE Playbook, the full mock, every coding question and the HackWithInfy guides are open."
            : "Every paid practice round is now open on your account."
        }
      />
      <section className="st-card pine-accent st-stack" aria-labelledby="receipt-heading">
        <div className="st-receipt-head">
          <h2 id="receipt-heading">Receipt</h2>
          <span className="st-receipt-status">
            <CheckCircle2 aria-hidden="true" />
            Active
          </span>
        </div>
        <ul className="st-list" style={{ marginTop: 0, borderTop: 0 }}>
          {rows.map(([k, v]) => (
            <li key={k} className="st-row" style={{ minBlockSize: 48 }}>
              <span className="st-row-main st-small">{k}</span>
              <span className="st-row-t" style={{ textAlign: "end" }}>
                {v}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <Link
        to={safeReturnPath(receipt.back ?? null) ?? (held.id === "infy" ? "/playbook" : "/today")}
        className="st-btn main wide"
      >
        Continue
      </Link>
    </Page>
  );
}
