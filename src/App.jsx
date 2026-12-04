
import { Routes, Route, Navigate } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import NotFoundPage from "./pages/NotFoundPage";

import UserLayout from "./layouts/UserLayout";
import AdminLayout from "./layouts/AdminLayout";

function App() {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      {/* User Application */}
      <Route path="/app/*" element={<UserLayout />} />

      {/* Dashboard Redirect */}
      <Route
        path="/dashboard/*"
        element={<Navigate to="/app" replace />}
      />

      {/* Admin / Partner Application */}
      <Route path="/admin/*" element={<AdminLayout />} />

      {/* Other Redirects */}
      <Route path="/home" element={<Navigate to="/app" replace />} />

      {/* 404 Page */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
