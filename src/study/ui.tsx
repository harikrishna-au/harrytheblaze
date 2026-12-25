import { useEffect, useRef, useState, type CSSProperties, type ReactNode, Suspense } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Brain,
  BriefcaseBusiness,
  Building2,
  Calculator,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Code2,
  Home,
  ListChecks,
  LayoutGrid,
  LogIn,
  MessageSquare,
  Mic,
  Puzzle,
  RefreshCw,
  Newspaper,
  Search as SearchIcon,
  Sparkles,
  Ticket,
  TrendingUp,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { ClassicStage } from "@/app/AppShell";
import BuntyClip from "@/components/BuntyClip";
import SEO from "@/components/SEO";
import type { SkillId } from "@/lib/companies";
import { hasAccountHere } from "./live";
import { useStudy } from "./store";
import { Guru, GuruTop } from "./guru/Guru";
import { noteOpened } from "./opened";
import { noteLastPractice } from "@/app/lastPractice";
import { COMPANY_ICON } from "./companyIcons";
import { InstallCard } from "./Install";
import { Reminder } from "./Reminder";
import { SearchDialog, type SearchDialogHandle } from "./Search";
import "./study.css";
import "./lists.css";
import "./shell.css";
import "./motion.css";
import "./sections.css";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Address prefixes that belong to this item. */
  owns: string[];
}
const HOME: NavItem = { to: "/today", label: "Home", icon: Home, owns: ["/today"] };
const PLAN: NavItem = { to: "/plan", label: "Plan", icon: CalendarDays, owns: ["/plan"] };
const PRACTICE_PATHS = [
  "/practice",
  "/mistakes",
  "/full",
  "/games",
  "/game",
  "/accenture-cognitive-games",
  "/try",
];
const COMPANIES_ITEM: NavItem = {
  to: "/companies",
  label: "Companies",
  icon: Building2,
  owns: ["/companies", "/infosys-se", "/infosys-sp-dse", "/hackwithinfy"],
};
const MORE: NavItem = { to: "/more", label: "More", icon: LayoutGrid, owns: [] };

/** Phones and tablets: five places. Anything not owned by the others lives under More. */
const TABS: NavItem[] = [
  HOME,
  {
    to: "/practice",
    label: "Practice",
    icon: ListChecks,
    owns: [
      ...PRACTICE_PATHS,
      "/coding-questions",
      "/everyday-india-coding",
      "/ai",
      "/ai-interview",
    ],
  },
  PLAN,
  COMPANIES_ITEM,
  MORE,
];
const SIDE_LINKS: NavItem[] = [
  HOME,
  { to: "/practice", label: "Practice", icon: ListChecks, owns: PRACTICE_PATHS },
  PLAN,
  { to: "/progress", label: "Progress", icon: TrendingUp, owns: ["/progress"] },
  COMPANIES_ITEM,
  {
    to: "/coding-questions",
    label: "Coding",
    icon: Code2,
    owns: ["/coding-questions", "/everyday-india-coding"],
  },
  {
    to: "/ai",
    label: "AI practice",
    icon: Sparkles,
    owns: ["/ai", "/ai-interview", "/coaches", "/forge", "/radar"],
  },
  { to: "/hiring", label: "Jobs", icon: BriefcaseBusiness, owns: ["/hiring", "/placement"] },
  MORE,
];
/** Signed out: only pages that open without an account. The student menu is for students. */
const GUEST_LINKS: NavItem[] = [
  COMPANIES_ITEM,
  {
    to: "/coding-questions",
    label: "Coding",
    icon: Code2,
    owns: ["/coding-questions", "/full"],
  },
  { to: "/hiring", label: "Jobs", icon: BriefcaseBusiness, owns: ["/hiring", "/placement"] },
  { to: "/pass", label: "Passes", icon: Ticket, owns: ["/pass"] },
  { to: "/blog", label: "Blog", icon: Newspaper, owns: ["/blog"] },
];
/** Shown at the foot of the menu, so they belong to no item above. */
const FOOT_PATHS = ["/profile", "/pass", "/login"];

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);
function currentIndex(items: NavItem[], path: string) {
  const i = items.findIndex((t) => t.owns.some((p) => under(path, p)));
  if (i >= 0) return i;
  // Only a list that ends in More has a home for everything else.
  return items.at(-1) !== MORE || FOOT_PATHS.some((p) => under(path, p)) ? -1 : items.length - 1;
}

/** A menu whose highlight slides to the current item. */
function NavList({
  items,
  className,
  icons,
}: {
  items: NavItem[];
  className: string;
  icons?: boolean;
}) {
  const { pathname } = useLocation();
  const at = currentIndex(items, pathname);
  return (
    <nav
      className={className}
      aria-label="Main"
      style={
        { "--n": items.length, "--i": Math.max(at, 0), "--shown": at < 0 ? 0 : 1 } as CSSProperties
      }
    >
      {items.map((t, i) => (
        <Link
          key={t.to}
          to={t.to}
          className={className === "st-side-nav" ? "st-side-link" : undefined}
          aria-current={i === at ? "page" : undefined}
        >
          {icons && <t.icon aria-hidden="true" />}
          <span>{t.label}</span>
        </Link>
      ))}
      {/* Last on purpose: the sliding highlight counts the links before it. */}
      {className === "st-side-nav" && <span className="st-side-ghost" aria-hidden="true" />}
    </nav>
  );
}

const SHORTCUT_HINT =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent)
    ? "⌘K"
    : "Ctrl K";

export const SKILL_ICON: Record<SkillId, LucideIcon> = {
  aptitude: Calculator,
  reasoning: Puzzle,
  english: MessageSquare,
  coding: Code2,
  cognitive: Brain,
  interview: Mic,
};

export function BrandLogo() {
  return <img src="/logo.svg" alt="you’re selected" width={102} height={32} className="st-logo" />;
}

/** Tinted icon tile for one of the six placement skills. */
export function SkillTile({ skill, size = "md" }: { skill: SkillId; size?: "sm" | "md" | "lg" }) {
  const Icon = SKILL_ICON[skill];
  return (
    <span className={`st-tile st-tile-${skill} st-tile-${size}`} aria-hidden="true">
      <Icon />
    </span>
  );
}

export function companyMonogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.trim().slice(0, 2).toUpperCase() || "CO";
}

/** A company we have a drawing for shows it (never a logo). Anyone else, students included, shows initials. */
export function CompanyTile({
  name,
  id,
  size = "md",
  active = false,
}: {
  name: string;
  id?: string;
  size?: "sm" | "md" | "lg" | "xl";
  active?: boolean;
}) {
  const icon = id ? COMPANY_ICON[id] : undefined;
  const cls = ["st-mono-tile", size, icon ? "art" : active && "active"].filter(Boolean).join(" ");
  if (icon)
    return (
      <span className={cls} style={{ background: icon.bg }} aria-hidden="true">
        <svg viewBox="0 0 64 64" focusable="false">
          {icon.art}
        </svg>
      </span>
    );
  return (
    <span className={cls} aria-hidden="true">
      {companyMonogram(name)}
    </span>
  );
}

/** Circular progress ring built on native <progress> with a readable center value. */
export function Ring({
  value,
  max = 100,
  label,
  valueText,
  display,
  sub,
  tone = "main",
  onPanel = false,
  size = "md",
}: {
  value: number | null;
  max?: number;
  label: string;
  valueText?: string;
  display: string;
  sub?: string;
  tone?: "main" | "good" | "pine";
  onPanel?: boolean;
  size?: "md" | "lg";
}) {
  const safeMax = max > 0 ? max : 100;
  const clamped = value === null ? null : Math.max(0, Math.min(safeMax, value));
  const pct = clamped === null ? 0 : Math.round((clamped / safeMax) * 100);
  const cls = ["st-ring", size === "lg" && "lg", onPanel && "on-panel", tone !== "main" && tone]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cls}>
      {clamped !== null ? (
        <progress
          className="st-ring-bar"
          value={clamped}
          max={safeMax}
          aria-label={label}
          aria-valuetext={valueText ?? `${pct}%`}
          style={{ "--ring-target": pct } as CSSProperties}
        />
      ) : (
        <div className="st-ring-empty" role="img" aria-label={label} />
      )}
      <div className="st-ring-center" aria-hidden="true">
        <span className="st-ring-num">{display}</span>
        {sub && <span className="st-ring-sub">{sub}</span>}
      </div>
    </div>
  );
}

/** Thin native <progress> score bar for skills. */
export function ScoreBar({
  value,
  max,
  label,
}: {
  value: number | null;
  max: number;
  label: string;
}) {
  const isFull = value !== null && max > 0 && value >= max;
  return (
    <span className={`st-scorebar${isFull ? " good" : ""}`}>
      {value !== null && max > 0 && (
        <progress
          className="st-scorebar-prog"
          value={Math.max(0, Math.min(max, value))}
          max={max}
          aria-label={label}
        />
      )}
    </span>
  );
}

/** Shared page header: optional Back link, picture band or icon tile, Anton h1, and trailing slot. */
export function PageHeader({
  back,
  eyebrow,
  lead,
  art,
  tone,
  title,
  sub,
  meta,
  end,
}: {
  back?: { to: string; label: string };
  eyebrow?: ReactNode;
  lead?: ReactNode;
  /** A drawn scene from Art.tsx. The header becomes a tinted band with the scene on the right. */
  art?: ReactNode;
  /** The colour of that band: a skill, "company", or one of the scenes. */
  tone?: string;
  title: string;
  sub?: ReactNode;
  meta?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <header className="st-head">
      {back && <Back to={back.to}>{back.label}</Back>}
      <div className={art ? `st-head-row st-band st-art-${tone}` : "st-head-row"}>
        <div className="st-head-lead">
          {lead}
          <div className="st-head-text">
            {eyebrow && <p className="st-eyebrow">{eyebrow}</p>}
            <h1>{title}</h1>
            {sub && <p className="st-sub">{sub}</p>}
            {meta && <p className="st-small">{meta}</p>}
          </div>
        </div>
        {end && <div className="st-head-end">{end}</div>}
        {art && <div className="st-band-art">{art}</div>}
      </div>
    </header>
  );
}

/**
 * nav: the normal frame. Signed out it is a plain top bar with the public pages, never the student menu.
 * Without it (sign-in, questions, payment) nothing competes with the task.
 * classic: the page was built before the study flow and needs its older styles.
 */
export function Frame({ nav = false, classic = false }: { nav?: boolean; classic?: boolean }) {
  const { user, pass, ready } = useStudy();
  // Until the account has loaded, go by whether someone has signed in on this device before.
  const guest = !user && (ready || !hasAccountHere());
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const searchRef = useRef<SearchDialogHandle>(null);
  const first = useRef(true);
  // A new screen starts at the top, and screen readers and the keyboard start there too.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);
  useEffect(() => noteOpened(pathname), [pathname]);
  const hasPass = !!pass;
  useEffect(() => noteLastPractice(pathname, hasPass), [pathname, hasPass]);
  // Lets the support and consent cards, outside this tree, sit above the phone tabs.
  useEffect(() => {
    if (!nav) return;
    document.body.classList.add("ws-active");
    return () => document.body.classList.remove("ws-active");
  }, [nav]);

  const openSearch = () => searchRef.current?.open();
  // While a game or an interview is on, a phone gives it the whole screen.
  const playing = /^\/(game\/(?!communication-patterns)|ai-interview\/)/.test(pathname);

  const exitTo = pathname.startsWith("/ai-interview")
    ? "/ai-interview"
    : pathname.startsWith("/game/communication")
      ? "/game/communication-patterns"
      : "/games";

  return (
    <div className={nav && !guest ? "st st-shell" : "st"} data-playing={playing || undefined}>
      <a href="#main" className="st-skip">
        Skip to content
      </a>
      {nav && !guest && (
        <aside className="st-side" aria-label="Sidebar">
          <Link to={user ? "/today" : "/"} className="st-brand st-side-brand">
            <BrandLogo />
          </Link>
          <button
            type="button"
            className="st-side-search"
            aria-keyshortcuts="Control+K Meta+K"
            onClick={openSearch}
          >
            <SearchIcon aria-hidden="true" />
            <span className="st-side-search-label">Search</span>
            <kbd className="st-kbd" aria-hidden="true">
              {SHORTCUT_HINT}
            </kbd>
          </button>
          <NavList items={SIDE_LINKS} className="st-side-nav" icons />
          <div className="st-side-foot">
            {user ? (
              <>
                {!pass && (
                  <div className="st-side-free">
                    <p className="st-row-t">Free plan</p>
                    <p className="st-micro">Full rounds and AI interviews are locked.</p>
                    <Link to="/pass" className="st-btn">
                      <Ticket aria-hidden="true" /> Get a pass
                    </Link>
                  </div>
                )}
                <NavLink to="/profile" className="st-side-link">
                  <User aria-hidden="true" />
                  <span>Profile</span>
                </NavLink>
              </>
            ) : (
              <Link to="/login" className="st-side-link">
                <LogIn aria-hidden="true" />
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </aside>
      )}
      <header className="st-top">
        <div className="st-top-in">
          <Link to={user ? "/today" : "/"} className="st-brand">
            <BrandLogo />
          </Link>
          {nav && <NavList items={guest ? GUEST_LINKS : TABS} className="st-nav" />}
          {nav && (
            <div className="st-top-end">
              <button
                type="button"
                className="st-top-search"
                aria-label="Search"
                onClick={openSearch}
              >
                <SearchIcon aria-hidden="true" />
              </button>
              {!playing && <GuruTop />}
              {playing && (
                <Link to={exitTo} className="st-top-exit">
                  <X aria-hidden="true" /> Exit
                </Link>
              )}
              {user ? (
                <>
                  {!pass && (
                    <NavLink to="/pass" className="st-top-pass">
                      Get a pass
                    </NavLink>
                  )}
                  <NavLink to="/profile" className="st-top-me">
                    <User aria-hidden="true" />
                    <span>Profile</span>
                  </NavLink>
                </>
              ) : (
                <>
                  <Link to="/login">Sign in</Link>
                  <Link to="/signup" className="st-top-join">
                    Create free account
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="st-main">
        {classic ? (
          <ClassicStage>
            <Suspense fallback={<Loading>Opening the page</Loading>}>
              <Outlet />
            </Suspense>
          </ClassicStage>
        ) : (
          <Suspense fallback={<Loading>Opening the page</Loading>}>
            <Outlet />
          </Suspense>
        )}
      </main>
      <footer className="st-foot">
        <nav aria-label="Legal and feedback">
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/refund">Refunds</Link>
          <Link to="/feedback">Feedback</Link>
        </nav>
      </footer>
      {nav && !playing && <Reminder />}
      {nav && <InstallCard />}
      {nav && <Guru quiet={playing} />}
      {nav && <NavList items={guest ? GUEST_LINKS : TABS} className="st-tabs" icons />}
      {nav && <SearchDialog ref={searchRef} />}
    </div>
  );
}

export function Page({
  title,
  description,
  narrow,
  wide,
  children,
}: {
  title: string;
  /** For public pages: `title` becomes the full search-result title and this its description. */
  description?: string;
  narrow?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!description) document.title = `${title} | you’re selected`;
  }, [title, description]);
  const cls = ["st-page", narrow && "narrow", wide && "wide"].filter(Boolean).join(" ");
  return (
    <div className={cls}>
      {description && <SEO title={`${title} | you’re selected`} description={description} />}
      {children}
    </div>
  );
}

/** Shown while the account loads. After a few seconds it says why it is slow. */
export function Loading({ children = "Getting your plan" }: { children?: ReactNode }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="st-page st-loading" role="status">
      <BuntyClip mood="think" loop label="" className="st-loading-clip" />
      <p className="st-row-t">{children}</p>
      <p className="st-small">{slow ? "The server is waking up. This can take a minute." : " "}</p>
    </div>
  );
}

/** The saved plan did not load. Never send a student with a plan to set it up again. */
function SyncFailed() {
  const { pathname, search } = useLocation();
  return (
    <Page title="Could not load your plan" narrow>
      <div className="st-card st-stack">
        <h1>We could not load your plan</h1>
        <p className="st-sub">
          Your progress is safe on your account. Check your connection and try again.
        </p>
        <div className="st-actions">
          <button type="button" className="st-btn main" onClick={() => window.location.reload()}>
            <RefreshCw aria-hidden="true" /> Try again
          </button>
          <Link
            to={`/setup?return_to=${encodeURIComponent(pathname + search)}`}
            className="st-action-link"
          >
            I am new, set up my plan
          </Link>
        </div>
      </div>
    </Page>
  );
}

export const Back = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="st-back">
    <ChevronLeft aria-hidden="true" /> {children}
  </Link>
);

/** Labels at the end of a row that mean something get a tag in their own colour. Scores and dates stay plain. */
function rowTag(end: ReactNode): string | null {
  if (typeof end !== "string") return null;
  if (/^(With a pass|From ₹|₹)/.test(end)) return "lock";
  if (/^(Open|Included)/.test(end)) return "good";
  if (end === "High priority") return "high";
  return /^(Important|Tested|Light)$/.test(end) ? "plain" : null;
}

/** A list row that opens something. */
export const RowLink = ({
  to,
  lead,
  title,
  sub,
  end,
}: {
  to: string;
  lead?: ReactNode;
  title: string;
  sub?: ReactNode;
  end?: ReactNode;
}) => (
  <Link to={to} className="st-row">
    {lead}
    <span className="st-row-main">
      <span className="st-row-t">{title}</span>
      {sub && <span className="st-small">{sub}</span>}
    </span>
    {end && (
      <span className="st-row-end">
        {rowTag(end) ? <span className={`st-tag ${rowTag(end)}`}>{end}</span> : end}
      </span>
    )}
    <ChevronRight aria-hidden="true" />
  </Link>
);

/** Signed in, and the two setup questions answered. Always comes back to the page asked for. */
export function RequireUser({ setup = true }: { setup?: boolean }) {
  const { ready, syncFailed, user, setupDone } = useStudy();
  const { pathname, search } = useLocation();
  const back = encodeURIComponent(pathname + search);
  if (!ready) return <Loading />;
  if (!user) return <Navigate to={`/login?return_to=${back}`} replace />;
  if (setup && !setupDone)
    return syncFailed ? <SyncFailed /> : <Navigate to={`/setup?return_to=${back}`} replace />;
  return <Outlet />;
}

export const niceDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
