import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { track } from "@/lib/analytics";

const LINKS: Array<[string, string]> = [
  ["/companies", "Companies"],
  ["#how", "How it works"],
  ["#rounds", "Games"],
  ["#connect", "Connect 1:1"],
  ["#pricing", "Pricing"],
  ["/blog", "Blog"],
];
const NavLink = ({
  to,
  children,
  onClick,
}: {
  to: string;
  children: string;
  onClick?: () => void;
}) =>
  to.startsWith("#") ? (
    <a href={to} onClick={onClick}>
      {children}
    </a>
  ) : (
    <Link to={to} onClick={onClick}>
      {children}
    </Link>
  );

/** Floating pill. Slips away while scrolling down and comes back on the way up. */
export default function Nav({
  isSignedIn,
  primaryTo,
  passPrice,
}: {
  isSignedIn: boolean;
  primaryTo: string;
  /** The Drive Pass price, or null for someone who already has a pass. */
  passPrice: number | null;
}) {
  const [off, setOff] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setOff(y > last && y > 240);
      last = y;
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const mq = window.matchMedia("(min-width: 1061px)");
    const close = () => mq.matches && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    mq.addEventListener("change", close);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", key);
      mq.removeEventListener("change", close);
    };
  }, [open]);

  const shut = () => setOpen(false);
  const toPass = (place: string) => () => {
    shut();
    track("offer_click", { offer: place });
  };
  return (
    <>
      <header className={`hn${off && !open ? " off" : ""}`} onFocusCapture={() => setOff(false)}>
        <Link to="/" className="hn-brand" onClick={shut}>
          <img src="/logo.svg" alt="you’re selected" />
        </Link>
        <nav className="hn-links" aria-label="Main">
          {LINKS.map(([to, t]) => (
            <NavLink key={to} to={to}>
              {t}
            </NavLink>
          ))}
        </nav>
        {passPrice !== null && (
          <Link to="/pass" className="hn-pass" onClick={toPass("landing_bar")}>
            Get a pass
          </Link>
        )}
        <div className="hn-end">
          {!isSignedIn && <Link to="/login">Sign in</Link>}
          <Link to={primaryTo} className="st-btn">
            {isSignedIn ? "Dashboard" : "Get started"}
          </Link>
        </div>
        <button
          type="button"
          className="hn-burger"
          aria-expanded={open}
          aria-controls="hx-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <span />
          <span />
        </button>
      </header>
      {open && (
        <div id="hx-menu" className="hn-sheet">
          <nav aria-label="Menu">
            {LINKS.map(([to, t]) => (
              <NavLink key={to} to={to} onClick={shut}>
                {t}
              </NavLink>
            ))}
          </nav>
          <Link to={primaryTo} className="st-btn main wide">
            {isSignedIn ? "Dashboard" : "Get started"}
          </Link>
          {passPrice !== null && (
            <Link to="/pass" className="st-btn wide" onClick={toPass("landing_menu")}>
              Get a pass, from ₹{passPrice}
            </Link>
          )}
          {!isSignedIn && (
            <Link to="/login" className="st-btn wide">
              Sign in
            </Link>
          )}
        </div>
      )}
    </>
  );
}
