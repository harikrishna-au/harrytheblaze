import { Link, useLocation } from "react-router-dom";
import Header from "@/components/Header";
import BuntyStatus from "@/components/BuntyStatus";

export default function NotFound() {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen bg-[var(--color-paper)]">
      <Header />
      <main className="mx-auto flex min-h-[calc(100dvh-72px)] max-w-2xl items-center justify-center px-5">
        <BuntyStatus
          state="not-found"
          title="This page wandered off"
          description={`We couldn't find ${pathname}. Check the address or head back to the start.`}
          action={
            <>
              <Link
                to="/"
                className="border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-5 py-3 font-semibold shadow-[3px_3px_0_var(--color-ink)]"
              >
                Back to Home
              </Link>
              <Link
                to="/today"
                className="border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] px-5 py-3 font-semibold"
              >
                Go to Today
              </Link>
            </>
          }
        />
      </main>
    </div>
  );
}
