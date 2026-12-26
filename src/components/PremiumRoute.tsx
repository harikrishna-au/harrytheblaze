import { Navigate, useLocation } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { useSeAccess } from "@/hooks/useSeAccess";
import BuntyStatus from "@/components/BuntyStatus";
import { FULL_ITEMS } from "@/study/data";

interface PremiumRouteProps {
  children: React.ReactNode;
}

/** Infosys pages: an Infy Pass opens them too. */
export function InfosysRoute({ children }: PremiumRouteProps) {
  const { infyUntil, loading } = useSeAccess();
  if (infyUntil) return <>{children}</>;
  if (loading) return <Checking />;
  return <PremiumRoute>{children}</PremiumRoute>;
}

const Checking = () => (
  <BuntyStatus
    state="loading"
    title="Checking your access"
    description="Bunty is getting this page ready."
    className="min-h-screen bg-[var(--color-paper)]"
  />
);

const PremiumRoute = ({ children }: PremiumRouteProps) => {
  const { isSignedIn, isLoaded: isUserLoaded } = useUser();
  const { isPremium, loading: isPremiumLoading } = usePremiumStatus();
  const location = useLocation();

  if (!isUserLoaded || isPremiumLoading) {
    return <Checking />;
  }

  if (!isSignedIn) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?return_to=${encodeURIComponent(returnTo)}`} replace />;
  }

  // Without a pass: the page that shows what this round has inside, or the passes themselves.
  if (!isPremium) {
    const here = `${location.pathname}${location.search}`;
    const item = FULL_ITEMS.find(
      (x) => location.pathname === x.to || location.pathname.startsWith(`${x.to}/`),
    );
    return (
      <Navigate
        to={item ? `/full/${item.id}` : `/pass?return_to=${encodeURIComponent(here)}`}
        replace
      />
    );
  }

  return <>{children}</>;
};

export default PremiumRoute;
