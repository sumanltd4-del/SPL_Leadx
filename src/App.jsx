
import { Routes, Route, Navigate } from "react-router-dom";

import LandingPage from "./pages/LandingPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import PartnerLoginPage from "./pages/PartnerLoginPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

import UserLayout from "./layouts/UserLayout.jsx";
import AdminLayout from "./admin/AdminLayout.jsx";

function App() {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Partner / Admin Login */}
      <Route
        path="/partner-login"
        element={<PartnerLoginPage />}
      />

      {/* User Application */}
      <Route path="/app/*" element={<UserLayout />} />

      {/* Super Admin Application */}
      <Route path="/admin/*" element={<AdminLayout />} />

      {/* Redirects */}
      <Route
        path="/home"
        element={<Navigate to="/app" replace />}
      />

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
