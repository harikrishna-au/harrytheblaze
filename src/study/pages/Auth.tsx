import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { SignIn, SignUp } from "@clerk/clerk-react";
import SEO from "@/components/SEO";
import { authReturnPath } from "@/lib/authReturn";
import { purchaseIntent, type PurchaseIntent } from "@/lib/checkout";
import { PurchaseSummary } from "@/pages/landing/PurchaseSummary";
import { SkillArt } from "../Art";
import { hasAccountHere } from "../live";
import { useStudy } from "../store";

const FLOW_STEPS = [
  {
    n: "1",
    t: "Pick your company and drive date",
    s: "We order the six skills by what your drive tests most.",
  },
  {
    n: "2",
    t: "Take the 5-minute readiness check",
    s: "Spot your weak areas before you spend weeks guessing.",
  },
  {
    n: "3",
    t: "Practise one focused skill each day",
    s: "Short question sets with clear explanations, saved to your account.",
  },
];

/** Clerk's own forms, drawn like the rest of the study flow. The header and links around them are ours. */
const appearance = {
  variables: {
    colorPrimary: "#f25820",
    colorBackground: "#fdfcf9",
    colorText: "#130e0b",
    colorTextSecondary: "#564b42",
    colorInputBackground: "#fdfcf9",
    colorInputText: "#130e0b",
    colorDanger: "#b12a22",
    borderRadius: "8px",
    fontFamily: "Inter, sans-serif",
    fontSize: "16px",
  },
  elements: {
    rootBox: { width: "100%" },
    // Clerk clips its card, which shaves the first letter of each label once the padding is gone.
    cardBox: { boxShadow: "none", border: "none", width: "100%", overflow: "visible" },
    card: { boxShadow: "none", border: "none", padding: 0, background: "transparent" },
    header: { display: "none" },
    footer: { display: "none" },
    // 16px keeps iPhones from zooming in on focus.
    formFieldInput: {
      minHeight: "44px",
      fontSize: "16px",
      border: "1px solid #7d7468",
      boxShadow: "none",
    },
    formFieldLabel: { fontSize: "14px", fontWeight: 600 },
    formFieldAction: { color: "#130e0b", textDecoration: "underline" },
    formButtonPrimary: {
      minHeight: "44px",
      fontSize: "16px",
      fontWeight: 600,
      color: "#130e0b",
      textTransform: "none",
      boxShadow: "none",
    },
    socialButtonsBlockButton: { minHeight: "44px", border: "1px solid #7d7468", boxShadow: "none" },
    otpCodeFieldInput: { border: "1px solid #7d7468", fontSize: "18px" },
    formResendCodeLink: { color: "#130e0b", fontWeight: 600 },
  },
};

/** What they were about to pay for, so the form can show it with its price. */
function purchaseFrom(search: string): PurchaseIntent | null {
  const back = new URL(authReturnPath(search), "https://same.site");
  if (back.pathname === "/playbook") return { product: "playbook" };
  if (back.pathname === "/pass")
    return {
      product: "pass",
      plan: back.searchParams.get("plan") === "season" ? "season" : "drive",
      coupon: back.searchParams.get("coupon") ?? "",
    };
  return purchaseIntent(search);
}

function AuthPage({
  mode,
  title,
  sub,
  children,
}: {
  mode: "in" | "up";
  title: string;
  sub: string;
  children: ReactNode;
}) {
  const { search, hash } = useLocation();
  // Read once: what they came to buy must not vanish while they fill in the form.
  const [buying] = useState(() => purchaseFrom(search));
  // Clerk shows its code and password-reset steps under a hash. The switch would only distract there.
  const midway = hash.length > 2;

  return (
    <div className="st-auth-wrap">
      <SEO
        title={`${title} | you’re selected`}
        description="Sign in or create a free account to keep your placement plan, practice scores and progress."
      />
      <aside className="st-auth-brand" aria-label="How you’re selected works">
        <div>
          <p className="st-auth-brand-line">Calm daily practice built around your drive date.</p>
          <ol className="st-auth-steps">
            {FLOW_STEPS.map((step) => (
              <li key={step.n}>
                <span className="st-auth-step-n" aria-hidden="true">
                  {step.n}
                </span>
                <div>
                  <p className="st-auth-step-t">{step.t}</p>
                  <p className="st-auth-step-s">{step.s}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="st-auth-art" aria-hidden="true">
          <SkillArt skill="cognitive" thumb />
          <SkillArt skill="english" thumb />
          <SkillArt skill="coding" thumb />
          <SkillArt skill="interview" thumb />
        </div>
      </aside>

      <div className="st-auth-form-col">
        {!midway && (
          <nav className="st-auth-switch" aria-label="Sign in or create an account">
            <Link to={`/signup${search}`} replace aria-current={mode === "up" ? "page" : undefined}>
              I am new here
            </Link>
            <Link to={signInPath(search)} replace aria-current={mode === "in" ? "page" : undefined}>
              I have an account
            </Link>
          </nav>
        )}
        <div className="st-tight">
          <h1>{title}</h1>
          <p className="st-sub">{buying ? "Then you go straight to payment." : sub}</p>
        </div>
        <div className="st-auth-stack">
          {buying && (
            <div className="st-buying">
              <PurchaseSummary purchase={buying} view={mode === "in" ? "sign-in" : "sign-up"} />
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}

/** `mode` says the visitor chose this form, so they are not sent to "Create account". */
function signInPath(search: string) {
  const params = new URLSearchParams(search);
  params.set("mode", "sign-in");
  return `/login?${params}`;
}

/** Someone already signed in never sees a sign-in form. Referral links leave their coupon on this device. */
function SignedOutOnly({ children }: { children: ReactNode }) {
  const { user } = useStudy();
  const { search } = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(search);
    const code = params.get("referral") || params.get("refferal");
    if (!code) return;
    try {
      localStorage.setItem("referral_coupon", code);
      localStorage.setItem("auto_open_payment", "true");
    } catch {
      /* they can still type the coupon */
    }
  }, [search]);
  return user ? <Navigate to={authReturnPath(search)} replace /> : <>{children}</>;
}

export function Login() {
  const { search, hash } = useLocation();
  // First-time visitors used to meet a sign-in form, fail and leave. Unless they asked for it, or have
  // signed in here before, they start on "Create account". A hash means Clerk is midway: stay put.
  const [first] = useState(
    () => !hash && new URLSearchParams(search).get("mode") !== "sign-in" && !hasAccountHere(),
  );
  const asked = new URLSearchParams(search).get("mode") === "sign-in";
  if (first && !asked && !hash) return <Navigate to={`/signup${search}`} replace />;
  return (
    <SignedOutOnly>
      <AuthPage mode="in" title="Sign in" sub="Welcome back. Your progress is saved.">
        <SignIn
          routing="hash"
          signUpUrl={`/signup${search}`}
          forceRedirectUrl={authReturnPath(search)}
          appearance={appearance}
        />
      </AuthPage>
    </SignedOutOnly>
  );
}

export function Signup() {
  const { search } = useLocation();
  return (
    <SignedOutOnly>
      <AuthPage mode="up" title="Create your free account" sub="Free practice, no card needed.">
        <SignUp
          routing="hash"
          signInUrl={signInPath(search)}
          forceRedirectUrl={authReturnPath(search)}
          appearance={appearance}
        />
        <p className="st-micro">
          By creating an account you agree to our{" "}
          <Link to="/terms" className="st-link">
            terms
          </Link>{" "}
          and{" "}
          <Link to="/privacy" className="st-link">
            privacy policy
          </Link>
          .
        </p>
      </AuthPage>
    </SignedOutOnly>
  );
}
