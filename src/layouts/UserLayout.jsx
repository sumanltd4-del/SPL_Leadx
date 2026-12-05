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
  TrendingUp,
  CircleHelp,
  ChevronRight,
  Activity,
  Coins,
  Rocket,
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

/* =========================================
   NAVIGATION CONFIG
========================================= */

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

const pageVariants = {
  initial: { opacity: 0, y: 14, scale: 0.992 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -10, scale: 0.995 },
};

const pageTransition = {
  duration: 0.24,
  ease: [0.22, 1, 0.36, 1],
};

/* =========================================
   SHARED BRAND MARK
========================================= */

function BrandMark({ size = "large" }) {
  const small = size === "small";

  return (
    <div
      className={`spl-brand-mark ${
        small ? "h-10 w-10 rounded-xl" : "h-14 w-14 rounded-2xl"
      }`}
    >
      <div className="spl-brand-orbit" />
      <span className={small ? "text-xl" : "text-3xl"}>S</span>
      <span className="spl-brand-dot" />
    </div>
  );
}

/* =========================================
   DASHBOARD HOME (/app)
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
      description: "Your earned rewards",
      icon: TrendingUp,
      theme: "green",
    },
    {
      label: "Completed Tasks",
      value: "0",
      description: "Successfully completed",
      icon: BriefcaseBusiness,
      theme: "blue",
    },
    {
      label: "My Referrals",
      value: "0",
      description: "People you invited",
      icon: Users,
      theme: "gold",
    },
  ];

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      transition={pageTransition}
      className="spl-dashboard space-y-6 sm:space-y-8"
    >
      <style>{`
        .spl-dashboard {
          position: relative;
          isolation: isolate;
        }

        .spl-wallet-hero {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          background:
            radial-gradient(circle at 12% 10%, rgba(14, 165, 233, 0.30), transparent 40%),
            radial-gradient(circle at 88% 85%, rgba(34, 197, 94, 0.24), transparent 42%),
            linear-gradient(132deg, #0d2847 0%, #071628 52%, #061f1d 100%);
          border: 1px solid rgba(125, 211, 252, 0.28);
          box-shadow:
            0 24px 60px rgba(0, 0, 0, 0.42),
            0 0 36px rgba(34, 197, 94, 0.10),
            inset 0 1px 0 rgba(255, 255, 255, 0.14);
          transition: transform 0.28s ease, border-color 0.28s ease, box-shadow 0.28s ease;
        }

        .spl-wallet-hero:hover {
          transform: translateY(-2px);
          border-color: rgba(74, 222, 128, 0.42);
          box-shadow:
            0 28px 68px rgba(0, 0, 0, 0.48),
            0 0 42px rgba(34, 197, 94, 0.16),
            inset 0 1px 0 rgba(255, 255, 255, 0.18);
        }

        .spl-wallet-hero::after {
          content: "";
          position: absolute;
          top: -30%;
          left: 0;
          width: 48%;
          height: 160%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.08),
            transparent
          );
          animation: splSweep 7.5s ease-in-out infinite;
          pointer-events: none;
        }

        .spl-welcome-banner {
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(circle at 85% 25%, rgba(34, 197, 94, 0.18), transparent 45%),
            radial-gradient(circle at 15% 80%, rgba(14, 165, 233, 0.16), transparent 45%),
            linear-gradient(125deg, rgba(13, 30, 52, 0.92), rgba(7, 17, 31, 0.96));
          border: 1px solid rgba(74, 222, 128, 0.22);
        }

        .spl-stat-card {
          position: relative;
          overflow: hidden;
          transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
        }

        .spl-stat-card:hover {
          transform: translateY(-4px);
          border-color: rgba(125, 211, 252, 0.34);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.35);
        }

        .spl-stat-green {
          color: #86efac;
          background: rgba(34, 197, 94, 0.13);
          border: 1px solid rgba(74, 222, 128, 0.24);
        }

        .spl-stat-blue {
          color: #7dd3fc;
          background: rgba(14, 165, 233, 0.13);
          border: 1px solid rgba(56, 189, 248, 0.24);
        }

        .spl-stat-gold {
          color: #fde68a;
          background: rgba(245, 196, 81, 0.13);
          border: 1px solid rgba(245, 196, 81, 0.26);
        }
      `}</style>

      {/* WELCOME HEADER */}
      <section className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-green-400/20 bg-green-400/10 px-3 py-1">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-400 shadow-[0_0_10px_#4ade80]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-green-300">
              Partner Dashboard
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Hello, {firstName} <span className="ml-1">👋</span>
          </h1>

          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Welcome back to your SPL LEADX workspace.
          </p>
        </div>

        <div className="animate-float hidden shrink-0 sm:block">
          <BrandMark />
        </div>
      </section>

      {/* WALLET HERO CARD */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <NavLink
          to="/app/wallet"
          className="spl-wallet-hero block rounded-[28px] p-5 sm:p-7"
        >
          <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-green-300/25 bg-green-400/15 text-green-300 shadow-[0_0_24px_rgba(34,197,94,0.16)]">
                    <Wallet size={22} />
                  </div>

                  <div>
                    <p className="text-sm font-extrabold text-white">
                      My Wallet
                    </p>
                    <p className="text-[9px] font-bold tracking-[0.2em] text-sky-200/65">
                      SPL LEADX WALLET
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-green-300/25 bg-green-400/15 px-3 py-1 text-[10px] font-bold text-green-200">
                  <ShieldCheck size={12} />
                  Secure Wallet
                </span>
              </div>

              <div className="mt-7">
                <p className="text-[10px] font-bold tracking-[0.2em] text-sky-100/60">
                  AVAILABLE BALANCE
                </p>

                <div className="mt-1.5 flex items-center gap-2.5">
                  <span className="text-4xl font-black tracking-tight text-white sm:text-5xl">
                    ₹0.00
                  </span>
                  <Sparkles size={20} className="animate-coin-bob text-amber-300" />
                </div>

                <p className="mt-2 text-xs text-slate-300/65">
                  Your SPL LEADX earnings in one place
                </p>
              </div>
            </div>

            {/* Subtle 3D Coin & Vault Accent */}
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center self-end rounded-3xl border border-amber-300/25 bg-gradient-to-br from-sky-400/15 via-slate-900/70 to-emerald-400/15 sm:h-28 sm:w-28 sm:self-center">
              <div className="animate-orbit absolute inset-2 rounded-2xl border border-dashed border-amber-300/25" />
              <Coins size={34} className="animate-coin-bob text-amber-300 drop-shadow-[0_0_14px_rgba(245,196,81,0.45)]" />
            </div>
          </div>

          <div className="relative z-10 my-6 h-px bg-gradient-to-r from-sky-300/35 via-green-300/25 to-transparent" />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-green-300/20 bg-green-400/15 text-green-300">
                <ArrowDownToLine size={18} />
              </div>

              <div>
                <p className="text-xs font-extrabold text-white">
                  Withdraw & Manage
                </p>
                <p className="mt-0.5 text-[10px] text-slate-300/60">
                  View wallet and payout history
                </p>
              </div>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-green-300/30 bg-green-400/15 text-green-300">
              <ArrowUpRight size={19} />
            </div>
          </div>
        </NavLink>
      </motion.div>

      {/* WELCOME LAUNCH BANNER */}
      <section className="spl-welcome-banner rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
              <Crown size={12} />
              Welcome to SPL LEADX
            </span>

            <h2 className="mt-3 text-lg font-extrabold text-white sm:text-xl">
              Discover high-reward campaigns & grow daily
            </h2>

            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-300/75 sm:text-sm">
              Complete eligible tasks, track lead approvals transparently, and build steady rewards in your wallet.
            </p>
          </div>

          <NavLink
            to="/app/tasks"
            className="spl-cta-emerald inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs sm:text-sm"
          >
            <Rocket size={16} />
            Explore Tasks
          </NavLink>
        </div>
      </section>

      {/* OVERVIEW STATS (3 CLEAN EQUAL CARDS ON DESKTOP, BALANCED GRID ON MOBILE) */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300">
              Performance
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-white">
              Your Overview
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              A quick look at your account activity
            </p>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-sky-300">
            <Activity size={18} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {stats.map((item, index) => {
            const Icon = item.icon;
            const themeClass = {
              green: "spl-stat-green",
              blue: "spl-stat-blue",
              gold: "spl-stat-gold",
            }[item.theme];

            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.07 }}
                className="spl-panel spl-stat-card rounded-2xl p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${themeClass}`}
                  >
                    <Icon size={19} />
                  </div>

                  <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500">
                    Overview
                  </span>
                </div>

                <p className="mt-5 text-2xl font-black tracking-tight text-white">
                  {item.value}
                </p>

                <p className="mt-1 text-xs font-bold text-slate-200">
                  {item.label}
                </p>

                <p className="mt-1 text-[11px] text-slate-400">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* OPPORTUNITY CALLOUT */}
      <section className="spl-panel relative overflow-hidden rounded-[26px] p-5 sm:p-6">
        <div className="animate-pulse-glow pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-green-400/15 blur-3xl" />

        <div className="relative z-10 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-green-300/25 bg-green-400/15 text-green-300">
            <Crown size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <span className="inline-flex rounded-full border border-green-300/25 bg-green-400/15 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-green-300">
              Your Next Opportunity
            </span>

            <h2 className="mt-2.5 text-lg font-extrabold text-white">
              Ready to grow with SPL LEADX?
            </h2>

            <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
              Explore available campaigns, review eligibility and terms, and complete the tasks that match your profile.
            </p>

            <NavLink
              to="/app/tasks"
              className="spl-cta-emerald mt-4 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs"
            >
              Explore Opportunities
              <ArrowUpRight size={16} />
            </NavLink>
          </div>
        </div>
      </section>

      {/* QUICK ACCESS */}
      <section>
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300">
            Shortcuts
          </p>
          <h2 className="mt-1 text-lg font-extrabold text-white">
            Quick Access
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Jump directly to your important sections
          </p>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <NavLink
            to="/app/tasks"
            className="spl-panel group rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:border-green-300/35"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-green-300/25 bg-green-400/15 text-green-300">
                <BriefcaseBusiness size={21} />
              </div>

              <ArrowUpRight
                size={18}
                className="text-green-300 transition group-hover:-translate-y-1 group-hover:translate-x-1"
              />
            </div>

            <h3 className="mt-5 text-sm font-extrabold text-white">
              Explore Campaigns
            </h3>

            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Discover available earning opportunities.
            </p>

            <div className="mt-4 flex items-center gap-1.5 text-[11px] font-bold text-green-300">
              Explore now <ChevronRight size={13} />
            </div>
          </NavLink>

          <NavLink
            to="/app/leads"
            className="spl-panel group rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:border-sky-300/35"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-400/15 text-sky-300">
                <ClipboardList size={21} />
              </div>

              <ArrowUpRight
                size={18}
                className="text-sky-300 transition group-hover:-translate-y-1 group-hover:translate-x-1"
              />
            </div>

            <h3 className="mt-5 text-sm font-extrabold text-white">
              Track My Leads
            </h3>

            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Check submitted leads and their status.
            </p>

            <div className="mt-4 flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
              View leads <ChevronRight size={13} />
            </div>
          </NavLink>
        </div>
      </section>

      {/* SUPPORT STRIP */}
      <NavLink
        to="/app/support"
        className="group flex items-center justify-between gap-3 rounded-2xl border border-sky-300/20 bg-gradient-to-r from-sky-400/10 via-emerald-400/[0.04] to-transparent p-4 transition hover:border-green-300/35"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/15 text-sky-300">
            <CircleHelp size={20} />
          </div>

          <div>
            <p className="text-sm font-bold text-white">
              Need Assistance?
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Connect with SPL LEADX support
            </p>
          </div>
        </div>

        <ArrowUpRight
          size={19}
          className="text-sky-300 transition group-hover:-translate-y-1 group-hover:translate-x-1"
        />
      </NavLink>

      <p className="pb-2 text-center text-[9px] font-semibold tracking-[0.2em] text-slate-600">
        SPL LEADX · PARTNER EXPERIENCE
      </p>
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
    <nav className="space-y-1.5">
      {navigation.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/app"}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                isActive
                  ? "border-green-300/25 bg-gradient-to-r from-green-400/15 to-sky-400/[0.08] text-green-300 shadow-[0_0_22px_rgba(34,197,94,0.08)]"
                  : "border-transparent text-slate-400 hover:border-sky-300/10 hover:bg-white/[0.04] hover:text-white"
              } ${mobile ? "w-full" : ""}`
            }
          >
            <Icon size={18} className="shrink-0" />
            <span>{item.label}</span>
            <ChevronRight
              size={14}
              className="ml-auto opacity-0 transition group-hover:translate-x-1 group-hover:opacity-60"
            />
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="spl-app-shell min-h-screen bg-[#040914] text-white">
      <style>{`
        .spl-sidebar {
          background: linear-gradient(180deg, #091728 0%, #050d18 100%);
          border-right: 1px solid rgba(125, 211, 252, 0.14);
        }

        .spl-brand-mark {
          position: relative;
          display: flex;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          color: #dff8ff;
          font-weight: 950;
          font-style: italic;
          background:
            radial-gradient(circle at 25% 15%, rgba(125, 211, 252, 0.35), transparent 48%),
            linear-gradient(145deg, #133956, #061320 72%);
          border: 1px solid rgba(125, 211, 252, 0.35);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.16),
            0 0 25px rgba(14, 165, 233, 0.16);
        }

        .spl-brand-mark > span:first-of-type {
          position: relative;
          z-index: 2;
          background: linear-gradient(145deg, #ffffff, #7dd3fc 48%, #4ade80);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .spl-brand-orbit {
          position: absolute;
          width: 145%;
          height: 55%;
          border: 1px solid rgba(74, 222, 128, 0.48);
          border-radius: 50%;
          transform: rotate(-35deg);
          box-shadow: 0 0 12px rgba(74, 222, 128, 0.14);
        }

        .spl-brand-dot {
          position: absolute;
          right: 20%;
          top: 20%;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #fde047;
          box-shadow: 0 0 10px #fde047;
        }

        .spl-header-glass {
          background: rgba(4, 9, 20, 0.86);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
          border-bottom: 1px solid rgba(125, 211, 252, 0.14);
        }

        .spl-bottom-nav {
          background: rgba(4, 9, 20, 0.94);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border-top: 1px solid rgba(125, 211, 252, 0.16);
          box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.42);
        }

        .spl-bottom-active {
          color: #86efac;
          text-shadow: 0 0 14px rgba(74, 222, 128, 0.45);
        }

        .spl-avatar {
          background: linear-gradient(145deg, rgba(14, 165, 233, 0.24), rgba(34, 197, 94, 0.18));
          border: 1px solid rgba(125, 211, 252, 0.28);
          box-shadow: 0 0 20px rgba(14, 165, 233, 0.12);
        }
      `}</style>

      <div className="flex min-h-screen">
        {/* DESKTOP SIDEBAR */}
        <aside className="spl-sidebar sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col p-5 lg:flex">
          <NavLink to="/app" className="mb-8 flex items-center gap-3 px-1">
            <BrandMark />

            <div>
              <p className="text-lg font-black tracking-wide text-white">
                SPL <span className="text-green-400">LEADX</span>
              </p>
              <p className="mt-0.5 text-[9px] font-bold tracking-[0.22em] text-slate-400">
                PARTNER PLATFORM
              </p>
            </div>
          </NavLink>

          <div className="mb-3 flex items-center justify-between px-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              Main Menu
            </p>
            <span className="h-1.5 w-1.5 rounded-full bg-green-400 shadow-[0_0_8px_#4ade80]" />
          </div>

          <NavItems />

          <div className="mt-auto pt-6">
            <div className="mb-3 rounded-2xl border border-sky-300/15 bg-white/[0.035] p-3">
              <div className="flex items-center gap-3">
                <div className="spl-avatar flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold text-green-200">
                  {avatarLetter}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {displayName}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-400">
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

            <p className="mt-3 text-center text-[9px] tracking-widest text-slate-600">
              POWERED BY SPL LEADX
            </p>
          </div>
        </aside>

        {/* MAIN CONTENT SHELL */}
        <div className="min-w-0 flex-1">
          {/* TOP HEADER */}
          <header className="spl-header-glass sticky top-0 z-30 flex h-[68px] items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="rounded-xl border border-sky-300/15 bg-white/[0.04] p-2.5 text-slate-300 transition hover:bg-sky-300/10 hover:text-white lg:hidden"
                aria-label="Toggle menu"
              >
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>

              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-white">
                  {currentPage}
                </p>
                <p className="mt-0.5 hidden text-[10px] text-slate-400 sm:block">
                  Your SPL LEADX partner workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <NavLink
                to="/app/notifications"
                className="relative rounded-xl border border-sky-300/15 bg-white/[0.04] p-2.5 text-slate-300 transition hover:border-green-300/35 hover:text-green-300"
                aria-label="Notifications"
              >
                <Bell size={18} />
              </NavLink>

              <NavLink
                to="/app/profile"
                className="spl-avatar flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-sm font-bold text-green-200"
                aria-label="Profile"
              >
                {avatarLetter}
              </NavLink>
            </div>
          </header>

          {/* MOBILE SLIDE DRAWER */}
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm lg:hidden"
                onClick={() => setMenuOpen(false)}
              >
                <motion.aside
                  initial={{ x: -300 }}
                  animate={{ x: 0 }}
                  exit={{ x: -300 }}
                  transition={{ duration: 0.24, ease: "easeOut" }}
                  className="spl-sidebar flex h-full w-[min(300px,85vw)] flex-col p-5"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="mb-8 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <BrandMark size="small" />
                      <div>
                        <p className="font-black text-white">
                          SPL <span className="text-green-400">LEADX</span>
                        </p>
                        <p className="text-[9px] tracking-widest text-slate-400">
                          PARTNER PLATFORM
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/5"
                      aria-label="Close menu"
                    >
                      <X size={19} />
                    </button>
                  </div>

                  <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                    Navigation
                  </p>

                  <NavItems mobile />

                  <div className="mt-auto border-t border-white/10 pt-5">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="spl-avatar flex h-9 w-9 items-center justify-center rounded-xl font-bold text-green-200">
                        {avatarLetter}
                      </div>
                      <p className="truncate text-xs text-slate-300">
                        {user?.email || "User Account"}
                      </p>
                    </div>

                    <button
                      onClick={logout}
                      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
                    >
                      <LogOut size={18} />
                      Logout
                    </button>
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>

          {/* PAGE CONTENT */}
          <main className="mx-auto min-h-[calc(100vh-68px)] max-w-[1440px] px-4 py-6 pb-28 sm:px-6 sm:py-7 lg:px-8 lg:pb-10">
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

                  <Route path="*" element={<Navigate to="/app" replace />} />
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
                          className="absolute -top-2 h-[3px] w-8 rounded-full bg-green-400 shadow-[0_0_12px_rgba(74,222,128,0.85)]"
                        />
                      )}

                      <span
                        className={`flex h-8 w-10 items-center justify-center rounded-xl transition ${
                          isActive ? "bg-green-400/12" : ""
                        }`}
                      >
                        <Icon size={19} />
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
