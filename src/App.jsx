import { lazy, Suspense } from "react";

import { Routes, Route, Navigate, Outlet } from "react-router-dom";

import { useAuth } from "./context/AuthContext";
import { useStaffAccess } from "./hooks/useStaffAccess";

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import PartnerLoginPage from "./pages/PartnerLoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";

import LegalCenterPage from "./pages/LegalCenterPage";
import VerifyPartnerCardPage from "./pages/VerifyPartnerCardPage";
import PolicyDetailPage from "./pages/PolicyDetailPage";
import SecurityAccountPage from "./pages/SecurityAccountPage";
import SecuritySessionsPrivacyPage from "./pages/SecuritySessionsPrivacyPage";
import DeleteAccountPage from "./pages/DeleteAccountPage";
import PersonalInfoChangesPage from "./pages/PersonalInfoChangesPage";
import NotFoundPage from "./pages/NotFoundPage";

import AdminPersonalInfoRequests from "./components/AdminPersonalInfoRequests";

const UserLayout = lazy(() => import("./layouts/UserLayout"));
const AdminLayout = lazy(() => import("./layouts/AdminLayout"));
const StaffWorkspacePage = lazy(() => import("./pages/admin/StaffWorkspacePage"));

function ProtectedUserRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div role="status" className="flex min-h-screen items-center justify-center bg-[#040914] text-sm text-white/70">
        Checking your session…
      </div>
    );
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

function ProtectedAdminRoute({ children }) {
  const { user, loading, roleLoading, isAdmin } = useAuth();
  const { access, error: accessError } = useStaffAccess();

  if (loading || roleLoading || (user && !isAdmin && !access && !accessError)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#040914] text-white">
        <div className="text-center">
          <div className="h-9 w-9 mx-auto mb-4 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
          <p className="text-sm text-white/60">
            Verifying admin access...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/partner-login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to={access?.role === "staff" ? "/staff" : "/app"} replace />;
  }

  if (children) {
    return children;
  }

  return <Outlet />;
}

export function App() {
  return (
    <Suspense fallback={<div role="status" className="min-h-screen bg-[#080f19] p-6 text-slate-200">Loading workspace…</div>}>
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<LandingPage />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-partner" element={<VerifyPartnerCardPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/partner-login" element={<PartnerLoginPage />} />

      {/* Password Recovery */}
      <Route
        path="/forgot-password"
        element={<ForgotPasswordPage />}
      />
      <Route
        path="/reset-password"
        element={<ResetPasswordPage />}
      />

      {/* Legal & Policies Center */}
      <Route path="/legal" element={<LegalCenterPage />} />
      <Route path="/legal/:slug" element={<PolicyDetailPage />} />
      <Route path="/app/legal" element={<LegalCenterPage />} />
      <Route path="/app/legal/:slug" element={<PolicyDetailPage />} />

      <Route element={<ProtectedUserRoute />}>
        {/* Profile Personal Info */}
        <Route
          path="/app/profile/personal"
          element={<PersonalInfoChangesPage />}
        />

        {/* Security & Personal Information */}
        <Route
          path="/security"
          element={<Navigate to="/app/security" replace />}
        />

        <Route
          path="/app/security"
          element={<SecurityAccountPage />}
        />

        <Route
          path="/app/security/personal-info"
          element={<PersonalInfoChangesPage />}
        />

        <Route
          path="/app/security/sessions"
          element={
            <SecuritySessionsPrivacyPage initialSection="sessions" />
          }
        />

        <Route
          path="/app/security/alerts"
          element={
            <SecuritySessionsPrivacyPage initialSection="alerts" />
          }
        />

        <Route
          path="/app/security/privacy"
          element={
            <SecuritySessionsPrivacyPage initialSection="privacy" />
          }
        />

        <Route
          path="/app/security/delete-account"
          element={<DeleteAccountPage />}
        />

        <Route path="/staff" element={<StaffWorkspacePage />} />
        {/* User App Shell */}
        <Route path="/app/*" element={<UserLayout />} />
      </Route>

      {/* Dedicated Admin Personal Info Requests */}
      <Route
        path="/admin/personal-info-requests"
        element={
          <ProtectedAdminRoute>
            <div className="min-h-screen bg-[#040914] p-4 sm:p-6">
              <div className="mx-auto max-w-6xl">
                <AdminPersonalInfoRequests />
              </div>
            </div>
          </ProtectedAdminRoute>
        }
      />

      {/* Main Admin Shell */}
      <Route element={<ProtectedAdminRoute />}>
        <Route path="/admin/*" element={<AdminLayout />} />
      </Route>

      {/* Legacy Redirects */}
      <Route
        path="/dashboard/*"
        element={<Navigate to="/app" replace />}
      />

      <Route
        path="/home"
        element={<Navigate to="/app" replace />}
      />

      {/* Not Found */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
  );
}

export default App;
