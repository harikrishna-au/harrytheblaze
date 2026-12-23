import { checkoutLoginPath } from "@/lib/checkout";
import { useEffect, useMemo, useState } from "react";
import { usePricing } from "@/lib/passes";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { Check, Lock, Shuffle } from "lucide-react";
import SEO from "@/components/SEO";
import PaymentPopup from "@/components/PaymentPopup";
import SampleNotice from "@/components/SampleNotice";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { useCodingProgress } from "@/hooks/useCodingProgress";
import { takeSeUnlock } from "@/lib/sePremium";
import {
  CODING_TOPICS,
  FREE_COUNT,
  FREE_IDS,
  TOTAL_PROBLEMS,
  type Difficulty,
} from "@/pages/coding-questions/data";
import { pickCompanySet, type SetItem } from "@/pages/coding-questions/companySets";
import { track } from "@/lib/analytics";
import { COMPANIES, getCompany } from "@/lib/companies";
import AppShell from "./AppShell";
import { ProblemFilters, ProblemTable, type CatalogRow } from "./ProblemCatalog";
import { sourceName, usePractice } from "./practice";

type Status = "all" | "todo" | "done";
const DIFFS: Array<"All" | Difficulty> = ["All", "Easy", "Medium", "Hard"];

export default function ProblemsPage() {
  const { isSignedIn, isLoaded: authLoaded } = useAuth();
  const { isPremium, loading: premiumLoading } = usePremiumStatus();
  const { done, toggle, reset, signedIn, loading: progressLoading } = useCodingProgress();
  const { record, undo } = usePractice();
  const [params, setParams] = useSearchParams();
  const [showPayment, setShowPayment] = useState(false);

  // Arrived from sign-up on the SP/DSE page: the "send me here" note has done its job.
  useEffect(() => {
    takeSeUnlock("/coding-questions");
  }, []);

  const q = params.get("q") ?? "";
  const rawTopic = params.get("topic") ?? "all";
  const topicId = CODING_TOPICS.some((t) => t.id === rawTopic) ? rawTopic : "all"; // an unknown topic in a link falls back to all
  const diff = (DIFFS.includes(params.get("d") as Difficulty) ? params.get("d") : "All") as
    "All" | Difficulty;
  const status = (
    ["todo", "done"].includes(params.get("s") ?? "") ? params.get("s") : "all"
  ) as Status;
  const set = (k: string, v: string, empty: string) => {
    const next = new URLSearchParams(params);
    if (!v || v === empty) next.delete(k);
    else next.set(k, v);
    setParams(next, { replace: true });
  };

  const unlocked = isPremium;
  const canSee = (id: string) => unlocked || FREE_IDS.has(id);
  const company = getCompany(params.get("company") ?? undefined);
  // Raised by the shuffle button. The set stays put while the student ticks problems off.
  const [draw, setDraw] = useState(0);
  const companySet = useMemo(
    () =>
      company && !premiumLoading
        ? pickCompanySet(company.id, (id) => unlocked || FREE_IDS.has(id))
        : [],
    [company, premiumLoading, unlocked, draw], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const companyLink = (id: string) => {
    const next = new URLSearchParams(params);
    if (id === company?.id) next.delete("company");
    else next.set("company", id);
    return `/coding-questions${next.size ? `?${next}` : ""}`;
  };
  const pricing = usePricing();
  const price = pricing.fromPrice;

  const all = useMemo(() => CODING_TOPICS.flatMap((t) => t.problems.map((p) => ({ p, t }))), []);
  const needle = q.trim().toLowerCase();
  const matches = (p: (typeof all)[number]["p"], t: (typeof all)[number]["t"]) =>
    (topicId === "all" || t.id === topicId) &&
    (diff === "All" || p.difficulty === diff) &&
    (!needle || p.title.toLowerCase().includes(needle) || t.title.toLowerCase().includes(needle));
  const rows = useMemo(
    () =>
      all.filter(
        ({ p, t }) =>
          canSee(p.id) &&
          matches(p, t) &&
          (status === "all" || (status === "done") === done.has(p.id)),
      ),
    [all, topicId, diff, status, needle, done, unlocked], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // Locked problems that fit the current filters, so the unlock row says what it would add.
  const lockedMatching =
    status === "done" ? 0 : all.filter(({ p, t }) => !canSee(p.id) && matches(p, t)).length;

  // The same locked problems by topic, so each topic can say what it still holds.
  const lockedByTopic = new Map<string, (typeof all)[number]["p"][]>();
  if (!premiumLoading && status !== "done")
    for (const { p, t } of all)
      if (!canSee(p.id) && matches(p, t))
        lockedByTopic.set(t.title, [...(lockedByTopic.get(t.title) ?? []), p]);

  const topicFooter = (topic: string) => {
    const locked = lockedByTopic.get(topic);
    if (!locked) return null;
    const hard = locked.filter((p) => p.difficulty === "Hard").length;
    return (
      <div className="ws-topic-more" role="row">
        <span role="cell">
          <b>
            <Lock size={14} aria-hidden /> {locked.length} more in {topic}
            {hard > 0 && diff === "All" ? `, ${hard} hard` : ""}
          </b>
          <small>
            Next:{" "}
            {locked
              .slice(0, 2)
              .map((p) => p.title)
              .join(", ")}
          </small>
        </span>
        <span role="cell">
          <button
            type="button"
            className="ws-link"
            onClick={unlock}
            aria-label={`See Premium for ${topic}`}
          >
            See Premium
          </button>
        </span>
      </div>
    );
  };

  const visibleTotal = unlocked ? TOTAL_PROBLEMS : FREE_COUNT;
  const totalDone = all.filter(({ p }) => canSee(p.id) && done.has(p.id)).length;
  const pct = Math.round((totalDone / visibleTotal) * 100);
  const filtered = Boolean(needle) || diff !== "All" || status !== "all";

  const unlock = () => {
    if (!isSignedIn) {
      // Sign in, then come back here with the payment popup open.
      window.location.href = checkoutLoginPath(
        window.location.pathname + window.location.search,
        "drive",
      );
      return;
    }
    setShowPayment(true);
  };

  const tick = (id: string) => {
    const was = done.has(id);
    toggle(id);
    if (was) undo();
    else record();
  };

  const handleReset = () => {
    const ids = [...done].filter(canSee);
    if (window.confirm(`Reset all ${ids.length} ticked problems?`)) reset(ids);
  };

  const toRow = ({ p, t }: SetItem): CatalogRow => {
    if (!canSee(p.id))
      return {
        id: p.id,
        title: p.title,
        topic: t.title,
        source: "Premium",
        difficulty: p.difficulty,
        status: (
          <button type="button" onClick={unlock} aria-label={`Unlock ${p.title} with Premium`}>
            <Lock size={16} aria-hidden />
          </button>
        ),
      };
    const on = done.has(p.id);
    return {
      id: p.id,
      title: p.title,
      topic: t.title,
      source: p.link ? sourceName(p.link) : "",
      difficulty: p.difficulty,
      href: p.link,
      external: Boolean(p.link),
      done: on,
      status: (
        <button
          type="button"
          onClick={() => tick(p.id)}
          aria-pressed={on}
          aria-label={`${on ? "Unmark" : "Mark"} ${p.title} as done`}
        >
          <span className="ws-tick" data-on={on}>
            {on && <Check strokeWidth={3} aria-hidden />}
          </span>
        </button>
      ),
    };
  };
  const catalogRows = rows.map(toRow);
  const lockedInSet = companySet.filter(({ p }) => !canSee(p.id)).length;

  return (
    <AppShell>
      <SEO
        title="Placement Coding Questions by Company and Topic | you’re selected"
        description="Coding practice problems for Infosys, TCS, Accenture, Capgemini and more, by company and topic, linked to public problem pages. 50 free, the full set for Premium."
      />
      <div className="ws-page">
        <h1 className="ws-h1">Problems</h1>
        <p className="ws-sub">
          {TOTAL_PROBLEMS} coding problems for placement rounds, grouped by topic. Each one links to
          a public problem page.
        </p>

        <section className="mt-4" aria-labelledby="company-set">
          <h2 id="company-set" className="ws-h2">
            {company
              ? `Practice picks for ${company.name}`
              : "Which company are you preparing for?"}
          </h2>
          <ul className="ws-chips mt-3" aria-label="Pick a company">
            {COMPANIES.map((c) => (
              <li key={c.id} style={{ padding: 0, border: 0 }}>
                <Link
                  to={companyLink(c.id)}
                  replace
                  aria-current={c.id === company?.id ? "true" : undefined}
                  style={
                    c.id === company?.id
                      ? { background: "var(--ink)", color: "var(--surface)" }
                      : undefined
                  }
                  onClick={() =>
                    track("target_company_selected", { company: c.id, from: "problems" })
                  }
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
          {company && (
            <>
              <div
                className="mt-3 mb-3"
                style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px" }}
              >
                <p className="ws-muted" style={{ flex: "1 1 260px" }}>
                  A random set from the topics candidates report for {company.name}. These are for
                  practice, not past papers.
                </p>
                <button type="button" className="ws-btn" onClick={() => setDraw((n) => n + 1)}>
                  <Shuffle size={16} aria-hidden /> New set
                </button>
              </div>
              <ProblemTable
                label={`Practice picks for ${company.name}`}
                rows={companySet.map(toRow)}
                emptyMessage="Loading your set…"
              >
                {lockedInSet > 0 && (
                  <div className="ws-lock">
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <Lock size={16} aria-hidden /> {lockedInSet} of these{" "}
                      {lockedInSet === 1 ? "is" : "are"} in Premium
                    </span>
                    <button type="button" className="ws-btn primary" onClick={unlock}>
                      Get Premium from ₹{price}
                    </button>
                  </div>
                )}
              </ProblemTable>
              <h2 className="ws-h2 mt-8">All problems</h2>
            </>
          )}
        </section>

        <div className="mt-4">
          <SampleNotice kind="coding" place="strip" />
        </div>

        <div className="ws-bar-top">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px" }}>
            {/* Wait for the plan and saved ticks before counting, so the number does not jump from 0/50 to the real one. */}
            {premiumLoading || progressLoading ? (
              <span className="ws-faint" aria-busy="true">
                Loading your progress…
              </span>
            ) : (
              <span>
                <b>{totalDone}</b> of {visibleTotal} done
              </span>
            )}
            <span
              className="ws-bar"
              style={{ flex: 1, minWidth: 120 }}
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progress"
            >
              <i style={{ width: `${premiumLoading || progressLoading ? 0 : pct}%` }} />
            </span>
            <span className="ws-faint">
              {!authLoaded || (signedIn && progressLoading) ? null : signedIn ? (
                "Saved to your account"
              ) : (
                <>
                  <Link to="/login" className="ws-link">
                    Sign in
                  </Link>{" "}
                  to keep progress
                </>
              )}
            </span>
            {totalDone > 0 && (
              <button type="button" className="ws-link ws-faint" onClick={handleReset}>
                Reset
              </button>
            )}
          </div>
        </div>

        <ProblemFilters
          query={q}
          onQueryChange={(value) => set("q", value, "")}
          topic={topicId}
          onTopicChange={(value) => set("topic", value, "all")}
          topics={CODING_TOPICS.map((topic) => ({ id: topic.id, title: topic.title }))}
          difficulty={diff}
          onDifficultyChange={(value) => set("d", value, "All")}
        >
          <div className="ws-seg" role="group" aria-label="Status">
            {(["all", "todo", "done"] as Status[]).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={status === s}
                onClick={() => set("s", s, "all")}
              >
                {s === "all" ? "All" : s === "todo" ? "To do" : "Done"}
              </button>
            ))}
          </div>
        </ProblemFilters>

        <ProblemTable
          label="Problems"
          rows={catalogRows}
          topicFooter={topicFooter}
          emptyMessage={
            lockedMatching > 0
              ? "No free problems match these filters."
              : filtered
                ? "No problems match these filters. Clear a filter or change the search."
                : "Nothing here yet."
          }
        >
          {lockedMatching > 0 && !premiumLoading && (
            <div className="ws-lock">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Lock size={16} aria-hidden /> {lockedMatching} {filtered ? "matching" : "more"}{" "}
                {lockedMatching === 1 ? "problem" : "problems"} in the full set
              </span>
              <button type="button" className="ws-btn primary" onClick={unlock}>
                {isSignedIn ? `Unlock all ${TOTAL_PROBLEMS} from ₹${price}` : "Sign up to unlock"}
              </button>
            </div>
          )}
        </ProblemTable>
      </div>
      <PaymentPopup isOpen={showPayment} onClose={() => setShowPayment(false)} />
    </AppShell>
  );
}
