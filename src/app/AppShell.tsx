import {
  createContext,
  lazy,
  Suspense,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import {
  ChevronDown,
  Compass,
  Flame,
  HelpCircle,
  LayoutGrid,
  Maximize,
  Minimize,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  UserRound,
  X,
} from "lucide-react";
import LegalNote from "@/components/LegalNote";
import PageLoading from "@/components/PageLoading";
import PassBadge from "@/components/PassBadge";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { usePractice } from "./practice";
import { useCandidateSync } from "./candidateSync";
import { SECTIONS, currentDest, search as searchAll, type Hit } from "./nav";
import { START_TOUR_EVENT, TOUR_CLOSED_EVENT, TOUR_NAV_EVENT } from "./GuidedTour";
import { onboardingSkipped, useOnboarding } from "./onboarding";
import { noteLastPractice } from "./lastPractice";
import NextStep from "./NextStep";
import { useNextActions } from "./useNextActions";
import { track } from "@/lib/analytics";
import { entryGoal } from "@/lib/intent";
import { readTarget } from "@/lib/targetCompany";
import "./app.css";

const SIDE_KEY = "htb_side";

/** Lets a page or the old Header/Footer know it is already inside the shell. */
const ShellContext = createContext<{ setNative: (v: boolean) => void } | null>(null);
export const useInShell = () => useContext(ShellContext) !== null;

/**
 * The frame for every screen after the landing page: top bar, sidebar on desktop, tab bar on mobile.
 * Pages built for the shell render <AppShell> themselves; when they are already inside one (the router
 * wraps every app route in ShellLayout), the inner call only marks the page as native and renders its children.
 */
const PaymentPopup = lazy(() => import("@/components/PaymentPopup"));

/** Top-bar badge: what plan this member is on, so each kind of member sees something different. */
function ShellPass() {
  const { tier, daysLeft, loading } = usePremiumStatus();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  if (loading) return null;
  return (
    <span
      className={tier === "free" ? undefined : "ws-wide"}
      style={{ display: "inline-flex", padding: "0 4px" }}
    >
      <PassBadge
        tier={tier}
        daysLeft={daysLeft}
        compact
        onClick={() => (tier === "free" ? setOpen(true) : nav("/profile"))}
      />
      {open && (
        <Suspense fallback={null}>
          <PaymentPopup isOpen onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </span>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const outer = useContext(ShellContext);
  useLayoutEffect(() => {
    if (!outer) return;
    outer.setNative(true);
    return () => outer.setNative(false);
  }, [outer]);
  if (outer) return <>{children}</>;
  return <ShellFrame>{children}</ShellFrame>;
}

/** Route element: every app route renders inside one shared shell. */
/** Game screens: on a phone the tab bar steps away so the board and its start button get the whole screen. */
const focusScreen = (path: string) =>
  path.startsWith("/placement/") ||
  (path.startsWith("/game/") && !path.startsWith("/game/communication-patterns"));

/** After a finished practice: what to do next, in the page itself so nothing covers the result. */
function AfterPractice({ pathname }: { pathname: string }) {
  const { actions } = useNextActions();
  const [finishedOn, setFinishedOn] = useState<string | null>(null);
  useEffect(() => {
    const onRecorded = () => setFinishedOn(window.location.pathname);
    window.addEventListener("hb:activity-recorded", onRecorded);
    return () => window.removeEventListener("hb:activity-recorded", onRecorded);
  }, []);
  if (finishedOn !== pathname) return null;
  return (
    <div className="ws-after">
      <NextStep
        actions={actions.filter((a) => a.to !== pathname)}
        from="after_practice"
        heading="Finished? Do this next"
        then={1}
      />
    </div>
  );
}

export function ShellLayout() {
  return (
    <ShellFrame>
      <Suspense fallback={<PageLoading />}>
        <Outlet />
      </Suspense>
    </ShellFrame>
  );
}

function ShellFrame({ children }: { children: ReactNode }) {
  useCandidateSync();
  const [native, setNative] = useState(false);
  // Phones: which section's list is open above the tab bar. The tour opens every section at once.
  const [sheet, setSheet] = useState<string | null>(null);
  const [sheetAll, setSheetAll] = useState(false);
  useEffect(() => setSheetAll(false), [sheet]);
  const [full, setFull] = useState(false);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  // Phones: search is an icon that opens a full-width search bar over the header.
  const [searchOpen, setSearchOpen] = useState(false);
  const [min, setMin] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SIDE_KEY);
      if (saved) return saved === "min";
      // Compact laptops (1024–1279px) start on the icon rail so content gets the width.
      return window.matchMedia("(min-width: 1024px) and (max-width: 1279px)").matches;
    } catch {
      return false;
    }
  });
  const beforeTourMin = useRef<boolean | null>(null);
  const [expandedSection, setExpandedSection] = useState<string | null>(() => {
    const destination = currentDest(window.location.pathname);
    return SECTIONS.find((sec) => destination && sec.items.includes(destination))?.id ?? "home";
  });
  const [active, setActive] = useState(0);
  const { streak, dates, today } = usePractice();
  const lit = dates.includes(today);
  const nav = useNavigate();
  const { pathname } = useLocation();
  const search = useRef<HTMLInputElement>(null);
  const ob = useOnboarding();
  const { isPremium } = usePremiumStatus();
  // The first-run questions only come up on the two home screens. A link to anything else opens that thing,
  // with a bar offering the questions.
  const needsSetup = ob.loaded && ob.signedIn && !ob.done;
  // Job, company and plan pages are exempt too: someone who signed up from one must land back on it.
  const exempt = [
    "/welcome",
    "/terms",
    "/privacy",
    "/refund",
    "/about",
    "/share",
    "/placement",
    "/companies",
    "/plan",
    "/try",
  ].some((x) => pathname.startsWith(x));
  const { save } = ob;
  useEffect(() => {
    if (!needsSetup) return;
    const goal = entryGoal();
    const company = readTarget();
    if (goal && company) {
      // Their link already answered both questions.
      void save({ goal, companies: [company.id] });
      track("onboarding_completed", { questions: 0 });
      return;
    }
    const home = pathname === "/today" || pathname === "/dashboard";
    let paying = false;
    try {
      paying = !!localStorage.getItem("auto_open_payment");
    } catch {
      /* not paying */
    }
    if (home && !paying && !onboardingSkipped()) nav("/welcome", { replace: true });
  }, [needsSetup, save, nav, pathname]);
  useEffect(() => noteLastPractice(pathname, isPremium), [pathname, isPremium]);
  const [ctx] = useState(() => ({ setNative }));

  useEffect(() => {
    setSheet(null);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheet]);

  useEffect(() => {
    const destination = currentDest(pathname);
    const section = SECTIONS.find((sec) => destination && sec.items.includes(destination));
    if (section) setExpandedSection(section.id);
  }, [pathname]);

  useEffect(() => {
    const showStep = (event: Event) => {
      if (beforeTourMin.current === null) beforeTourMin.current = min;
      setMin(false);
      const detail = (event as CustomEvent<{ open: boolean; target?: string }>).detail;
      const targetPath = detail?.target?.match(/^\.ws-nav a\[href="([^"]+)"\]$/)?.[1];
      const section = SECTIONS.find((sec) => sec.items.some((item) => item.to === targetPath));
      if (section) setExpandedSection(section.id);
      if (window.innerWidth < 1024) setSheet(detail?.open ? "all" : null);
    };
    const endTour = () => {
      if (beforeTourMin.current !== null) setMin(beforeTourMin.current);
      beforeTourMin.current = null;
      setSheet(null);
    };
    window.addEventListener(TOUR_NAV_EVENT, showStep);
    window.addEventListener(TOUR_CLOSED_EVENT, endTour);
    return () => {
      window.removeEventListener(TOUR_NAV_EVENT, showStep);
      window.removeEventListener(TOUR_CLOSED_EVENT, endTour);
    };
  }, [min]);

  // Lets the support bubble (outside the shell) sit above the mobile tab bar.
  useEffect(() => {
    document.body.classList.add("ws-active");
    return () => document.body.classList.remove("ws-active");
  }, []);

  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // "/" jumps to search, like on the sites students already use.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "[" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const t = e.target as HTMLElement | null;
        if (
          !t ||
          !(
            t.tagName === "INPUT" ||
            t.tagName === "TEXTAREA" ||
            t.tagName === "SELECT" ||
            t.isContentEditable
          )
        ) {
          toggleSide();
          return;
        }
      }
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.tagName === "SELECT" ||
          t.isContentEditable)
      )
        return;
      const el = document.querySelector<HTMLInputElement>("[data-page-search]") ?? search.current;
      if (el) {
        e.preventDefault();
        el.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleFull = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };

  const hits: Hit[] = searchAll(q);
  const trimmed = q.trim();
  // Last row always searches the problem list, so typing a problem name still works.
  const rows = trimmed
    ? [
        ...hits,
        {
          key: "problems",
          to: `/coding-questions?q=${encodeURIComponent(trimmed)}`,
          label: `Search problems for "${trimmed}"`,
          hint: "Coding problem list",
          group: "Problems",
          icon: Search,
        },
      ]
    : [];
  const choose = (to: string) => {
    if (trimmed) {
      track("search_performed", { results: hits.length, opened: to.split("?")[0] });
      if (!hits.length) track("search_no_results");
    }
    setOpen(false);
    setSearchOpen(false);
    setQ("");
    search.current?.blur();
    nav(to);
  };
  const go = (e: FormEvent) => {
    e.preventDefault();
    if (rows.length) choose(rows[Math.min(active, rows.length - 1)].to);
  };
  const onKeys = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      setSearchOpen(false);
      search.current?.blur();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(rows.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    }
  };
  const here = currentDest(pathname);
  const hereSection = SECTIONS.find((sec) => here && sec.items.includes(here))?.id;

  const toggleSide = () =>
    setMin((v) => {
      try {
        localStorage.setItem(SIDE_KEY, v ? "full" : "min");
      } catch {
        /* this visit only */
      }
      return !v;
    });

  return (
    <ShellContext.Provider value={ctx}>
      <div
        className="ws"
        data-theme="light"
        data-side={min ? "min" : "full"}
        data-focus={focusScreen(pathname) ? "" : undefined}
      >
        <a href="#main" className="skip">
          Skip to content
        </a>

        <header className="ws-top">
          <Link to="/today" className="ws-brand" aria-label="you’re selected home">
            <img src="/logo.svg" alt="" className="ws-brand-wordmark" />
            <img src="/favicon.svg" alt="" className="ws-brand-icon" />
          </Link>
          <form
            className="ws-search"
            data-open={searchOpen}
            role="search"
            onSubmit={go}
            onKeyDown={onKeys}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
            }}
          >
            <Search aria-hidden />
            <input
              ref={search}
              data-search
              type="search"
              value={q}
              autoComplete="off"
              onChange={(e) => {
                setQ(e.target.value);
                setActive(0);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              placeholder="Search problems, games, companies, tools"
              aria-label="Search the whole site"
              role="combobox"
              aria-expanded={open && !!rows.length}
              aria-controls="ws-results"
            />
            <kbd aria-hidden>/</kbd>
            <button
              type="button"
              className="ws-search-close"
              aria-label="Close search"
              onClick={() => {
                setSearchOpen(false);
                setOpen(false);
                setQ("");
              }}
            >
              <X aria-hidden />
            </button>
            {open && (
              <div className="ws-results" id="ws-results" role="listbox">
                {rows.length ? (
                  rows.map((r, i) => (
                    <Link
                      key={r.key}
                      to={r.to}
                      role="option"
                      aria-selected={i === active}
                      data-active={i === active}
                      onMouseEnter={() => setActive(i)}
                      onClick={(e) => {
                        e.preventDefault();
                        choose(r.to);
                      }}
                    >
                      <r.icon aria-hidden />
                      <span>
                        <b>{r.label}</b>
                        <small>
                          {r.group} · {r.hint}
                        </small>
                      </span>
                    </Link>
                  ))
                ) : (
                  <div className="ws-results-empty">
                    <p>{trimmed ? "Nothing found." : "Where do you want to go?"}</p>
                    {SECTIONS.map((sec) => (
                      <div key={sec.id}>
                        <h3>{sec.label}</h3>
                        {sec.items.map((d) => (
                          <Link
                            key={d.to}
                            to={d.to}
                            onClick={(e) => {
                              e.preventDefault();
                              choose(d.to);
                            }}
                          >
                            <d.icon aria-hidden />
                            {d.label}
                          </Link>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </form>
          <div className="ws-end">
            <button
              type="button"
              className="ws-ibtn ws-search-btn"
              aria-label="Search"
              onClick={() => {
                setSearchOpen(true);
                setOpen(true);
                requestAnimationFrame(() => search.current?.focus());
              }}
            >
              <Search size={20} aria-hidden />
            </button>
            <Link
              to="/today"
              className="ws-streak"
              data-lit={lit}
              aria-label={`${streak} day streak${lit ? "" : ", not practised today"}`}
            >
              <Flame aria-hidden />
              {streak}
            </Link>
            <button
              type="button"
              className="ws-ibtn ws-tourbtn"
              onClick={() => window.dispatchEvent(new CustomEvent(START_TOUR_EVENT))}
              aria-label="Take the tour"
              title="Take the tour"
            >
              <HelpCircle size={18} aria-hidden />
            </button>
            <button
              type="button"
              className="ws-ibtn ws-wide"
              onClick={toggleFull}
              aria-label={full ? "Exit full screen" : "Full screen"}
            >
              {full ? <Minimize size={18} aria-hidden /> : <Maximize size={18} aria-hidden />}
            </button>
            <SignedIn>
              <ShellPass />
              <span style={{ padding: "0 6px", display: "inline-flex" }}>
                <UserButton afterSignOutUrl="/">
                  <UserButton.MenuItems>
                    <UserButton.Link
                      label="My profile"
                      labelIcon={<UserRound size={16} />}
                      href="/profile"
                    />
                    <UserButton.Link
                      label="Change my goal or company"
                      labelIcon={<Compass size={16} />}
                      href="/welcome"
                    />
                    <UserButton.Action
                      label="Take the tour"
                      labelIcon={<HelpCircle size={16} />}
                      onClick={() => window.dispatchEvent(new CustomEvent(START_TOUR_EVENT))}
                    />
                  </UserButton.MenuItems>
                </UserButton>
              </span>
            </SignedIn>
            <SignedOut>
              <Link to="/login" className="ws-signin">
                Sign in
              </Link>
            </SignedOut>
          </div>
        </header>

        <aside className="ws-side" aria-label="Sections">
          <nav className="ws-nav" aria-label="Main">
            {SECTIONS.map((sec) => {
              const GroupIcon = sec.icon;
              return (
                <div key={sec.id} className="ws-group" data-expanded={expandedSection === sec.id}>
                  <button
                    type="button"
                    className="ws-group-toggle"
                    aria-label={sec.label}
                    aria-expanded={expandedSection === sec.id}
                    aria-controls={`ws-group-${sec.id}`}
                    title={min ? sec.label : undefined}
                    onClick={() =>
                      setExpandedSection((current) => (current === sec.id ? null : sec.id))
                    }
                  >
                    <GroupIcon aria-hidden className="ws-group-icon" />
                    <span className="ws-group-label">{sec.label}</span>
                    <ChevronDown aria-hidden className="ws-group-chevron" />
                  </button>
                  <div id={`ws-group-${sec.id}`} hidden={expandedSection !== sec.id}>
                    {sec.items.map((d) => (
                      <Link
                        key={d.to}
                        to={d.to}
                        aria-current={here === d ? "page" : undefined}
                        title={min ? d.label : d.hint}
                      >
                        <d.icon aria-hidden />
                        <span className="lbl">{d.label}</span>
                        {d.badge && <span className="ws-nav-badge">{d.badge}</span>}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </nav>
          <button
            type="button"
            className="ws-collapse"
            onClick={toggleSide}
            aria-pressed={min}
            aria-label={min ? "Expand sidebar" : "Collapse sidebar"}
            title={`${min ? "Expand" : "Collapse"} sidebar ( [ )`}
          >
            {min ? <PanelLeftOpen aria-hidden /> : <PanelLeftClose aria-hidden />}
            <span className="lbl">Collapse</span>
          </button>
        </aside>

        <main id="main" className={`ws-main${native ? "" : " ws-legacy"}`}>
          {needsSetup && !exempt && (
            <div className="ws-ob" role="note">
              <p>
                <b>Get a plan made for you.</b> Two quick questions.
              </p>
              <Link to="/welcome" className="ws-btn primary">
                Start
              </Link>
            </div>
          )}
          {children}
          <AfterPractice pathname={pathname} />
          <LegalNote className="ws-legal" />
        </main>

        {sheet && (
          <div className="ws-sheet" id="ws-sheet" role="menu" aria-label="Section">
            {SECTIONS.filter((sec) => sheet === "all" || sec.id === sheet).map((sec) => (
              <div key={sec.id}>
                <p>{sec.label}</p>
                {(sheet === "all" || sheetAll || sec.items.length <= 4
                  ? sec.items
                  : sec.items.slice(0, 3)
                ).map((d) => (
                  <Link
                    key={d.to}
                    to={d.to}
                    role="menuitem"
                    aria-current={here === d ? "page" : undefined}
                  >
                    <d.icon aria-hidden />
                    <span>
                      <b className="inline-flex items-center gap-2">
                        {d.label}
                        {d.badge && <span className="ws-nav-badge">{d.badge}</span>}
                      </b>
                      <small>{d.hint}</small>
                    </span>
                  </Link>
                ))}
                {sheet !== "all" && !sheetAll && sec.items.length > 4 && (
                  <button
                    type="button"
                    role="menuitem"
                    className="ws-sheet-more"
                    onClick={() => setSheetAll(true)}
                  >
                    Show {sec.items.length - 3} more
                  </button>
                )}
                {sheet !== "all" && (
                  <Link to="/dashboard" role="menuitem">
                    <LayoutGrid aria-hidden />
                    <span>
                      <b>All tools</b>
                      <small>Everything on the site, in one list</small>
                    </span>
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
        <nav className="ws-tabs" aria-label="Main">
          {SECTIONS.map((sec) =>
            sec.id === "home" ? (
              <Link
                key={sec.id}
                to="/today"
                aria-current={!sheet && hereSection === "home" ? "page" : undefined}
              >
                <sec.icon aria-hidden />
                {sec.label}
              </Link>
            ) : (
              <button
                key={sec.id}
                type="button"
                data-current={sheet ? sheet === sec.id : hereSection === sec.id}
                aria-expanded={sheet === sec.id}
                aria-controls="ws-sheet"
                onClick={() => setSheet((open) => (open === sec.id ? null : sec.id))}
              >
                {sheet === sec.id ? <X aria-hidden /> : <sec.icon aria-hidden />}
                {sec.label}
              </button>
            ),
          )}
        </nav>
      </div>
    </ShellContext.Provider>
  );
}
