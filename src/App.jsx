import { Routes, Route, Navigate } from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import PartnerLoginPage from "./pages/PartnerLoginPage";
import TermsPage from "./pages/TermsPage";
import PrivacyPage from "./pages/PrivacyPage";
import NotFoundPage from "./pages/NotFoundPage";

import UserLayout from "./layouts/UserLayout";
import AdminLayout from "./layouts/AdminLayout";

function ProtectedAdminRoute() {
  const { user, loading, roleLoading, isAdmin } = useAuth();

  if (loading || roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black text-white">
        <div className="text-center">
          <div className="h-9 w-9 mx-auto mb-4 rounded-full border-2 border-yellow-400 border-t-transparent animate-spin" />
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
    return <Navigate to="/app" replace />;
  }

  return <AdminLayout />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      {/* Dedicated A-to-Z Legal Screens */}
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/app/terms" element={<TermsPage />} />
      <Route path="/app/privacy" element={<PrivacyPage />} />

      <Route
        path="/partner-login"
        element={<PartnerLoginPage />}
      />

      {/* Direct convenience redirects if /legal or /security is visited outside /app */}
      <Route
        path="/legal"
        element={<Navigate to="/app/legal" replace />}
      />
      <Route
        path="/security"
        element={<Navigate to="/app/security" replace />}
      />

      <Route path="/app/*" element={<UserLayout />} />

      <Route
        path="/admin/*"
        element={<ProtectedAdminRoute />}
      />

      <Route
        path="/dashboard/*"
        element={<Navigate to="/app" replace />}
      />

      <Route
        path="/home"
        element={<Navigate to="/app" replace />}
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
