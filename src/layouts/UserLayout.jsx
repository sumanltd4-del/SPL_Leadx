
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
  ArrowUpRight,
  ArrowDownToLine,
  ShieldCheck,
  Crown,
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

/* =========================================
   DASHBOARD HOME PAGE
========================================= */

function DashboardPage() {
  const { user } = useAuth();

  const firstName =
    user?.user_metadata?.full_name?.split(" ")[0] ||
    user?.user_metadata?.name?.split(" ")[0] ||
    "Partner";

  const stats = [
    {
      label: "Total Earnings",
      value: "₹0.00",
      icon: Sparkles,
    },
    {
      label: "Completed Tasks",
      value: "0",
      icon: BriefcaseBusiness,
    },
    {
      label: "My Referrals",
      value: "0",
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">

      {/* Premium Liquid Glass Animation */}
      <style>{`
        @keyframes spl-liquid-move {
          0% {
            transform: translateX(-120%) rotate(15deg);
          }
          100% {
            transform: translateX(220%) rotate(15deg);
          }
        }

        @keyframes spl-water-float {
          0%, 100% {
            transform: translateY(0px) scale(1);
          }
          50% {
            transform: translateY(-12px) scale(1.04);
          }
        }

        @keyframes spl-gold-pulse {
          0%, 100% {
            opacity: .25;
          }
          50% {
            opacity: .65;
          }
        }

        .spl-wallet-card {
          isolation: isolate;
          background:
            radial-gradient(ellipse at 10% 0%, rgba(212,175,55,.18), transparent 45%),
            radial-gradient(ellipse at 100% 100%, rgba(255,205,80,.12), transparent 42%),
            linear-gradient(135deg, #17140c 0%, #090909 48%, #1b160b 100%);
          border: 1px solid rgba(218,177,75,.42);
          box-shadow:
            0 15px 45px rgba(0,0,0,.35),
            inset 0 1px 0 rgba(255,255,255,.09),
            0 0 30px rgba(212,175,55,.07);
        }

        .spl-wallet-shine {
          position: absolute;
          inset: -80%;
          width: 55%;
          height: 260%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255,255,255,.035),
            rgba(255,220,140,.15),
            rgba(255,255,255,.035),
            transparent
          );
          transform: rotate(15deg);
          animation: spl-liquid-move 7s ease-in-out infinite;
          pointer-events: none;
        }

        .spl-wallet-orb {
          position: absolute;
          border-radius: 9999px;
          background: rgba(221,180,75,.10);
          filter: blur(2px);
          animation: spl-water-float 5s ease-in-out infinite;
          pointer-events: none;
        }

        .spl-wallet-glow {
          animation: spl-gold-pulse 4s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .spl-wallet-shine,
          .spl-wallet-orb,
          .spl-wallet-glow {
            animation: none !important;
          }
        }
      `}</style>

      {/* 1. WALLET CARD - FIRST SECTION */}
      <NavLink
        to="/app/wallet"
        className="spl-wallet-card relative block overflow-hidden rounded-[28px] p-5 transition duration-300 hover:border-amber-300/70 sm:p-7"
      >
        <div className="spl-wallet-shine" />

        <div className="spl-wallet-orb spl-wallet-glow -right-8 -top-10 h-40 w-40" />
        <div className="spl-wallet-orb -bottom-12 left-1/3 h-32 w-32" />

        <div className="relative z-10">

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-300/30 bg-amber-300/10 text-amber-300 shadow-lg shadow-amber-500/10">
                <Wallet size={22} />
              </div>

              <div>
                <p className="text-sm font-bold tracking-wide text-white">
                  My Wallet
                </p>
                <p className="mt-0.5 text-[10px] font-medium tracking-[0.18em] text-amber-200/60">
                  SPL LEADX WALLET
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1.5">
              <ShieldCheck size={12} className="text-amber-300" />
              <span className="text-[10px] font-semibold text-amber-200">
                Secure
              </span>
            </div>
          </div>

          <div className="mt-8">
            <p className="text-xs font-medium tracking-wide text-amber-100/65">
              AVAILABLE BALANCE
            </p>

            <div className="mt-2 flex items-center gap-2">
              <span className="text-4xl font-black tracking-tight text-white sm:text-5xl">
                ₹0.00
              </span>

              <Sparkles
                size={21}
                className="mt-1 text-amber-300"
              />
            </div>

            <p className="mt-2 text-xs text-white/45">
              Your SPL LEADX earnings at one place
            </p>
          </div>

          <div className="my-6 h-px bg-gradient-to-r from-amber-300/40 via-amber-100/10 to-transparent" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-300/10 text-amber-300">
                <ArrowDownToLine size={17} />
              </div>

              <div>
                <p className="text-xs font-bold text-white">
                  Withdraw
                </p>
                <p className="text-[10px] text-white/40">
                  Manage payouts
                </p>
              </div>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-300/25 bg-amber-300/10 text-amber-300">
              <ArrowUpRight size={17} />
            </div>
          </div>
        </div>
      </NavLink>

      {/* 2. WELCOME SECTION */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-400/15 bg-gradient-to-br from-[#1a160d] via-[#11100d] to-[#090909] p-6 sm:p-8">

        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />

        <div className="relative z-10">

          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
            <Crown size={14} />
            Welcome to SPL LEADX
          </div>

          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            Hello, {firstName}! 👋
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Discover new campaigns, complete eligible tasks and grow your
            earnings with SPL LEADX.
          </p>

          <NavLink
            to="/app/tasks"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-5 py-3 text-sm font-bold text-black shadow-lg shadow-amber-500/10 transition hover:brightness-110"
          >
            Explore Tasks
            <BriefcaseBusiness size={17} />
          </NavLink>

        </div>
      </section>

      {/* 3. OVERVIEW */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">
              Your Overview
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Your activity summary
            </p>
          </div>

          <Sparkles size={19} className="text-amber-300" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

          {stats.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-amber-300/10 bg-gradient-to-br from-[#17140e] to-[#0d0d0d] p-4 transition hover:border-amber-300/30"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/15 bg-amber-300/10 text-amber-300">
                  <Icon size={19} />
                </div>

                <p className="text-xl font-extrabold text-white">
                  {item.value}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {item.label}
                </p>
              </div>
            );
          })}

        </div>
      </section>

      {/* 4. QUICK ACTIONS */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-white">
            Quick Access
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Continue where you left off
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">

          <NavLink
            to="/app/tasks"
            className="group rounded-2xl border border-amber-300/10 bg-[#11100d] p-5 transition hover:border-amber-300/40 hover:bg-[#19150c]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-300/10 text-amber-300">
              <BriefcaseBusiness size={22} />
            </div>

            <div className="mt-4 flex items-center justify-between">
              <h3 className="font-bold text-white">
                Explore Campaigns
              </h3>
              <ArrowUpRight
                size={18}
                className="text-amber-300 transition group-hover:-translate-y-1 group-hover:translate-x-1"
              />
            </div>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Discover available earning opportunities.
            </p>
          </NavLink>

          <NavLink
            to="/app/leads"
            className="group rounded-2xl border border-amber-300/10 bg-[#11100d] p-5 transition hover:border-amber-300/40 hover:bg-[#19150c]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-300/10 text-amber-300">
              <ClipboardList size={22} />
            </div>

            <div className="mt-4 flex items-center justify-between">
              <h3 className="font-bold text-white">
                Track My Leads
              </h3>
              <ArrowUpRight
                size={18}
                className="text-amber-300 transition group-hover:-translate-y-1 group-hover:translate-x-1"
              />
            </div>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Check your submitted lead status and updates.
            </p>
          </NavLink>

        </div>
      </section>

      {/* 5. GET STARTED */}
      <section className="relative overflow-hidden rounded-2xl border border-amber-300/15 bg-[#11100d] p-5">

        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-300/10 blur-3xl" />

        <div className="relative z-10 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/20 bg-amber-300/10 text-amber-300">
            <Sparkles size={20} />
          </div>

          <div>
            <h2 className="font-bold text-white">
              Get Started with SPL LEADX
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              Explore campaigns and check eligibility and terms before
              proceeding. Your actual earnings and task progress will be
              reflected as the backend data becomes available.
            </p>

            <NavLink
              to="/app/tasks"
              className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-amber-300 hover:text-yellow-200"
            >
              View Opportunities
              <ArrowUpRight size={16} />
            </NavLink>
          </div>
        </div>
      </section>

    </div>
  );
}

/* =========================================
   USER APPLICATION LAYOUT
========================================= */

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
    <div className="min-h-screen bg-[#080808] text-white">
      <div className="flex min-h-screen">

        {/* DESKTOP SIDEBAR */}
        <aside className="hidden w-64 shrink-0 border-r border-amber-300/10 bg-[#0b0b0b] p-5 lg:block">

          <NavLink
            to="/app"
            className="mb-10 flex items-center gap-3 px-2"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 text-lg font-black text-black shadow-lg shadow-amber-500/20">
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

            <div className="mb-3 rounded-xl border border-amber-300/10 bg-white/[0.03] p-3">
              <p className="truncate text-sm font-semibold text-white">
                {user?.email || "User Account"}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                SPL LEADX Partner
              </p>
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

        {/* MAIN CONTENT */}
        <div className="min-w-0 flex-1">

          {/* TOP HEADER */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-amber-300/10 bg-[#0b0b0b]/95 px-4 backdrop-blur-xl sm:px-6">

            <div className="flex items-center gap-3">

              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="rounded-lg p-2 text-slate-300 hover:bg-white/5 lg:hidden"
                aria-label="Toggle menu"
              >
                {menuOpen ? <X size={21} /> : <Menu size={21} />}
              </button>

              <div>
                <p className="text-sm font-bold text-white">
                  {currentPage}
                </p>

                <p className="hidden text-[11px] text-slate-500 sm:block">
                  Welcome to your partner dashboard
                </p>
              </div>

            </div>

            <div className="flex items-center gap-3">

              <NavLink
                to="/app/notifications"
                className="relative rounded-xl border border-amber-300/10 bg-white/5 p-2.5 text-slate-300 transition hover:text-amber-300"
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

          {/* MOBILE MENU */}
          {menuOpen && (
            <div
              className="fixed inset-0 z-40 bg-black/70 lg:hidden"
              onClick={() => setMenuOpen(false)}
            >
              <div
                className="h-full w-72 border-r border-amber-300/10 bg-[#0b0b0b] p-5"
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

          {/* PAGE CONTENT */}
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

              <Route
                path="*"
                element={<Navigate to="/app" replace />}
              />
            </Routes>

          </main>

          {/* MOBILE BOTTOM NAVIGATION */}
          <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-amber-300/10 bg-[#0b0b0b]/95 px-1 py-2 backdrop-blur-xl lg:hidden">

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
                      isActive
                        ? "text-amber-300"
                        : "text-slate-500"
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
