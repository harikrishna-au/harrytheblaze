import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import BuntyStatus from "@/components/BuntyStatus";
import PaymentPopup from "@/components/PaymentPopup";

interface PremiumRouteProps {
  children: React.ReactNode;
}

const PremiumRoute = ({ children }: PremiumRouteProps) => {
  const { isSignedIn, isLoaded: isUserLoaded } = useUser();
  const { isPremium, loading: isPremiumLoading } = usePremiumStatus();
  const [popupClosed, setPopupClosed] = useState(false);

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
    return <Navigate to="/login" replace />;
  }

  if (!isPremium) {
    // If user closed the popup, send them back to dashboard
    if (popupClosed) {
      return <Navigate to="/dashboard" replace />;
    }

    return <PaymentPopup isOpen={true} onClose={() => setPopupClosed(true)} />;
  }

  return <>{children}</>;
};

export default PremiumRoute;
