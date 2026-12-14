
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ConnectionProblem, FullPageLoader } from "./FullPageMessage";

export function RequireAuth({ children, mode }) {
  const { status, profile, bootError, retry } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageLoader />;

  if (status === "error") {
    return <ConnectionProblem message={bootError} onRetry={retry} />;
  }

  if (status !== "authenticated") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (mode === "onboarding") {
    return profile?.is_complete
      ? <Navigate to="/dashboard" replace />
      : children;
  }

  if (!profile?.is_complete) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
}

export function PublicOnly({ children }) {
  const { status, bootError, retry } = useAuth();

  if (status === "loading") return <FullPageLoader />;

  if (status === "error") {
    return <ConnectionProblem message={bootError} onRetry={retry} />;
  }

  if (status === "authenticated") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
