import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import BuntyStatus from "@/components/BuntyStatus";
import PaymentPopup from "@/components/LazyPaymentPopup";

interface PremiumRouteProps {
  children: React.ReactNode;
}

const PremiumRoute = ({ children }: PremiumRouteProps) => {
  const { isSignedIn, isLoaded: isUserLoaded } = useUser();
  const { isPremium, loading: isPremiumLoading } = usePremiumStatus();
  const location = useLocation();
  const navigate = useNavigate();
  const [justPaid, setJustPaid] = useState(false);

  if (!isUserLoaded || isPremiumLoading) {
    return (
      <BuntyStatus
        state="loading"
        title="Checking your access"
        description="Bunty is getting this page ready."
        className="min-h-screen bg-[var(--color-paper)]"
      />
    );
  }

  if (!isSignedIn) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?return_to=${encodeURIComponent(returnTo)}`} replace />;
  }

  // The server has verified a payment made here, so open the page they paid for straight away.
  if (!isPremium && !justPaid) {
    // Navigate here, not through a rendered <Navigate>, so a link inside the popup can still win.
    // Go back to the page they came from; "default" means this was the first page they opened.
    const leave = () =>
      location.key === "default" ? navigate("/today", { replace: true }) : navigate(-1);
    return (
      <PaymentPopup
        isOpen={true}
        onClose={leave}
        onPaid={(verified) =>
          verified ? setJustPaid(true) : navigate("/today", { replace: true })
        }
      />
    );
  }

  return <>{children}</>;
};

export default PremiumRoute;
