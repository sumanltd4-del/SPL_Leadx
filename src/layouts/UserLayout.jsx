
import React from "react";
import { Routes, Route, Navigate, NavLink, useLocation } from "react-router-dom";
import {
  Home,
  BriefcaseBusiness,
  Wallet,
  Users,
  UserRound,
  Bell,
  Headset,
  Menu,
  X,
} from "lucide-react";

import ProfilePage from "../pages/ProfilePage.jsx";
import PersonalInformationPage from "../pages/PersonalInformationPage.jsx";
import BankDetailsPage from "../pages/BankDetailsPage.jsx";
import KYCPage from "../pages/KYCPage.jsx";
import SecurityPage from "../pages/SecurityPage.jsx";
import LegalPage from "../pages/LegalPage.jsx";

function PlaceholderPage({ title, description }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
      <h2 className="text-2xl font-bold text-white">{title}</h2>
      <p className="mt-2 text-sm text-slate-400">{description}</p>
      <p className="mt-5 text-xs text-amber-300">
        This section is being prepared.
      </p>
    </div>
  );
}

const navigation = [
  { label: "Home", path: "/app", icon: Home },
  { label: "Tasks", path: "/app/tasks", icon: BriefcaseBusiness },
  { label: "Wallet", path: "/app/wallet", icon: Wallet },
  { label: "Referrals", path: "/app/referrals", icon: Users },
  { label: "Profile", path: "/app/profile", icon: UserRound },
];

export default function UserLayout() {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = React.useState(false);

  const pageNames = {
    "/app": "Dashboard",
    "/app/profile": "My Profile",
    "/app/profile/personal": "Personal Information",
    "/app/profile/bank": "Bank Accounts",
    "/app/profile/kyc": "KYC Verification",
    "/app/profile/security": "Security & Account",
    "/app/profile/legal": "Legal & Policies",
  };

  const currentPage =
    pageNames[location.pathname] ||
    location.pathname.split("/").pop().replaceAll("-", " ");

  return (
    <div className="min-h-screen bg-[#080d19] text-white">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080d19]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-xl border border-white/10 p-2 lg:hidden"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            <div>
              <h1 className="text-lg font-black tracking-wide">
                SPL <span className="text-amber-400">LEADX</span>
              </h1>
              <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">
                Partner earning platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm capitalize text-slate-400 sm:block">
              {currentPage}
            </span>
            <NavLink
              to="/app/notifications"
              className="rounded-xl border border-white/10 p-2 text-slate-300 hover:text-amber-300"
              aria-label="Notifications"
            >
              <Bell size={19} />
            </NavLink>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside
          className={`fixed inset-y-0 left-0 z-30 w-64 border-r border-white/10 bg-[#0b1220] p-4 pt-24 transition-transform lg:sticky lg:top-[73px] lg:h-[calc(100vh-73px)] lg:translate-x-0 lg:pt-6 ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/app"}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                      isActive
                        ? "border border-amber-400/20 bg-amber-400/10 text-amber-300"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`
                  }
                >
                  <Icon size={19} />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="absolute bottom-6 left-4 right-4">
            <NavLink
              to="/app/support"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-slate-300"
            >
              <Headset size={19} className="text-amber-400" />
              Help & Support
            </NavLink>
          </div>
        </aside>

        {menuOpen && (
          <button
            className="fixed inset-0 z-20 bg-black/60 lg:hidden"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          />
        )}

        <main className="min-w-0 flex-1 px-4 py-6 pb-28 lg:px-8">
          <Routes>
            <Route
              index
              element={
                <PlaceholderPage
                  title="Welcome to SPL LEADX"
                  description="Your earning dashboard and latest activities will appear here."
                />
              }
            />

            <Route
              path="tasks"
              element={
                <PlaceholderPage
                  title="Explore Tasks"
                  description="Discover available campaigns and earning opportunities."
                />
              }
            />

            <Route
              path="wallet"
              element={
                <PlaceholderPage
                  title="My Wallet"
                  description="Your balance, transactions and withdrawals will appear here."
                />
              }
            />

            <Route
              path="referrals"
              element={
                <PlaceholderPage
                  title="Refer & Earn"
                  description="Invite friends and track your referral rewards."
                />
              }
            />

            <Route
              path="notifications"
              element={
                <PlaceholderPage
                  title="Notifications"
                  description="Your important account updates will appear here."
                />
              }
            />

            <Route
              path="support"
              element={
                <PlaceholderPage
                  title="Help & Support"
                  description="Get assistance from the SPL LEADX support team."
                />
              }
            />

            <Route path="profile" element={<ProfilePage />} />
            <Route path="profile/personal" element={<PersonalInformationPage />} />
            <Route path="profile/bank" element={<BankDetailsPage />} />
            <Route path="profile/kyc" element={<KYCPage />} />
            <Route path="profile/security" element={<SecurityPage />} />
            <Route path="profile/legal" element={<LegalPage />} />

            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </main>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#0b1220]/95 px-2 py-2 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/app"}
                className={({ isActive }) =>
                  `flex min-w-0 flex-col items-center gap-1 rounded-xl px-3 py-2 text-[10px] ${
                    isActive ? "text-amber-300" : "text-slate-500"
                  }`
                }
              >
                <Icon size={20} />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
