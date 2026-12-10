import { Navigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import BuntyStatus from "@/components/BuntyStatus";

interface PrivateRouteProps {
  children: React.ReactNode;
}

const PrivateRoute = ({ children }: PrivateRouteProps) => {
  const { isSignedIn, isLoaded } = useUser();

  if (!isLoaded) {
    return (
      <BuntyStatus
        state="loading"
        title="Checking your sign-in"
        description="Bunty is making sure this is your space."
        className="min-h-screen bg-[var(--color-paper)]"
      />
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default PrivateRoute;
