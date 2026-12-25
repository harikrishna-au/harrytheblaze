import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { SignIn, SignUp } from "@clerk/clerk-react";
import { Check } from "lucide-react";
import InAppSignInNotice from "@/components/InAppSignInNotice";
import SEO from "@/components/SEO";
import { authReturnPath } from "@/lib/authReturn";
import { inAppAuthElements } from "@/lib/inApp";
import { purchaseIntent, type PurchaseIntent } from "@/lib/checkout";
import { PurchaseSummary } from "@/pages/landing/PurchaseSummary";
import { SkillArt } from "../Art";
import { hasAccountHere } from "../live";
import { useStudy } from "../store";
import "../auth.css";

/** Beside the form: what happens next for someone new, what is waiting for someone coming back. */
const PANEL = {
  up: {
    line: "Calm daily practice built around your drive date.",
    items: [
      [
        "Pick your company and drive date",
        "We order the six skills by what your drive tests most.",
      ],
      [
        "Take the 5-minute readiness check",
        "Spot your weak areas before you spend weeks guessing.",
      ],
      ["Practise one skill each day", "Short sets with clear explanations, saved to your account."],
    ],
  },
  in: {
    line: "Everything is where you left it.",
    items: [
      ["Your plan", "Today’s task, and the days left to your drive."],
      ["Your scores", "Every skill, with the questions you got wrong."],
      ["Your jobs", "The roles you saved and the ones you applied to."],
    ],
  },
} as const;

/** Colours for the parts Clerk works out itself. The rest of its form is drawn in auth.css. */
const appearance = {
  variables: {
    colorPrimary: "#f25820",
    colorBackground: "#fdfcf9",
    colorText: "#130e0b",
    colorTextSecondary: "#564b42",
    colorInputBackground: "#fdfcf9",
    colorInputText: "#130e0b",
    colorDanger: "#b12a22",
    borderRadius: "12px",
    fontFamily: "Inter, sans-serif",
    fontSize: "16px",
  },
  // Google sign-in is blocked inside Instagram and similar apps.
  elements: inAppAuthElements,
};

/** Holds the form's place while Clerk loads, and says so if it takes too long. */
function FormWait() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="st-auth-wait" role="status">
      <span className="sr">Loading the form</span>
      <i />
      <i className="line" />
      <i />
      <i />
      {slow && (
        <p className="st-small">
          This is taking longer than usual. Check your connection, then refresh the page.
        </p>
      )}
    </div>
  );
}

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
  note,
  children,
}: {
  mode: "in" | "up";
  title: string;
  sub: string;
  /** Small print under the form. */
  note?: ReactNode;
  children: ReactNode;
}) {
  const { search, hash } = useLocation();
  // Read once: what they came to buy must not vanish while they fill in the form.
  const [buying] = useState(() => purchaseFrom(search));
  // Clerk shows its code and password-reset steps under a hash. The switch would only distract there.
  const midway = /^#\/[a-z]/i.test(hash);
  const panel = PANEL[mode];

  return (
    <div className="st-auth-wrap">
      <SEO
        title={`${title} | you’re selected`}
        description="Sign in or create a free account to keep your placement plan, practice scores and progress."
      />
      <div className="st-auth-card">
        <div className="st-auth-form">
          {!midway && (
            <>
              <div className="st-tight">
                <h1>{title}</h1>
                <p className="st-sub">{buying ? "Then you go straight to payment." : sub}</p>
              </div>
              <nav className="st-auth-switch" aria-label="Sign in or create an account">
                <Link
                  to={`/signup${search}`}
                  replace
                  aria-current={mode === "up" ? "page" : undefined}
                >
                  I am new here
                </Link>
                <Link
                  to={signInPath(search)}
                  replace
                  aria-current={mode === "in" ? "page" : undefined}
                >
                  I have an account
                </Link>
              </nav>
            </>
          )}
          {buying && (
            <div className="st-buying">
              <PurchaseSummary purchase={buying} view={mode === "in" ? "sign-in" : "sign-up"} />
            </div>
          )}
          {!midway && <InAppSignInNotice />}
          {/* Later steps have Clerk's own heading: "Check your email", and which address. */}
          <div className={`st-clerk${midway ? " step" : ""}`}>{children}</div>
          {note}
        </div>

        <aside className="st-auth-panel" aria-label={panel.line}>
          <div>
            <p className="st-auth-line">{panel.line}</p>
            <ol className="st-auth-steps">
              {panel.items.map(([t, s], i) => (
                <li key={t}>
                  <span className="st-auth-mark" aria-hidden="true">
                    {mode === "up" ? i + 1 : <Check />}
                  </span>
                  <div>
                    <strong>{t}</strong>
                    <span>{s}</span>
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
          fallback={<FormWait />}
        />
      </AuthPage>
    </SignedOutOnly>
  );
}

export function Signup() {
  const { search } = useLocation();
  return (
    <SignedOutOnly>
      <AuthPage
        mode="up"
        title="Create your free account"
        sub="Free practice, no card needed."
        note={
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
        }
      >
        <SignUp
          routing="hash"
          signInUrl={signInPath(search)}
          forceRedirectUrl={authReturnPath(search)}
          appearance={appearance}
          fallback={<FormWait />}
        />
      </AuthPage>
    </SignedOutOnly>
  );
}
