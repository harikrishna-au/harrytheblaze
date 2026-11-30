import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import {
  Building2, CalendarCheck, Code2, Flame, Footprints, Home, Maximize, Menu, MessagesSquare, Minimize, Moon, Search, Sun, Timer, X,
} from "lucide-react";
import LegalNote from "@/components/LegalNote";
import { usePractice } from "./practice";
import "./app.css";

const THEME_KEY = "htb_theme";
type Theme = "light" | "dark";

const initialTheme = (): Theme => {
  try {
    const s = localStorage.getItem(THEME_KEY);
    if (s === "light" || s === "dark") return s;
  } catch { /* fall through */ }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

// Sidebar order follows the student journey (see PathPage). `match` lists the other paths that belong to a section.
const NAV = [
  { to: "/path", label: "Path", icon: Footprints, match: [] as string[] },
  { to: "/today", label: "Today", icon: Home, match: [] },
  { to: "/coding-questions", label: "Problems", icon: Code2, match: [] },
  { to: "/dashboard", label: "Tests", icon: Timer, match: ["/game", "/infosys-se", "/infosys-sp-dse", "/hackwithinfy", "/accenture"] },
  { to: "/ai-interview", label: "Interviews", icon: MessagesSquare, match: ["/connect", "/placed-guru"] },
  { to: "/plan", label: "Plan", icon: CalendarCheck, match: ["/placement"] },
  { to: "/companies", label: "Companies", icon: Building2, match: [] },
];
// Mobile tab bar: five slots, the daily loop first.
const TABS = ["/today", "/coding-questions", "/dashboard", "/path"].map((to) => NAV.find((n) => n.to === to)!);
const MORE = [
  { to: "/dashboard/accenture", label: "Cognitive puzzles" },
  { to: "/game/communication-patterns", label: "Communication tests" },
  { to: "/infosys-se/mock", label: "Mock tests" },
  { to: "/ai-interview", label: "AI interview" },
  { to: "/connect", label: "Talk to a senior" },
  { to: "/forge", label: "Resume builder" },
  { to: "/radar", label: "Job match" },
  { to: "/plan", label: "Plan" },
  { to: "/companies", label: "Companies" },
  { to: "/blog", label: "Blog" },
];
const SIDE_MORE = MORE.filter((m) => !NAV.some((n) => n.to === m.to));

const under = (pathname: string, to: string) => pathname === to || pathname.startsWith(`${to}/`);
const isCurrent = (pathname: string, n: (typeof NAV)[number]) => under(pathname, n.to) || n.match.some((m) => under(pathname, m));

/** Lets a page or the old Header/Footer know it is already inside the shell. */
const ShellContext = createContext<{ setNative: (v: boolean) => void } | null>(null);
export const useInShell = () => useContext(ShellContext) !== null;

/**
 * The frame for every screen after the landing page: top bar, sidebar on desktop, tab bar on mobile.
 * Pages built for the shell render <AppShell> themselves; when they are already inside one (the router
 * wraps every app route in ShellLayout), the inner call only marks the page as native and renders its children.
 */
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
export function ShellLayout() {
  return <ShellFrame><Outlet /></ShellFrame>;
}

function ShellFrame({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [native, setNative] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [full, setFull] = useState(false);
  const [q, setQ] = useState("");
  const { streak, dates, today } = usePractice();
  const lit = dates.includes(today);
  const nav = useNavigate();
  const { pathname } = useLocation();
  const search = useRef<HTMLInputElement>(null);
  const [ctx] = useState(() => ({ setNative }));

  useEffect(() => { setSheet(false); }, [pathname]);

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
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      const el = document.querySelector<HTMLInputElement>("[data-page-search]") ?? search.current;
      if (el) { e.preventDefault(); el.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const flip = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch { /* this visit only */ }
  };

  const toggleFull = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };

  const go = (e: FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    nav(v ? `/coding-questions?q=${encodeURIComponent(v)}` : "/coding-questions");
  };

  return (
    <ShellContext.Provider value={ctx}>
      {/* "dark" also flips the shadcn colour variables used by the older pages. */}
      <div className={`ws${theme === "dark" ? " dark" : ""}`} data-theme={theme}>
        <a href="#main" className="skip">Skip to content</a>

        <header className="ws-top">
          <Link to="/today" className="ws-brand"><img src="/favicon.svg" alt="" />Harry The Blaze</Link>
          <form className="ws-search" role="search" onSubmit={go}>
            <Search aria-hidden />
            <input ref={search} data-search type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search problems" aria-label="Search problems" />
            <kbd aria-hidden>/</kbd>
          </form>
          <div className="ws-end">
            <Link to="/today" className="ws-streak" data-lit={lit} aria-label={`${streak} day streak${lit ? "" : ", not practised today"}`}><Flame aria-hidden />{streak}</Link>
            <button type="button" className="ws-ibtn ws-wide" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Full screen"}>
              {full ? <Minimize size={18} aria-hidden /> : <Maximize size={18} aria-hidden />}
            </button>
            <button type="button" className="ws-ibtn" onClick={flip} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
              {theme === "dark" ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
            </button>
            <SignedIn><span style={{ padding: "0 6px", display: "inline-flex" }}><UserButton afterSignOutUrl="/" /></span></SignedIn>
            <SignedOut><Link to="/login" className="ws-signin">Sign in</Link></SignedOut>
          </div>
        </header>

        <aside className="ws-side" aria-label="Sections">
          <nav className="ws-nav" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} aria-current={isCurrent(pathname, n) ? "page" : undefined}>
                <n.icon aria-hidden />{n.label}
              </NavLink>
            ))}
          </nav>
          <nav className="ws-more" aria-label="More">
            <p>More</p>
            {SIDE_MORE.map((m) => <Link key={m.to} to={m.to} aria-current={under(pathname, m.to) ? "page" : undefined}>{m.label}</Link>)}
          </nav>
        </aside>

        <main id="main" className={`ws-main${native ? "" : " ws-legacy"}`}>
          {children}
          <LegalNote className="ws-legal" />
        </main>

        {sheet && (
          <div className="ws-sheet" role="menu" aria-label="More">
            {MORE.map((m) => <Link key={m.to} to={m.to} role="menuitem">{m.label}</Link>)}
          </div>
        )}
        <nav className="ws-tabs" aria-label="Main">
          {TABS.map((n) => (
            <NavLink key={n.to} to={n.to} aria-current={isCurrent(pathname, n) ? "page" : undefined}><n.icon aria-hidden />{n.label}</NavLink>
          ))}
          <button type="button" onClick={() => setSheet((s) => !s)} aria-expanded={sheet} aria-label="More">
            {sheet ? <X aria-hidden /> : <Menu aria-hidden />}More
          </button>
        </nav>
      </div>
    </ShellContext.Provider>
  );
}
