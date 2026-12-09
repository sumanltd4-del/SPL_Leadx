
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import LoadingScreen from "./LoadingScreen";

export default function ProtectedRoute({
  children,
  requireAdmin = false,
}) {
  const {
    user,
    loading,
    role,
    roleLoading,
    accountStatus,
    accountStatusLoading,
  } = useAuth();

  const location = useLocation();

  // Wait for session and account verification.
  if (
    loading ||
    accountStatusLoading ||
    (requireAdmin && roleLoading)
  ) {
    return (
      <LoadingScreen message="Checking your account..." />
    );
  }

  // User must have an authenticated session.
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  // Fail closed if account status is missing or restricted.
  if (accountStatus !== "active") {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
          accountRestricted: true,
        }}
      />
    );
  }

  // Admin permission must come from the verified user_roles table.
  if (
    requireAdmin &&
    role !== "admin" &&
    role !== "super_admin"
  ) {
    return <Navigate to="/app" replace />;
  }

  return children;
}
