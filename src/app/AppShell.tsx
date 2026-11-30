import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import { Building2, CalendarCheck, Code2, Flame, Footprints, Home, Menu, MessagesSquare, Moon, Search, Sun, Timer, X } from "lucide-react";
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

// Sidebar order follows the student journey (the six ashramas, see PathPage). The Devanagari name is a
// quiet second label; the English one always carries the meaning.
const NAV = [
  { to: "/path", label: "Path", dev: "मार्ग", icon: Footprints },
  { to: "/today", label: "Today", dev: "साधना", icon: Home },
  { to: "/coding-questions", label: "Problems", dev: "अभ्यास", icon: Code2 },
  { to: "/dashboard", label: "Tests", dev: "परीक्षा", icon: Timer },
  { to: "/ai-interview", label: "Interviews", dev: "शास्त्रार्थ", icon: MessagesSquare },
  { to: "/plan", label: "Plan", dev: "समावर्तन", icon: CalendarCheck },
  { to: "/companies", label: "Companies", dev: "", icon: Building2 },
];
// Mobile tab bar: five slots, the daily loop first.
const TABS = ["/today", "/coding-questions", "/path", "/plan"].map((to) => NAV.find((n) => n.to === to)!);
const MORE = [
  { to: "/dashboard", label: "Games and rounds", dev: "परीक्षा" },
  { to: "/infosys-se/mock", label: "Mock tests", dev: "" },
  { to: "/ai-interview", label: "AI interview", dev: "शास्त्रार्थ" },
  { to: "/connect", label: "Talk to a senior", dev: "" },
  { to: "/companies", label: "Companies", dev: "" },
  { to: "/blog", label: "Blog", dev: "" },
];
const SIDE_MORE = MORE.filter((m) => !NAV.some((n) => n.to === m.to));

/** The frame for every product screen: top bar, sidebar on desktop, tab bar on mobile. */
export default function AppShell({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [sheet, setSheet] = useState(false);
  const [q, setQ] = useState("");
  const { streak, dates, today } = usePractice();
  const lit = dates.includes(today);
  const nav = useNavigate();
  const { pathname } = useLocation();
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => { setSheet(false); }, [pathname]);

  // Lets the support bubble (outside the shell) sit above the mobile tab bar.
  useEffect(() => {
    document.body.classList.add("ws-active");
    return () => document.body.classList.remove("ws-active");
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

  const go = (e: FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    nav(v ? `/coding-questions?q=${encodeURIComponent(v)}` : "/coding-questions");
  };

  return (
    <div className="ws" data-theme={theme}>
      <a href="#main" className="skip">Skip to content</a>

      <header className="ws-top">
        <Link to="/today" className="ws-brand"><img src="/favicon.svg" alt="" />Harry The Blaze <small lang="sa">गुरुकुल</small></Link>
        <form className="ws-search" role="search" onSubmit={go}>
          <Search aria-hidden />
          <input ref={search} data-search type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search problems" aria-label="Search problems" />
          <kbd aria-hidden>/</kbd>
        </form>
        <div className="ws-end">
          <Link to="/today" className="ws-streak" data-lit={lit} aria-label={`${streak} day streak${lit ? "" : ", not practised today"}`}><Flame aria-hidden />{streak}</Link>
          <button type="button" className="ws-ibtn" onClick={flip} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
            {theme === "dark" ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
          </button>
          <SignedIn><span style={{ padding: "0 6px", display: "inline-flex" }}><UserButton afterSignOutUrl="/" /></span></SignedIn>
          <SignedOut><Link to="/login" className="ws-signin">Sign in</Link></SignedOut>
        </div>
      </header>

      <aside className="ws-side" aria-label="Sections">
        <nav className="ws-nav" aria-label="Main">
          {NAV.map(({ to, label, dev, icon: Icon }) => (
            <NavLink key={to} to={to} aria-current={pathname === to || pathname.startsWith(`${to}/`) ? "page" : undefined}>
              <Icon aria-hidden />{label}{dev && <span className="dev" lang="sa" aria-hidden>{dev}</span>}
            </NavLink>
          ))}
        </nav>
        <nav className="ws-more" aria-label="More">
          <p>More</p>
          {SIDE_MORE.map((m) => <Link key={m.to} to={m.to}>{m.label}</Link>)}
        </nav>
      </aside>

      <main id="main" className="ws-main">
        {children}
        <LegalNote className="ws-legal" />
      </main>

      {sheet && (
        <div className="ws-sheet" role="menu" aria-label="More">
          {MORE.map((m) => <Link key={m.to} to={m.to} role="menuitem">{m.label}{m.dev && <span className="dev" lang="sa" aria-hidden>{m.dev}</span>}</Link>)}
        </div>
      )}
      <nav className="ws-tabs" aria-label="Main">
        {TABS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} aria-current={pathname === to || pathname.startsWith(`${to}/`) ? "page" : undefined}><Icon aria-hidden />{label}</NavLink>
        ))}
        <button type="button" onClick={() => setSheet((s) => !s)} aria-expanded={sheet} aria-label="More">
          {sheet ? <X aria-hidden /> : <Menu aria-hidden />}More
        </button>
      </nav>
    </div>
  );
}
