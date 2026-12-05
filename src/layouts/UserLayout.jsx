
import React, { useState } from "react";
import {
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
} from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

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
  Zap,
  TrendingUp,
  CircleHelp,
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

const mobileNavigation = [
  { label: "Home", path: "/app", icon: LayoutDashboard },
  { label: "Tasks", path: "/app/tasks", icon: BriefcaseBusiness },
  { label: "Wallet", path: "/app/wallet", icon: Wallet },
  { label: "Referrals", path: "/app/referrals", icon: Users },
  { label: "Profile", path: "/app/profile", icon: UserRound },
];

/* =========================================
   SHARED ANIMATION SETTINGS
========================================= */

const pageVariants = {
  initial: {
    opacity: 0,
    y: 12,
  },
  animate: {
    opacity: 1,
    y: 0,
  },
  exit: {
    opacity: 0,
    y: -8,
  },
};

const pageTransition = {
  duration: 0.28,
  ease: "easeOut",
};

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
      icon: TrendingUp,
      color: "green",
      description: "Your earned rewards",
    },
    {
      label: "Completed Tasks",
      value: "0",
      icon: BriefcaseBusiness,
      color: "blue",
      description: "Successfully completed",
    },
    {
      label: "My Referrals",
      value: "0",
      icon: Users,
      color: "purple",
      description: "People you invited",
    },
  ];

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      transition={pageTransition}
      className="space-y-6"
    >
      <style>{`
        @keyframes spl-float {
          0%, 100% { transform: translateY(0) translateX(0); }
          50% { transform: translateY(-13px) translateX(5px); }
        }

        @keyframes spl-pulse {
          0%, 100% { opacity: .35; transform: scale(.95); }
          50% { opacity: .8; transform: scale(1.08); }
        }

        @keyframes spl-shine {
          0% { transform: translateX(-150%) rotate(18deg); }
          100% { transform: translateX(250%) rotate(18deg); }
        }

        @keyframes spl-ring {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @keyframes spl-particle {
          0%, 100% { transform: translateY(0); opacity: .25; }
          50% { transform: translateY(-18px); opacity: .8; }
        }

        .spl-dashboard-card {
          background: linear-gradient(
            145deg,
            rgba(17, 35, 55, .92),
            rgba(7, 15, 27, .96)
          );
          border: 1px solid rgba(59, 130, 246, .18);
          box-shadow:
            inset 0 1px 0 rgba(255,255,255,.045),
            0 15px 40px rgba(0,0,0,.2);
          backdrop-filter: blur(18px);
        }

        .spl-wallet-card {
          isolation: isolate;
          background:
            radial-gradient(
              ellipse at 10% 0%,
              rgba(0, 190, 255, .22),
              transparent 48%
            ),
            radial-gradient(
              ellipse at 100% 100%,
              rgba(34, 197, 94, .17),
              transparent 45%
            ),
            linear-gradient(
              135deg,
              #102b43 0%,
              #081525 48%,
              #071c1b 100%
            );
          border: 1px solid rgba(56, 189, 248, .32);
          box-shadow:
            0 18px 50px rgba(0,0,0,.3),
            0 0 35px rgba(14,165,233,.08),
            inset 0 1px 0 rgba(255,255,255,.1);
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
            rgba(125,211,252,.16),
            rgba(255,255,255,.035),
            transparent
          );
          transform: rotate(18deg);
          animation: spl-shine 8s ease-in-out infinite;
          pointer-events: none;
        }

        .spl-float {
          animation: spl-float 6s ease-in-out infinite;
        }

        .spl-pulse {
          animation: spl-pulse 4s ease-in-out infinite;
        }

        .spl-ring {
          animation: spl-ring 18s linear infinite;
        }

        .spl-particle {
          animation: spl-particle 5s ease-in-out infinite;
        }

        .spl-neon-button {
          background: linear-gradient(110deg, #16a34a, #4ade80);
          color: #04130b;
          box-shadow: 0 8px 25px rgba(34,197,94,.18);
          transition: all .25s ease;
        }

        .spl-neon-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 32px rgba(34,197,94,.3);
          filter: brightness(1.08);
        }

        .spl-blue-button {
          border: 1px solid rgba(56,189,248,.3);
          background: rgba(14,165,233,.09);
          color: #7dd3fc;
          transition: all .25s ease;
        }

        .spl-blue-button:hover {
          background: rgba(14,165,233,.17);
          border-color: rgba(56,189,248,.55);
        }

        @media (prefers-reduced-motion: reduce) {
          .spl-wallet-shine,
          .spl-float,
          .spl-pulse,
          .spl-ring,
          .spl-particle {
            animation: none !important;
          }
        }
      `}</style>

      {/* BACKGROUND PARTICLES */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="spl-particle absolute left-[12%] top-24 h-1 w-1 rounded-full bg-sky-300" />
        <div className="spl-particle absolute right-[16%] top-40 h-1.5 w-1.5 rounded-full bg-green-300" />
        <div className="spl-particle absolute left-[70%] top-[55%] h-1 w-1 rounded-full bg-blue-300" />
        <div className="spl-particle absolute left-[25%] top-[75%] h-1.5 w-1.5 rounded-full bg-emerald-300" />
      </div>

      {/* WALLET HERO */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
      >
        <NavLink
          to="/app/wallet"
          className="spl-wallet-card relative block overflow-hidden rounded-[28px] p-5 transition duration-300 hover:border-sky-300/60 sm:p-7"
        >
          <div className="spl-wallet-shine" />

          <div className="spl-float pointer-events-none absolute -right-8 -top-10 h-44 w-44 rounded-full bg-sky-400/10 blur-3xl" />
          <div className="spl-pulse pointer-events-none absolute -bottom-12 left-1/3 h-36 w-36 rounded-full bg-green-400/10 blur-3xl" />

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-300/25 bg-sky-300/10 text-sky-300 shadow-lg shadow-sky-500/10">
                  <Wallet size={23} />
                </div>

                <div>
                  <p className="text-sm font-bold tracking-wide text-white">
                    My Wallet
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold tracking-[0.2em] text-sky-200/60">
                    SPL LEADX WALLET
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-full border border-green-400/20 bg-green-400/10 px-3 py-1.5">
                <ShieldCheck size={13} className="text-green-300" />
                <span className="text-[10px] font-bold text-green-200">
                  Secure Wallet
                </span>
              </div>
            </div>

            <div className="mt-8">
              <p className="text-xs font-semibold tracking-[0.14em] text-sky-100/60">
                AVAILABLE BALANCE
              </p>

              <div className="mt-2 flex items-center gap-2">
                <span className="text-4xl font-black tracking-tight text-white sm:text-5xl">
                  ₹0.00
                </span>
                <Sparkles size={21} className="mt-1 text-green-300" />
              </div>

              <p className="mt-2 text-xs text-white/45">
                Your SPL LEADX earnings in one place
              </p>
            </div>

            <div className="my-6 h-px bg-gradient-to-r from-sky-300/40 via-green-300/15 to-transparent" />

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-400/10 text-green-300">
                  <ArrowDownToLine size={18} />
                </div>

                <div>
                  <p className="text-xs font-bold text-white">Withdraw</p>
                  <p className="text-[10px] text-white/45">
                    Manage your payouts
                  </p>
                </div>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-green-300/25 bg-green-300/10 text-green-300">
                <ArrowUpRight size={18} />
              </div>
            </div>
          </div>
        </NavLink>
      </motion.div>

      {/* WELCOME BANNER */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.55 }}
        className="relative overflow-hidden rounded-[28px] border border-blue-400/20 bg-gradient-to-br from-[#102b48] via-[#0b1b30] to-[#071b1a] p-6 sm:p-8"
      >
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-blue-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 right-20 h-52 w-52 rounded-full bg-green-400/10 blur-3xl" />

        <div className="spl-ring pointer-events-none absolute -right-8 top-5 h-40 w-40 rounded-full border border-dashed border-sky-300/15 sm:right-8 sm:h-52 sm:w-52" />

        <div className="relative z-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-green-400/20 bg-green-400/10 px-3 py-1.5 text-xs font-bold text-green-300">
            <Crown size={14} />
            Welcome to SPL LEADX
          </div>

          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            Hello, {firstName}! 👋
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300/70">
            Discover new campaigns, complete eligible tasks and grow your
            earnings with SPL LEADX.
          </p>

          <NavLink
            to="/app/tasks"
            className="spl-neon-button mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold"
          >
            Explore Tasks
            <BriefcaseBusiness size={17} />
          </NavLink>
        </div>

        <div className="spl-float pointer-events-none absolute bottom-7 right-8 hidden h-16 w-16 items-center justify-center rounded-2xl border border-sky-300/20 bg-sky-300/10 text-sky-200 sm:flex">
          <Zap size={30} />
        </div>
      </motion.section>

      {/* OVERVIEW */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Your Overview
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Your activity summary
            </p>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-400/10 text-sky-300">
            <Sparkles size={18} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {stats.map((item, index) => {
            const Icon = item.icon;

            const colorStyles = {
              green: {
                icon: "border-green-400/20 bg-green-400/10 text-green-300",
                glow: "hover:border-green-400/35",
              },
              blue: {
                icon: "border-sky-400/20 bg-sky-400/10 text-sky-300",
                glow: "hover:border-sky-400/35",
              },
              purple: {
                icon: "border-violet-400/20 bg-violet-400/10 text-violet-300",
                glow: "hover:border-violet-400/35",
              },
            };

            const style = colorStyles[item.color];

            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 + index * 0.08 }}
                whileHover={{ y: -4 }}
                className={`spl-dashboard-card rounded-2xl p-4 transition ${style.glow}`}
              >
                <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl border ${style.icon}`}>
                  <Icon size={19} />
                </div>

                <p className="text-xl font-black text-white">
                  {item.value}
                </p>

                <p className="mt-1 text-xs font-semibold text-slate-300">
                  {item.label}
                </p>

                <p className="mt-1 text-[10px] text-slate-500">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* QUICK ACCESS */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-extrabold text-white">
            Quick Access
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Your important shortcuts
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <NavLink
            to="/app/tasks"
            className="spl-dashboard-card group rounded-2xl p-5 transition hover:-translate-y-1 hover:border-green-400/35"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-green-400/20 bg-green-400/10 text-green-300">
              <BriefcaseBusiness size={22} />
            </div>

            <div className="mt-4 flex items-center justify-between">
              <h3 className="font-bold text-white">
                Explore Campaigns
              </h3>
              <ArrowUpRight
                size={18}
                className="text-green-300 transition group-hover:-translate-y-1 group-hover:translate-x-1"
              />
            </div>

            <p className="mt-1 text-xs leading-5 text-slate-400">
              Discover available earning opportunities.
            </p>
          </NavLink>

          <NavLink
            to="/app/leads"
            className="spl-dashboard-card group rounded-2xl p-5 transition hover:-translate-y-1 hover:border-sky-400/35"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
              <ClipboardList size={22} />
            </div>

            <div className="mt-4 flex items-center justify-between">
              <h3 className="font-bold text-white">
                Track My Leads
              </h3>
              <ArrowUpRight
                size={18}
                className="text-sky-300 transition group-hover:-translate-y-1 group-hover:translate-x-1"
              />
            </div>

            <p className="mt-1 text-xs leading-5 text-slate-400">
              Check your submitted lead status and updates.
            </p>
          </NavLink>
        </div>
      </section>

      {/* GET STARTED */}
      <section className="spl-dashboard-card relative overflow-hidden rounded-2xl p-5">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-green-400/10 blur-3xl" />

        <div className="relative z-10 flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-green-400/20 bg-green-400/10 text-green-300">
            <Sparkles size={20} />
          </div>

          <div className="min-w-0">
            <h2 className="font-bold text-white">
              Get Started with SPL LEADX
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              Explore campaigns and check eligibility and terms before
              proceeding. Your actual earnings and task progress will be
              reflected when supported by your account data.
            </p>

            <NavLink
              to="/app/tasks"
              className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-green-300 transition hover:text-green-200"
            >
              View Opportunities
              <ArrowUpRight size={16} />
            </NavLink>
          </div>
        </div>
      </section>

      {/* SUPPORT SHORTCUT */}
      <NavLink
        to="/app/support"
        className="flex items-center justify-between gap-3 rounded-2xl border border-blue-400/15 bg-blue-400/[0.04] p-4 transition hover:border-blue-400/35 hover:bg-blue-400/[0.08]"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-400/10 text-sky-300">
            <CircleHelp size={20} />
          </div>

          <div>
            <p className="text-sm font-bold text-white">
              Need Help?
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Contact SPL LEADX support
            </p>
          </div>
        </div>

        <ArrowUpRight size={18} className="text-sky-300" />
      </NavLink>
    </motion.div>
  );
}

/* =========================================
   USER APPLICATION LAYOUT
========================================= */

function UserLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);

  const currentPage =
    navigation.find(
      (item) =>
        item.path === location.pathname ||
        (item.path !== "/app" && location.pathname.startsWith(item.path))
    )?.label || "Dashboard";

  const displayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email ||
    "User Account";

  const avatarLetter = displayName.charAt(0).toUpperCase();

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
              `group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                isActive
                  ? "border border-green-400/20 bg-gradient-to-r from-green-400/15 to-blue-400/5 text-green-300 shadow-[0_0_20px_rgba(34,197,94,0.06)]"
                  : "border border-transparent text-slate-400 hover:border-blue-400/10 hover:bg-blue-400/[0.06] hover:text-white"
              } ${mobile ? "w-full" : ""}`
            }
          >
            <Icon size={19} className="shrink-0" />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#050b14] text-white">
      <style>{`
        .spl-app-background {
          background:
            radial-gradient(ellipse at 10% 0%, rgba(14,165,233,.055), transparent 40%),
            radial-gradient(ellipse at 90% 80%, rgba(34,197,94,.035), transparent 40%),
            #050b14;
        }

        .spl-logo-frame {
          background: linear-gradient(
            135deg,
            rgba(56,189,248,.18),
            rgba(34,197,94,.16)
          );
          border: 1px solid rgba(125,211,252,.25);
          box-shadow: 0 0 25px rgba(14,165,233,.12);
        }

        .spl-header-glass {
          background: rgba(5, 11, 20, .88);
          backdrop-filter: blur(20px);
        }

        .spl-bottom-nav {
          background: rgba(5, 11, 20, .94);
          backdrop-filter: blur(22px);
          border-top: 1px solid rgba(56,189,248,.15);
          box-shadow: 0 -10px 35px rgba(0,0,0,.22);
        }

        .spl-bottom-active {
          color: #4ade80;
          text-shadow: 0 0 15px rgba(74,222,128,.4);
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      <div className="spl-app-background flex min-h-screen">

        {/* DESKTOP SIDEBAR */}
        <aside className="hidden w-64 shrink-0 border-r border-sky-400/10 bg-[#07101c]/95 p-5 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
          <NavLink
            to="/app"
            className="mb-10 flex items-center gap-3 px-2"
          >
            <div className="spl-logo-frame flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl">
              <img
                src="/icons/spl-leadx-icon-192.png"
                alt="SPL LEADX"
                className="h-full w-full object-cover"
              />
            </div>

            <div>
              <p className="text-lg font-black tracking-wide text-white">
                SPL <span className="text-green-400">LEADX</span>
              </p>
              <p className="text-[9px] font-semibold tracking-[0.2em] text-slate-500">
                PARTNER PLATFORM
              </p>
            </div>
          </NavLink>

          <p className="mb-3 px-4 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Main Menu
          </p>

          <NavItems />

          <div className="mt-auto pt-8">
            <div className="mb-3 rounded-2xl border border-sky-400/10 bg-white/[0.035] p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-green-400/20 bg-green-400/10 font-bold text-green-300">
                  {avatarLetter}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {displayName}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    SPL LEADX Partner
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <div className="min-w-0 flex-1">

          {/* TOP HEADER */}
          <header className="spl-header-glass sticky top-0 z-30 flex h-16 items-center justify-between border-b border-sky-400/10 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="rounded-xl border border-sky-400/10 bg-white/[0.04] p-2 text-slate-300 transition hover:bg-sky-400/10 hover:text-white lg:hidden"
                aria-label="Toggle menu"
              >
                {menuOpen ? <X size={21} /> : <Menu size={21} />}
              </button>

              <div>
                <p className="text-sm font-extrabold text-white">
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
                className="relative rounded-xl border border-sky-400/10 bg-white/[0.04] p-2.5 text-slate-300 transition hover:border-sky-400/30 hover:text-sky-300"
                aria-label="Notifications"
              >
                <Bell size={19} />
              </NavLink>

              <NavLink
                to="/app/profile"
                className="spl-logo-frame flex h-9 w-9 items-center justify-center overflow-hidden rounded-full font-bold text-green-300"
                aria-label="Profile"
              >
                {avatarLetter}
              </NavLink>
            </div>
          </header>

          {/* MOBILE MENU */}
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm lg:hidden"
                onClick={() => setMenuOpen(false)}
              >
                <motion.div
                  initial={{ x: -280 }}
                  animate={{ x: 0 }}
                  exit={{ x: -280 }}
                  transition={{ duration: 0.24, ease: "easeOut" }}
                  className="flex h-full w-72 flex-col border-r border-sky-400/15 bg-[#07101c] p-5"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="mb-8 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="spl-logo-frame flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl">
                        <img
                          src="/icons/spl-leadx-icon-192.png"
                          alt="SPL LEADX"
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <p className="font-black tracking-wide text-white">
                        SPL <span className="text-green-400">LEADX</span>
                      </p>
                    </div>

                    <button
                      onClick={() => setMenuOpen(false)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-white/5"
                      aria-label="Close menu"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <NavItems mobile />

                  <div className="mt-auto border-t border-white/10 pt-5">
                    <p className="mb-3 truncate text-xs text-slate-400">
                      {user?.email || "User Account"}
                    </p>

                    <button
                      onClick={logout}
                      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
                    >
                      <LogOut size={18} />
                      Logout
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* PAGE CONTENT */}
          <main className="mx-auto min-h-[calc(100vh-64px)] max-w-7xl px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:pb-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={pageTransition}
              >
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
              </motion.div>
            </AnimatePresence>
          </main>

          {/* MOBILE BOTTOM NAVIGATION */}
          <nav className="spl-bottom-nav fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 px-1 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 lg:hidden">
            {mobileNavigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/app"}
                  className={({ isActive }) =>
                    `relative flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition-all duration-200 ${
                      isActive
                        ? "spl-bottom-active"
                        : "text-slate-500 hover:text-slate-200"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="spl-active-nav"
                          className="absolute -top-2 h-0.5 w-8 rounded-full bg-green-400 shadow-[0_0_12px_rgba(74,222,128,0.8)]"
                        />
                      )}

                      <span className={`flex h-8 w-9 items-center justify-center rounded-xl transition ${
                        isActive ? "bg-green-400/10" : ""
                      }`}>
                        <Icon size={20} />
                      </span>

                      <span>{item.label}</span>
                    </>
                  )}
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
