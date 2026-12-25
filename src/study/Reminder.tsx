import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Lock, X } from "lucide-react";
import { useSeAccess } from "@/hooks/useSeAccess";
import { track } from "@/lib/analytics";
import { daysBetween, todayISO } from "@/lib/companies";
import { rest, resting } from "@/lib/feedback";
import { SE_PRICE } from "@/lib/sePremium";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { mainFullItem } from "./data";
import { usePasses } from "./pricing";
import { targetCompany, useStudy } from "./store";

const LOCKED = TOTAL_PROBLEMS - FREE_COUNT;

/** What a free student is missing, said once under the countdown. Always there, never in the way. */
export function FreePlan() {
  const { pass, company } = useStudy();
  const { drive } = usePasses();
  const playbook = useSeAccess();
  if (pass) return null;
  const infosys = company === "infosys";
  if (infosys && (playbook.loading || playbook.access)) return null;
  const first = infosys ? "Infosys SE mock" : mainFullItem(company).name;
  const missing = [
    first,
    ...(first === "AI mock interview" ? ["harder game levels"] : ["AI mock interview"]),
    `${LOCKED} coding questions`,
  ];
  return (
    <aside className="st-free" aria-label="Your plan">
      <Lock aria-hidden="true" />
      <p>
        <strong>You are on the free plan.</strong> Still locked: {missing.join(", ")}.
      </p>
      <Link
        to="/pass"
        className="st-btn"
        onClick={() => track("offer_click", { offer: "free_plan" })}
      >
        Unlock from ₹{infosys ? SE_PRICE : drive.price}
      </Link>
    </aside>
  );
}

/** Pages where a reminder may appear: browsing, never in the middle of a question, game or payment. */
const OK_HERE =
  /^\/(practice\/[a-z]+|plan|coding-questions|everyday-india-coding|games|companies|more|ai|coaches(\/[a-z]+)?)$/;
/** How many pages someone opens in a visit before we say anything. */
const AFTER_PAGES = 3;
const LATER = "st_later_count";
/** The menu page is not on screen during a game, so the finish is noted here for when they come back. */
const DONE = "st:round-done";
let done = false;
const doneThisVisit = () => done;
window.addEventListener("hb:activity-recorded", () => {
  done = true;
  window.dispatchEvent(new Event(DONE));
});

/**
 * A friendly reminder to get a pass, in the student's own terms. At most once a day, after they have
 * looked around, and it goes away by itself when they move on. "Later" three times in a row buys them
 * three quiet days.
 */
export function Reminder() {
  const s = useStudy();
  const { pathname } = useLocation();
  const { drive } = usePasses();
  const [pages, setPages] = useState(0);
  const [on, setOn] = useState<string | null>(null);
  // Finished a round this visit: they have just seen what the practice is like, so there is no need to wait.
  const [finished, setFinished] = useState(doneThisVisit);
  useEffect(() => {
    const done = () => setFinished(true);
    window.addEventListener(DONE, done);
    return () => window.removeEventListener(DONE, done);
  }, []);

  useEffect(() => setPages((n) => n + 1), [pathname]);

  const may = !!s.user && s.ready && s.setupDone && !s.pass && OK_HERE.test(pathname);
  useEffect(() => {
    if (on && on !== pathname) {
      setOn(null);
      return;
    }
    if (on || !may || (pages <= AFTER_PAGES && !finished) || resting("reminder")) return;
    // Let the page they opened settle first.
    const t = setTimeout(() => {
      setOn(pathname);
      rest("reminder", 1);
      track("offer_view", { place: "reminder" });
    }, 2500);
    return () => clearTimeout(t);
  }, [on, pathname, may, pages, finished]);

  if (!on || on !== pathname || !may) return null;

  const company = targetCompany(s);
  const name = s.user!.name.split(" ")[0];
  const left = s.drive ? daysBetween(todayISO(), s.drive) : null;
  const solved = s.solved.length;
  const line = finished
    ? `Nice work on that round. The full practice rounds${company ? ` for ${company.name}` : ""} are still locked for you.`
    : pathname === "/coding-questions" && solved > 0
      ? `You have solved ${solved} of the ${FREE_COUNT} free questions. ${LOCKED} more are waiting.`
      : pathname === "/ai" || pathname.startsWith("/coaches")
        ? "You have not sat a full AI mock interview yet. Better a bad one here than on drive day."
        : company && left !== null && left > 0
          ? `Your ${company.name} drive is in ${left} ${left === 1 ? "day" : "days"}, and the full practice rounds are still locked.`
          : `The full practice rounds${company ? ` for ${company.name}` : ""} are still locked for you.`;

  const later = () => {
    let n = 1;
    try {
      n = Number(localStorage.getItem(LATER) ?? 0) + 1;
      localStorage.setItem(LATER, String(n % 3));
    } catch {
      /* the one-day rest still holds */
    }
    if (n >= 3) rest("reminder", 3);
    track("offer_snooze", { place: "reminder" });
    setOn(null);
  };

  return (
    <aside className="st-remind" aria-label="Reminder">
      <button type="button" className="st-remind-x" aria-label="Close reminder" onClick={later}>
        <X aria-hidden="true" />
      </button>
      <p className="st-row-t">{name ? `Hey ${name}, a quick reminder` : "A quick reminder"}</p>
      <p className="st-small">{line}</p>
      <div className="st-actions">
        <Link
          to="/pass"
          className="st-btn"
          onClick={() => track("offer_click", { offer: "reminder" })}
        >
          Unlock for ₹{drive.price}
        </Link>
        <button type="button" className="st-link" onClick={later}>
          Later
        </button>
      </div>
      <p className="st-micro">
        {drive.days} days, about ₹{Math.max(1, Math.round(drive.price / drive.days))} a day. No
        auto-renewal.
      </p>
    </aside>
  );
}
