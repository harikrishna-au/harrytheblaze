import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { getDb, setDb, signInAs, useDb } from "./db";

/** Stands in for Clerk in test mode. Same names and shapes as the parts of it the site uses. */
const getToken = async () => (getDb().user ? "mock-token" : null);

export const ClerkProvider = ({ children }: { children: ReactNode }) => <>{children}</>;

export function useAuth() {
  const { user } = useDb();
  return { isLoaded: true, isSignedIn: !!user, userId: user?.id ?? null, getToken };
}

export function useUser() {
  const { user } = useDb();
  const value = useMemo(
    () =>
      user && {
        id: user.id,
        fullName: user.name,
        firstName: user.name.split(" ")[0],
        imageUrl: "",
        createdAt: new Date("2026-08-01"),
        primaryEmailAddress: { emailAddress: user.email },
        emailAddresses: [{ emailAddress: user.email }],
        publicMetadata: {},
        unsafeMetadata: {},
        reload: async () => {},
        update: async () => {},
      },
    [user],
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

function MockForm({ signUp }: { signUp?: boolean }) {
  const [error, setError] = useState("");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (!/^\S+@\S+\.\S+$/.test(v.email)) return setError("Enter a full email.");
    signInAs(v.name || v.email.split("@")[0], v.email);
  };
  return (
    <form className="st-auth-stack" onSubmit={submit} noValidate>
      <button
        type="button"
        className="st-btn wide"
        onClick={() => signInAs("Asha Rao", "asha@example.com")}
      >
        Continue with Google
      </button>
      {signUp && (
        <div className="st-field">
          <label htmlFor="name">Name</label>
          <input id="name" name="name" className="st-input" />
        </div>
      )}
      <div className="st-field">
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" className="st-input" />
      </div>
      {error && <p className="st-err">{error}</p>}
      <button className="st-btn main wide">Continue</button>
      <p className="st-micro">Test form. The live site shows Clerk’s own form here.</p>
    </form>
  );
}
export const SignIn = (_: Record<string, unknown>) => <MockForm />;
export const SignUp = (_: Record<string, unknown>) => <MockForm signUp />;
