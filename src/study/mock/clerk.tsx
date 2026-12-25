import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { getDb, setDb, signInAs, useDb } from "./db";

/** Stands in for Clerk in test mode. Same names and shapes as the parts of it the site uses. */
const getToken = async () => (getDb().user ? "mock-token" : null);

export const ClerkProvider = ({ children }: { children: ReactNode }) => <>{children}</>;

export function useAuth() {
  const { user } = useDb();
  return { isLoaded: true, isSignedIn: !!user, userId: user?.id ?? null, getToken };
}

export function useUser() {
  const { user, meta } = useDb();
  const value = useMemo(
    () =>
      user && {
        id: user.id,
        fullName: user.name,
        firstName: user.name.split(" ")[0],
        imageUrl: "",
        createdAt: new Date(user.createdAt ?? "2026-08-01"),
        primaryEmailAddress: { emailAddress: user.email },
        emailAddresses: [{ emailAddress: user.email }],
        publicMetadata: {},
        hasImage: false,
        unsafeMetadata: meta ?? {},
        reload: async () => {},
        update: async (v: { unsafeMetadata?: Record<string, unknown> }) =>
          setDb({ meta: v.unsafeMetadata }),
      },
    [user, meta],
  );
  return { isLoaded: true, isSignedIn: !!user, user: value };
}

export const useClerk = () => ({
  signOut: async ({ redirectUrl = "/" }: { redirectUrl?: string } = {}) => {
    setDb({ user: null });
    window.location.assign(redirectUrl);
  },
  openUserProfile: () => window.alert("Clerk's account window opens here."),
});

export const SignedIn = ({ children }: { children: ReactNode }) =>
  useDb().user ? <>{children}</> : null;
export const SignedOut = ({ children }: { children: ReactNode }) =>
  useDb().user ? null : <>{children}</>;
export const SignInButton = ({ children }: { children?: ReactNode }) => (
  <a href="/login">{children ?? "Sign in"}</a>
);
export const UserButton = Object.assign(() => null, {
  MenuItems: () => null,
  Link: () => null,
  Action: () => null,
});

const GoogleMark = () => (
  <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M45 24.5c0-1.6-.1-2.8-.4-4.1H24v7.5h12.100c-.2 2-1.600 5-4.500 7v5.700h7.300C43.200 36.800 45 31.200 45 24.500z"
    />
    <path
      fill="#34A853"
      d="M24 46c5.900 0 10.900-2 14.500-5.300l-7.300-5.700c-2 1.400-4.500 2.300-7.200 2.300-5.800 0-10.700-3.800-12.400-9.100H4.100v5.800C7.700 41.200 15.200 46 24 46z"
    />
    <path
      fill="#FBBC05"
      d="M11.600 28.200c-.5-1.300-.7-2.700-.7-4.200s.3-2.900.7-4.200V14H4.100C2.700 17 2 20.400 2 24s.8 7 2.100 10l7.500-5.800z"
    />
    <path
      fill="#EA4335"
      d="M24 10.700c4.100 0 6.900 1.800 8.500 3.300l6.200-6C34.900 4.300 29.900 2 24 2 15.200 2 7.700 6.800 4.100 14l7.500 5.800C13.300 14.500 18.200 10.700 24 10.700z"
    />
  </svg>
);

/** The same parts and class names as Clerk's real form, which loads a moment after the page. */
function MockForm({ signUp, fallback }: { signUp?: boolean; fallback?: ReactNode }) {
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 400);
    return () => clearTimeout(t);
  }, []);
  if (!loaded) return <>{fallback}</>;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (!/^\S+@\S+\.\S+$/.test(v.email)) return setError("Enter a full email.");
    signInAs(v.name || v.email.split("@")[0], v.email);
  };
  const stack = (gap: number) => ({ display: "flex", flexDirection: "column", gap }) as const;
  return (
    <div className="cl-rootBox">
      <div className="cl-cardBox">
        <div className="cl-card">
          <div className="cl-main" style={stack(20)}>
            <button
              type="button"
              className="cl-socialButtonsBlockButton"
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}
              onClick={() => signInAs("Asha Rao", "asha@example.com")}
            >
              <GoogleMark />
              <span className="cl-socialButtonsBlockButtonText">Continue with Google</span>
            </button>
            <div className="cl-dividerRow" style={{ display: "flex", alignItems: "center" }}>
              <div className="cl-dividerLine" style={{ flex: 1, height: 1 }} />
              <p className="cl-dividerText" style={{ margin: "0 16px" }}>
                or
              </p>
              <div className="cl-dividerLine" style={{ flex: 1, height: 1 }} />
            </div>
            <form className="cl-form" style={stack(20)} onSubmit={submit} noValidate>
              {signUp && (
                <div className="cl-formField" style={stack(8)}>
                  <label className="cl-formFieldLabel" htmlFor="name">
                    Name
                  </label>
                  <input id="name" name="name" className="cl-formFieldInput" autoComplete="name" />
                </div>
              )}
              <div className="cl-formField" style={stack(8)}>
                <label className="cl-formFieldLabel" htmlFor="email">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="cl-formFieldInput"
                  placeholder="Enter your email address"
                  autoComplete="email"
                  aria-invalid={!!error}
                  aria-describedby={error ? "email-error" : undefined}
                />
                {error && (
                  <p id="email-error" className="cl-formFieldErrorText" role="alert">
                    {error}
                  </p>
                )}
              </div>
              <button className="cl-formButtonPrimary">Continue</button>
            </form>
            <p className="st-micro">Test form. The live site shows Clerk’s own form here.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
export const SignIn = (p: { fallback?: ReactNode }) => <MockForm fallback={p.fallback} />;
export const SignUp = (p: { fallback?: ReactNode }) => <MockForm signUp fallback={p.fallback} />;
