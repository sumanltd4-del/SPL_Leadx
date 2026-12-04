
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
  LogOut,
  Menu,
  X,
  Sparkles,
  ClipboardList,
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
import ReferralPage from "../pages/ReferralPage.jsx";
import TasksPage from "../pages/TasksPage.jsx";
import MyLeadsPage from "../pages/MyLeadsPage.jsx";

const navigation = [
  { label: "Dashboard", path: "/app", icon: LayoutDashboard },
  { label: "Explore Tasks", path: "/app/tasks", icon: BriefcaseBusiness },
  { label: "My Leads", path: "/app/leads", icon: ClipboardList },
  { label: "My Wallet", path: "/app/wallet", icon: Wallet },
  { label: "Referrals", path: "/app/referrals", icon: Users },
  { label: "Notifications", path: "/app/notifications", icon: Bell },
  { label: "Support", path: "/app/support", icon: Headset },
  { label: "My Profile", path: "/app/profile", icon: UserRound },
];

function DashboardPage() {
  const { user } = useAuth();

  const firstName =
    user?.user_metadata?.full_name?.split(" ")[0] ||
    user?.user_metadata?.name?.split(" ")[0] ||
    "Partner";

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#17233d] via-[#101a2e] to-[#111827] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl" />

        <div className="relative z-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
            <Sparkles size={14} />
            Welcome to SPL LEADX
          </div>

          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Hello, {firstName}! 👋
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
            Discover available campaigns, complete eligible tasks and track
            your progress from one place.
          </p>

          <NavLink
            to="/app/tasks"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/10 transition hover:brightness-110"
          >
            Explore Tasks
            <BriefcaseBusiness size={17} />
          </NavLink>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-bold text-white">
          Your Overview
        </h2>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Wallet Balance", value: "₹0.00", icon: Wallet },
            { label: "Total Earnings", value: "₹0.00", icon: Sparkles },
            { label: "Completed Tasks", value: "0", icon: BriefcaseBusiness },
            { label: "Referrals", value: "0", icon: Users },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-[#111c30] p-4"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300">
                  <Icon size={19} />
                </div>

                <p className="text-xl font-bold text-white">
                  {item.value}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  {item.label}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <NavLink
          to="/app/tasks"
          className="rounded-2xl border border-white/10 bg-[#111c30] p-5 transition hover:border-amber-400/30"
        >
          <BriefcaseBusiness className="text-amber-300" size={22} />
          <h3 className="mt-3 font-bold text-white">Explore Campaigns</h3>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Discover available earning opportunities.
          </p>
        </NavLink>

        <NavLink
          to="/app/leads"
          className="rounded-2xl border border-white/10 bg-[#111c30] p-5 transition hover:border-blue-400/30"
        >
          <ClipboardList className="text-blue-300" size={22} />
          <h3 className="mt-3 font-bold text-white">Track My Leads</h3>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Check your submitted lead status and updates.
          </p>
        </NavLink>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#111c30] p-5">
        <h2 className="font-bold text-white">Get started</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Explore campaigns and check their eligibility and terms before
          proceeding. Your real earnings and task status will appear here
          after the backend is connected.
        </p>
      </section>
    </div>
  );
}

function UserLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = React.useState(false);

  const currentPage =
    navigation.find(
      (item) =>
        item.path === location.pathname ||
        (item.path !== "/app" && location.pathname.startsWith(item.path))
    )?.label || "Dashboard";

  const NavItems = ({ mobile = false }) => (
    <nav className="space-y-1">
      {navigation.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/app"}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                isActive
                  ? "border border-amber-400/20 bg-amber-400/10 text-amber-300"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              } ${mobile ? "w-full" : ""}`
            }
          >
            <Icon size={19} />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#080f1d] text-white">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#0b1424] p-5 lg:block">
          <NavLink to="/app" className="mb-10 flex items-center gap-3 px-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 text-lg font-black text-slate-950 shadow-lg shadow-amber-500/20">
              S
            </div>

            <div>
              <p className="text-lg font-black tracking-wide text-white">
                SPL <span className="text-amber-400">LEADX</span>
              </p>
              <p className="text-[10px] tracking-[0.2em] text-slate-500">
                PARTNER PLATFORM
              </p>
            </div>
          </NavLink>

          <p className="mb-3 px-4 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Main Menu
          </p>

          <NavItems />

          <div className="mt-8">
            <div className="mb-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <p className="truncate text-sm font-semibold text-white">
                {user?.email || "User Account"}
              </p>
              <p className="mt-1 text-xs text-slate-500">SPL LEADX Partner</p>
            </div>

            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-400 transition hover:bg-red-500/10"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#0b1424]/95 px-4 backdrop-blur-xl sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="rounded-lg p-2 text-slate-300 hover:bg-white/5 lg:hidden"
                aria-label="Toggle menu"
              >
                {menuOpen ? <X size={21} /> : <Menu size={21} />}
              </button>

              <div>
                <p className="text-sm font-bold text-white">{currentPage}</p>
                <p className="hidden text-[11px] text-slate-500 sm:block">
                  Welcome to your partner dashboard
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <NavLink
                to="/app/notifications"
                className="relative rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-300 transition hover:text-amber-300"
                aria-label="Notifications"
              >
                <Bell size={19} />
              </NavLink>

              <NavLink
                to="/app/profile"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-400/30 bg-amber-400/10 font-bold text-amber-300"
                aria-label="Profile"
              >
                {(user?.user_metadata?.full_name || user?.email || "U")
                  .charAt(0)
                  .toUpperCase()}
              </NavLink>
            </div>
          </header>

          {menuOpen && (
            <div
              className="fixed inset-0 z-40 bg-black/60 lg:hidden"
              onClick={() => setMenuOpen(false)}
            >
              <div
                className="h-full w-72 border-r border-white/10 bg-[#0b1424] p-5"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="mb-8 flex items-center justify-between">
                  <p className="font-black tracking-wide">
                    SPL <span className="text-amber-400">LEADX</span>
                  </p>

                  <button
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-white/5"
                    aria-label="Close menu"
                  >
                    <X size={20} />
                  </button>
                </div>

                <NavItems mobile />

                <button
                  onClick={logout}
                  className="mt-8 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-400 hover:bg-red-500/10"
                >
                  <LogOut size={18} />
                  Logout
                </button>
              </div>
            </div>
          )}

          <main className="mx-auto max-w-7xl px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:pb-8">
            <Routes>
              <Route index element={<DashboardPage />} />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="leads" element={<MyLeadsPage />} />
              <Route path="wallet" element={<WalletPage />} />
              <Route path="referrals" element={<ReferralPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="support" element={<SupportPage />} />

              <Route path="profile" element={<ProfilePage />} />
              <Route path="profile/personal" element={<PersonalInformationPage />} />
              <Route path="profile/bank" element={<BankDetailsPage />} />
              <Route path="profile/kyc" element={<KYCPage />} />
              <Route path="profile/security" element={<SecurityPage />} />
              <Route path="profile/legal" element={<LegalPage />} />

              <Route path="*" element={<Navigate to="/app" replace />} />
            </Routes>
          </main>

          <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-white/10 bg-[#0b1424]/95 px-1 py-2 backdrop-blur-xl lg:hidden">
            {[
              { label: "Home", path: "/app", icon: LayoutDashboard },
              { label: "Tasks", path: "/app/tasks", icon: BriefcaseBusiness },
              { label: "Wallet", path: "/app/wallet", icon: Wallet },
              { label: "Referrals", path: "/app/referrals", icon: Users },
              { label: "Profile", path: "/app/profile", icon: UserRound },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/app"}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] font-medium transition ${
                      isActive ? "text-amber-300" : "text-slate-500"
                    }`
                  }
                >
                  <Icon size={20} />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}

export default UserLayout;
