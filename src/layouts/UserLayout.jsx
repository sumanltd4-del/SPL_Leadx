
import React from "react";
import {
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
} from "react-router-dom";

import {
  LayoutDashboard,
  BriefcaseBusiness,
  Wallet,
  Users,
  UserRound,
  Bell,
  Headset,
  Menu,
  X,
  LogOut,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";

import ProfilePage from "../pages/ProfilePage.jsx";
import PersonalInformationPage from "../pages/PersonalInformationPage.jsx";
import BankDetailsPage from "../pages/BankDetailsPage.jsx";
import KYCPage from "../pages/KYCPage.jsx";
import SecurityPage from "../pages/SecurityPage.jsx";
import LegalPage from "../pages/LegalPage.jsx";
import NotificationsPage from "../pages/NotificationsPage.jsx";
import SupportPage from "../pages/SupportPage.jsx";
import WalletPage from "../pages/WalletPage.jsx";

const navigation = [
  {
    label: "Dashboard",
    path: "/app",
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: "Explore Tasks",
    path: "/app/tasks",
    icon: BriefcaseBusiness,
  },
  {
    label: "My Wallet",
    path: "/app/wallet",
    icon: Wallet,
  },
  {
    label: "Referrals",
    path: "/app/referrals",
    icon: Users,
  },
  {
    label: "Notifications",
    path: "/app/notifications",
    icon: Bell,
  },
  {
    label: "Support",
    path: "/app/support",
    icon: Headset,
  },
  {
    label: "My Profile",
    path: "/app/profile",
    icon: UserRound,
  },
];

function PlaceholderPage({ title, description }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-8 text-center text-white">
      <h1 className="text-2xl font-bold">{title}</h1>

      <p className="mt-3 text-sm text-slate-400">
        {description}
      </p>

      <p className="mt-5 text-xs text-amber-300">
        This section is being prepared.
      </p>
    </div>
  );
}

function DashboardPage() {
  return (
    <div className="space-y-6 text-white">
      <div className="rounded-3xl border border-amber-400/20 bg-gradient-to-br from-[#1d2b45] to-[#101323] p-6 sm:p-8">
        <p className="text-sm text-amber-300">
          Welcome to SPL LEADX
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Your earning journey starts here.
        </h1>

        <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
          Explore available campaigns, complete eligible tasks and
          track your rewards from one place.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          ["Available Tasks", "Explore campaigns and offers"],
          ["Wallet Balance", "Track your earnings"],
          ["Referral Rewards", "Invite friends and earn rewards"],
        ].map(([title, description]) => (
          <div
            key={title}
            className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"
          >
            <p className="font-semibold">{title}</p>

            <p className="mt-2 text-sm text-slate-400">
              {description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function UserLayout() {
  const { user, logout } = useAuth();

  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const currentPage =
    navigation.find((item) =>
      item.end
        ? location.pathname === item.path
        : location.pathname.startsWith(item.path)
    )?.label || "SPL LEADX";

  const handleLogout = async () => {
    try {
      await logout();
      window.location.href = "/login";
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const NavItems = ({ mobile = false }) => (
    <nav className="space-y-1">
      {navigation.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            onClick={() => {
              if (mobile) setSidebarOpen(false);
            }}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-300 ${
                isActive
                  ? "border border-amber-400/20 bg-amber-400/10 text-amber-300"
                  : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
              }`
            }
          >
            <Icon size={19} />

            <span>{item.label}</span>

            <ChevronRight
              size={15}
              className="ml-auto opacity-40"
            />
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#080d18]">

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/10 bg-[#0c1424] p-5 transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-wide text-white">
              SPL <span className="text-amber-400">LEADX</span>
            </h2>

            <p className="mt-1 text-[10px] tracking-[0.25em] text-slate-500">
              PARTNER EARNING PLATFORM
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-slate-400 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Main Menu
        </p>

        <NavItems mobile />

        {/* Sidebar User Profile */}
        <div className="mt-auto border-t border-white/10 pt-5">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/[0.04] p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400/10 text-amber-300">
              <UserRound size={20} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {user?.user_metadata?.full_name || "SPL LEADX User"}
              </p>

              <p className="truncate text-xs text-slate-500">
                {user?.email || "User account"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-300 transition hover:bg-red-400/10"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-h-screen lg:pl-72">

        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#080d18]/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-white/10 p-2 text-white lg:hidden"
            >
              <Menu size={20} />
            </button>

            <div>
              <p className="text-sm font-semibold text-white">
                {currentPage}
              </p>

              <p className="hidden text-[11px] text-slate-500 sm:block">
                Welcome to your SPL LEADX dashboard
              </p>
            </div>
          </div>

          <NavLink
            to="/app/notifications"
            aria-label="Notifications"
            className="relative rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-slate-300 transition hover:border-amber-400/30 hover:text-amber-300"
          >
            <Bell size={19} />
          </NavLink>
        </header>

        {/* Page Routes */}
        <main className="mx-auto max-w-[1600px] p-4 pb-24 sm:p-6 lg:p-8">
          <Routes>
            <Route
              index
              element={<DashboardPage />}
            />

            <Route
              path="tasks"
              element={
                <PlaceholderPage
                  title="Explore Tasks"
                  description="Campaigns and available offers will appear here."
                />
              }
            />

            <Route
              path="wallet"
              element={<WalletPage />}
            />

            <Route
              path="referrals"
              element={
                <PlaceholderPage
                  title="Referral Program"
                  description="Invite friends and track referral rewards here."
                />
              }
            />

            <Route
              path="notifications"
              element={<NotificationsPage />}
            />

            <Route
              path="support"
              element={<SupportPage />}
            />

            <Route
              path="profile"
              element={<ProfilePage />}
            />

            <Route
              path="profile/personal"
              element={<PersonalInformationPage />}
            />

            <Route
              path="profile/bank"
              element={<BankDetailsPage />}
            />

            <Route
              path="profile/kyc"
              element={<KYCPage />}
            />

            <Route
              path="profile/security"
              element={<SecurityPage />}
            />

            <Route
              path="profile/legal"
              element={<LegalPage />}
            />

            <Route
              path="*"
              element={<Navigate to="/app" replace />}
            />
          </Routes>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-white/10 bg-[#0c1424]/95 px-1 py-2 backdrop-blur-xl lg:hidden">
        {navigation
          .filter((item) =>
            [
              "/app",
              "/app/tasks",
              "/app/wallet",
              "/app/referrals",
              "/app/profile",
            ].includes(item.path)
          )
          .map((item) => {
            const Icon = item.icon;

            const label =
              item.label === "Dashboard"
                ? "Home"
                : item.label === "Explore Tasks"
                ? "Tasks"
                : item.label === "My Wallet"
                ? "Wallet"
                : item.label === "Referrals"
                ? "Refer"
                : "Profile";

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-1 text-[10px] transition ${
                    isActive
                      ? "text-amber-300"
                      : "text-slate-500"
                  }`
                }
              >
                <Icon size={20} />
                {label}
              </NavLink>
            );
          })}
      </nav>
    </div>
  );
}
