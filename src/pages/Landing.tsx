import { authReturnPath } from "@/lib/authReturn";
import { purchaseIntent } from "@/lib/checkout";
import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { useAuth } from "@clerk/clerk-react";
import { useMotionValue, useTransform, useSpring } from "framer-motion";
import { BarChart2, Brain, Trophy, Mic, Users, Radar, BookOpen } from "lucide-react";
import { AuthView } from "./landing/authConfig";
import { LandingBackground } from "./landing/LandingBackground";
import { LandingMobile } from "./landing/LandingMobile";
import { LandingDesktop } from "./landing/LandingDesktop";
import { PromoBanner } from "@/components/PromoBanner";

const features = [
  { icon: Brain, label: "Cognitive games", sub: "Accenture-style matrix, balloon math, maze" },
  { icon: Mic, label: "Communication rounds", sub: "Speaking, writing, and fluency under time" },
  {
    icon: Users,
    label: "Connect 1:1",
    sub: "20 minutes with a recently placed senior",
    to: "/connect",
    featured: true,
  },
  { icon: Trophy, label: "Gamified aptitude", sub: "Practice the round types MNCs actually run" },
  {
    icon: BarChart2,
    label: "Company dashboard",
    sub: "Start with Accenture 2026, then other MNCs",
  },
  {
    icon: Radar,
    label: "Radar, job match",
    sub: "Find roles that fit your skill profile",
    to: "/radar",
  },
  {
    icon: BookOpen,
    label: "Study Resources",
    sub: "Prep materials and guides",
    href: "https://drive.google.com/drive/folders/1wepyyapyvzyUR9T26CZJjQE-fGesd3A3?usp=sharing",
  },
];

// Tailwind's `lg` breakpoint. Only ONE of the two landing layouts may be mounted:
// each contains a Clerk <SignIn>/<SignUp>, and two live copies share one sign-up
// attempt, so both would request the verification email and the second request
// invalidates the first code/link.
const DESKTOP_QUERY = "(min-width: 1024px)";

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia(DESKTOP_QUERY).matches,
  );
  useEffect(() => {
    const mql = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => setIsDesktop(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
}

export default function Landing() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  // Default new visitors to Sign Up — most first-timers were landing on Sign In,
  // failing to log in (no account yet), and bouncing.
  const [view, setView] = useState<AuthView>(
    searchParams.get("mode") === "sign-in" ? "sign-in" : "sign-up",
  );
  const [clerkStep, setClerkStep] = useState<string>("");
  const { isPremium } = usePremiumStatus();
  const { isLoaded, isSignedIn } = useAuth();
  const isDesktop = useIsDesktop();
  const codingEntry = authReturnPath(window.location.search).startsWith("/everyday-india-coding");

  // Read once: what they came to buy must not vanish while they fill in the form.
  const [purchase] = useState(() => purchaseIntent(window.location.search));

  useEffect(() => {
    const onHash = () => setClerkStep(window.location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      navigate(authReturnPath(window.location.search), { replace: true });
    }
  }, [isLoaded, isSignedIn, navigate]);

  const isClerkVerificationStep = clerkStep.includes("verify") || clerkStep.includes("factor");

  /* 3-D tilt for auth card */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rX = useTransform(my, [-160, 160], [7, -7]);
  const rY = useTransform(mx, [-160, 160], [-7, 7]);
  const sX = useSpring(rX, { stiffness: 350, damping: 38 });
  const sY = useSpring(rY, { stiffness: 350, damping: 38 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(e.clientX - r.left - r.width / 2);
    my.set(e.clientY - r.top - r.height / 2);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  /* referral code */
  useEffect(() => {
    const code = searchParams.get("referral") || searchParams.get("refferal");
    if (code) {
      localStorage.setItem("referral_coupon", code);
      localStorage.setItem("auto_open_payment", "true");
    }
  }, [searchParams]);

  const claimOffer = () => {
    setView("sign-up");
    localStorage.setItem("auto_open_payment", "true");
    const el = document.getElementById("auth-section");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const sharedProps = {
    codingEntry,
    purchase,
    view,
    setView,
    navigate,
    isPremium,
    isLoaded,
    isClerkVerificationStep,
    features,
  };

  return (
    <div
      className="min-h-screen relative overflow-hidden"
      style={{ background: "var(--color-paper)" }}
    >
      <LandingBackground />
      <PromoBanner onClaim={claimOffer} />
      {isDesktop ? (
        <LandingDesktop {...sharedProps} sX={sX} sY={sY} onMove={onMove} onLeave={onLeave} />
      ) : (
        <LandingMobile {...sharedProps} />
      )}
    </div>
  );
}
