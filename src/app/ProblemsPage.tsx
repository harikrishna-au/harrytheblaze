import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { Check, ExternalLink, Lock } from "lucide-react";
import SEO from "@/components/SEO";
import PaymentPopup from "@/components/PaymentPopup";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { useCodingProgress } from "@/hooks/useCodingProgress";
import { PROMO_ACTIVE, PROMO_PRICE, REGULAR_PRICE } from "@/lib/promo";
import { takeSeUnlock } from "@/lib/sePremium";
import { CODING_TOPICS, FREE_COUNT, FREE_IDS, TOTAL_PROBLEMS, type Difficulty } from "@/pages/coding-questions/data";
import AppShell from "./AppShell";
import { sourceName, usePractice } from "./practice";

type Status = "all" | "todo" | "done";
const DIFFS: Array<"All" | Difficulty> = ["All", "Easy", "Medium", "Hard"];

export default function ProblemsPage() {
  const { isSignedIn } = useAuth();
  const { isPremium, loading: premiumLoading } = usePremiumStatus();
  const { done, toggle, reset, signedIn } = useCodingProgress();
  const { record, undo } = usePractice();
  const [params, setParams] = useSearchParams();
  const [showPayment, setShowPayment] = useState(false);

  // Arrived from sign-up on the SP/DSE page: the "send me here" note has done its job.
  useEffect(() => { takeSeUnlock("/coding-questions"); }, []);

  const q = params.get("q") ?? "";
  const rawTopic = params.get("topic") ?? "all";
  const topicId = CODING_TOPICS.some((t) => t.id === rawTopic) ? rawTopic : "all"; // an unknown topic in a link falls back to all
  const diff = (DIFFS.includes(params.get("d") as Difficulty) ? params.get("d") : "All") as "All" | Difficulty;
  const status = (["todo", "done"].includes(params.get("s") ?? "") ? params.get("s") : "all") as Status;
  const set = (k: string, v: string, empty: string) => {
    const next = new URLSearchParams(params);
    if (!v || v === empty) next.delete(k); else next.set(k, v);
    setParams(next, { replace: true });
  };

  const unlocked = isPremium;
  const canSee = (id: string) => unlocked || FREE_IDS.has(id);
  const price = PROMO_ACTIVE ? PROMO_PRICE : REGULAR_PRICE;

  const all = useMemo(() => CODING_TOPICS.flatMap((t) => t.problems.map((p) => ({ p, t }))), []);
  const needle = q.trim().toLowerCase();
  const matches = (p: (typeof all)[number]["p"], t: (typeof all)[number]["t"]) =>
    (topicId === "all" || t.id === topicId) &&
    (diff === "All" || p.difficulty === diff) &&
    (!needle || p.title.toLowerCase().includes(needle) || t.title.toLowerCase().includes(needle));
  const rows = useMemo(
    () => all.filter(({ p, t }) => canSee(p.id) && matches(p, t) && (status === "all" || (status === "done") === done.has(p.id))),
    [all, topicId, diff, status, needle, done, unlocked], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // Locked problems that fit the current filters, so the unlock row says what it would add.
  const lockedMatching = status === "done" ? 0 : all.filter(({ p, t }) => !canSee(p.id) && matches(p, t)).length;

  const visibleTotal = unlocked ? TOTAL_PROBLEMS : FREE_COUNT;
  const totalDone = all.filter(({ p }) => canSee(p.id) && done.has(p.id)).length;
  const pct = Math.round((totalDone / visibleTotal) * 100);
  const filtered = Boolean(needle) || diff !== "All" || status !== "all";

  const unlock = () => {
    if (!isSignedIn) {
      try { localStorage.setItem("auto_open_payment", "true"); } catch { /* ignore */ }
      window.location.href = "/login";
      return;
    }
    setShowPayment(true);
  };

  const tick = (id: string) => {
    const was = done.has(id);
    toggle(id);
    if (was) undo(); else record();
  };

  const handleReset = () => {
    const ids = [...done].filter(canSee);
    if (window.confirm(`Reset all ${ids.length} ticked problems?`)) reset(ids);
  };

  return (
    <AppShell>
      <SEO
        title="Infosys SP & DSE Coding Questions | you’re selected"
        description="Coding practice problems for the Infosys SP and DSE rounds, grouped by topic and linked to public problem pages. 50 free, the full set for Premium."
      />
      <div className="ws-page">
        <h1 className="ws-h1">Problems</h1>
        <p className="ws-sub">
          Practice problems for the Infosys SP and DSE coding rounds, grouped by topic. Each one links to a public problem page.
        </p>
        <p className="ws-sub"><Link to="/everyday-india-coding" className="ws-link">Try Everyday India Coding 50 →</Link> — a separate set with an in-site editor.</p>

        <div className="ws-bar-top">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px" }}>
            <span><b>{totalDone}</b> of {visibleTotal} done</span>
            <span className="ws-bar" style={{ flex: 1, minWidth: 120 }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress"><i style={{ width: `${pct}%` }} /></span>
            <span className="ws-faint">
              {signedIn ? "Saved to your account" : <><Link to="/login" className="ws-link">Sign in</Link> to keep progress</>}
            </span>
            {totalDone > 0 && <button type="button" className="ws-link ws-faint" onClick={handleReset}>Reset</button>}
          </div>
        </div>

        <div className="ws-filters">
          <input
            data-page-search
            className="ws-input"
            type="search"
            value={q}
            onChange={(e) => set("q", e.target.value, "")}
            placeholder="Search by title or topic"
            aria-label="Search problems"
          />
          <select className="ws-select" aria-label="Topic" value={topicId} onChange={(e) => set("topic", e.target.value, "all")}>
            <option value="all">All topics</option>
            {CODING_TOPICS.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          <div className="ws-seg" role="group" aria-label="Difficulty">
            {DIFFS.map((d) => <button key={d} type="button" aria-pressed={diff === d} onClick={() => set("d", d, "All")}>{d}</button>)}
          </div>
          <div className="ws-seg" role="group" aria-label="Status">
            {(["all", "todo", "done"] as Status[]).map((s) => (
              <button key={s} type="button" aria-pressed={status === s} onClick={() => set("s", s, "all")}>{s === "all" ? "All" : s === "todo" ? "To do" : "Done"}</button>
            ))}
          </div>
        </div>

        <div className="ws-list" role="table" aria-label="Problems" style={{ marginTop: 16 }}>
          <div className="ws-list-h" role="row">
            <span role="columnheader"><span className="sr">Status</span></span>
            <span role="columnheader">Title</span>
            <span role="columnheader">Topic</span>
            <span role="columnheader">Source</span>
            <span role="columnheader">Difficulty</span>
          </div>
          {rows.length === 0 ? (
            <p className="ws-empty">
              {lockedMatching > 0
                ? "No free problems match these filters."
                : filtered ? "No problems match these filters. Clear a filter or change the search." : "Nothing here yet."}
            </p>
          ) : (
            rows.map(({ p, t }) => {
              const on = done.has(p.id);
              return (
                <div key={p.id} className="ws-row" role="row" data-done={on}>
                  <span className="st" role="cell">
                    <button type="button" onClick={() => tick(p.id)} aria-pressed={on} aria-label={`${on ? "Unmark" : "Mark"} ${p.title} as done`}>
                      <span className="ws-tick" data-on={on}>{on && <Check strokeWidth={3} aria-hidden />}</span>
                    </button>
                  </span>
                  <span className="ti" role="cell">
                    {p.link ? (
                      <a href={p.link} target="_blank" rel="noopener noreferrer">{p.title}<ExternalLink size={12} style={{ display: "inline", marginLeft: 6, opacity: 0.6 }} aria-hidden /></a>
                    ) : <span style={{ fontWeight: 500 }}>{p.title}</span>}
                    <small>{t.title}{p.link ? ` · ${sourceName(p.link)}` : ""}</small>
                  </span>
                  <span className="tp" role="cell">{t.title}</span>
                  <span className="so" role="cell">{sourceName(p.link)}</span>
                  <span className="df" role="cell"><span className={`ws-diff ${p.difficulty}`}>{p.difficulty}</span></span>
                </div>
              );
            })
          )}
          {lockedMatching > 0 && !premiumLoading && (
            <div className="ws-lock">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Lock size={16} aria-hidden /> {lockedMatching} {filtered ? "matching" : "more"} {lockedMatching === 1 ? "problem" : "problems"} in the full set
              </span>
              <button type="button" className="ws-btn primary" onClick={unlock}>
                {isSignedIn ? `Unlock all ${TOTAL_PROBLEMS} for ₹${price}` : "Sign up to unlock"}
              </button>
            </div>
          )}
        </div>
      </div>
      <PaymentPopup isOpen={showPayment} onClose={() => setShowPayment(false)} />
    </AppShell>
  );
}
