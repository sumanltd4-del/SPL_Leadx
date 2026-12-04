
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import LoadingScreen from "./LoadingScreen";

export default function ProtectedRoute({
  children,
  requireAdmin = false,
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Wait until Supabase checks the current session.
  if (loading) {
    return <LoadingScreen message="Checking your account..." />;
  }

  // User must be logged in.
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  // Admin role must come from trusted Supabase app metadata.
  // Never assign admin privileges from public signup form data.
  if (requireAdmin) {
    const role = user.app_metadata?.role;

    if (role !== "admin" && role !== "super_admin") {
      return <Navigate to="/app" replace />;
    }
  }

  return children;
}
