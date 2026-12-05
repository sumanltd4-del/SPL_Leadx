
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
  ChevronRight,
  Activity,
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
   NAVIGATION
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
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

const pageTransition = {
  duration: 0.25,
  ease: "easeOut",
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
   DASHBOARD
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
      theme: "purple",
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
      {/* DASHBOARD STYLES */}
      <style>{`
        .spl-dashboard {
          position: relative;
          isolation: isolate;
        }

        .spl-dashboard::before,
        .spl-dashboard::after {
          content: "";
          position: absolute;
          z-index: -1;
          pointer-events: none;
          border-radius: 999px;
          filter: blur(70px);
        }

        .spl-dashboard::before {
          width: 180px;
          height: 180px;
          top: 80px;
          right: -60px;
          background: rgba(14,165,233,.10);
        }

        .spl-dashboard::after {
          width: 180px;
          height: 180px;
          top: 480px;
          left: -80px;
          background: rgba(34,197,94,.07);
        }

        .spl-glass {
          background: linear-gradient(
            145deg,
            rgba(19, 37, 58, .88),
            rgba(7, 16, 29, .96)
          );
          border: 1px solid rgba(125,211,252,.13);
          box-shadow:
            inset 0 1px 0 rgba(255,255,255,.055),
            0 18px 45px rgba(0,0,0,.22);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
        }

        .spl-wallet-hero {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          background:
            radial-gradient(
              circle at 12% 8%,
              rgba(14,165,233,.27),
              transparent 38%
            ),
            radial-gradient(
              circle at 95% 90%,
              rgba(34,197,94,.18),
              transparent 38%
            ),
            linear-gradient(130deg, #102a43 0%, #091727 55%, #071c1b 100%);
          border: 1px solid rgba(125,211,252,.25);
          box-shadow:
            0 22px 60px rgba(0,0,0,.32),
            0 0 35px rgba(14,165,233,.08),
            inset 0 1px 0 rgba(255,255,255,.12);
        }

        .spl-wallet-hero::before {
          content: "";
          position: absolute;
          width: 240px;
          height: 240px;
          right: -100px;
          top: -120px;
          border-radius: 50%;
          border: 1px solid rgba(125,211,252,.15);
          box-shadow:
            0 0 0 18px rgba(125,211,252,.025),
            0 0 0 38px rgba(125,211,252,.018);
          z-index: -1;
        }

        .spl-wallet-hero::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            115deg,
            transparent 25%,
            rgba(255,255,255,.045) 45%,
            transparent 65%
          );
          transform: translateX(-100%);
          animation: spl-wallet-light 8s ease-in-out infinite;
          pointer-events: none;
        }

        @keyframes spl-wallet-light {
          0%, 55% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }

        @keyframes spl-soft-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-9px); }
        }

        @keyframes spl-soft-pulse {
          0%, 100% { opacity: .45; transform: scale(.94); }
          50% { opacity: .9; transform: scale(1.08); }
        }

        @keyframes spl-orbit {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes spl-particle {
          0%, 100% { opacity: .2; transform: translateY(0); }
          50% { opacity: .8; transform: translateY(-14px); }
        }

        .spl-float {
          animation: spl-soft-float 5s ease-in-out infinite;
        }

        .spl-pulse {
          animation: spl-soft-pulse 4s ease-in-out infinite;
        }

        .spl-orbit {
          animation: spl-orbit 18s linear infinite;
        }

        .spl-particle {
          animation: spl-particle 5s ease-in-out infinite;
        }

        .spl-stat-card {
          position: relative;
          overflow: hidden;
          transition:
            transform .25s ease,
            border-color .25s ease,
            box-shadow .25s ease;
        }

        .spl-stat-card:hover {
          transform: translateY(-5px);
          border-color: rgba(125,211,252,.32);
          box-shadow:
            0 18px 38px rgba(0,0,0,.25),
            0 0 24px rgba(14,165,233,.07);
        }

        .spl-primary-button {
          color: #03130a;
          background: linear-gradient(110deg, #22c55e, #86efac);
          box-shadow: 0 8px 28px rgba(34,197,94,.18);
          transition: all .25s ease;
        }

        .spl-primary-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 34px rgba(34,197,94,.32);
          filter: brightness(1.06);
        }

        .spl-secondary-button {
          color: #bae6fd;
          background: rgba(14,165,233,.10);
          border: 1px solid rgba(56,189,248,.22);
          transition: all .25s ease;
        }

        .spl-secondary-button:hover {
          background: rgba(14,165,233,.18);
          border-color: rgba(56,189,248,.45);
        }

        .spl-stat-green {
          color: #86efac;
          background: rgba(34,197,94,.11);
          border: 1px solid rgba(74,222,128,.20);
        }

        .spl-stat-blue {
          color: #7dd3fc;
          background: rgba(14,165,233,.11);
          border: 1px solid rgba(56,189,248,.20);
        }

        .spl-stat-purple {
          color: #c4b5fd;
          background: rgba(139,92,246,.11);
          border: 1px solid rgba(167,139,250,.20);
        }

        @media (prefers-reduced-motion: reduce) {
          .spl-wallet-hero::after,
          .spl-float,
          .spl-pulse,
          .spl-orbit,
          .spl-particle {
            animation: none !important;
          }

          .spl-stat-card,
          .spl-primary-button,
          .spl-secondary-button {
            transition: none !important;
          }
        }
      `}</style>

      {/* AMBIENT PARTICLES */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <span className="spl-particle absolute left-[8%] top-24 h-1 w-1 rounded-full bg-sky-300" />
        <span className="spl-particle absolute right-[15%] top-40 h-1.5 w-1.5 rounded-full bg-green-300" />
        <span className="spl-particle absolute left-[68%] top-[48%] h-1 w-1 rounded-full bg-blue-300" />
        <span className="spl-particle absolute left-[22%] top-[75%] h-1.5 w-1.5 rounded-full bg-emerald-300" />
      </div>

      {/* WELCOME / BRAND INTRO */}
      <section className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-green-400 shadow-[0_0_10px_#4ade80]" />
            <span className="text-[10px] font-bold uppercase tracking-[.22em] text-green-300">
              Partner dashboard
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Hello, {firstName}
            <span className="ml-2">👋</span>
          </h1>

          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Welcome back to your SPL LEADX workspace.
          </p>
        </div>

        <div className="spl-float hidden shrink-0 sm:block">
          <BrandMark />
        </div>
      </section>

      {/* WALLET HERO */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: .55 }}
      >
        <NavLink
          to="/app/wallet"
          className="spl-wallet-hero block rounded-[28px] p-5 sm:p-7"
        >
          <div className="relative z-10">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-sky-200/20 bg-sky-300/10 text-sky-200 shadow-[0_0_25px_rgba(14,165,233,.12)]">
                  <Wallet size={22} />
                </div>

                <div>
                  <p className="text-sm font-bold text-white">
                    My Wallet
                  </p>
                  <p className="mt-1 text-[9px] font-bold tracking-[.2em] text-sky-200/60">
                    SPL LEADX WALLET
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-green-300/20 bg-green-300/10 px-2.5 py-1.5 text-[9px] font-bold text-green-200 sm:px-3 sm:text-[10px]">
                <ShieldCheck size={12} />
                Secure Wallet
              </span>
            </div>

            <div className="mt-8">
              <p className="text-[10px] font-bold tracking-[.2em] text-sky-100/55">
                AVAILABLE BALANCE
              </p>

              <div className="mt-2 flex items-center gap-2">
                <span className="text-4xl font-black tracking-tight text-white sm:text-5xl">
                  ₹0.00
                </span>
                <Sparkles size={20} className="text-green-300" />
              </div>

              <p className="mt-2 text-xs text-slate-300/60">
                Your SPL LEADX earnings in one place
              </p>
            </div>

            <div className="my-6 h-px bg-gradient-to-r from-sky-300/35 via-green-300/20 to-transparent" />

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-green-300/15 bg-green-300/10 text-green-300">
                  <ArrowDownToLine size={18} />
                </div>

                <div>
                  <p className="text-xs font-bold text-white">
                    Withdraw & Manage
                  </p>
                  <p className="mt-1 text-[10px] text-slate-300/55">
                    View wallet and payout history
                  </p>
                </div>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-green-300/25 bg-green-300/10 text-green-300 transition group-hover:bg-green-300/20">
                <ArrowUpRight size={19} />
              </div>
            </div>
          </div>

          {/* DECORATIVE ORBIT */}
          <div className="spl-orbit pointer-events-none absolute -right-16 top-12 h-48 w-48 rounded-full border border-dashed border-sky-200/15 sm:right-8 sm:h-56 sm:w-56" />
          <div className="spl-pulse pointer-events-none absolute -bottom-16 right-1/4 h-36 w-36 rounded-full bg-green-400/10 blur-3xl" />
        </NavLink>
      </motion.div>

      {/* OVERVIEW */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-sky-300">
              Performance
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-white">
              Your Overview
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              A quick look at your account activity
            </p>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-300/15 bg-sky-300/10 text-sky-300">
            <Activity size={18} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {stats.map((item, index) => {
            const Icon = item.icon;

            const iconTheme = {
              green: "spl-stat-green",
              blue: "spl-stat-blue",
              purple: "spl-stat-purple",
            };

            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: .12 + index * .08 }}
                className={`spl-glass spl-stat-card rounded-2xl p-4 ${
                  index === 2 ? "col-span-2 sm:col-span-1" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconTheme[item.theme]}`}>
                    <Icon size={19} />
                  </div>

                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-600">
                    Overview
                  </span>
                </div>

                <p className="mt-5 text-xl font-black tracking-tight text-white sm:text-2xl">
                  {item.value}
                </p>

                <p className="mt-1 text-xs font-bold text-slate-200">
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

      {/* CAMPAIGN FEATURE */}
      <section className="spl-glass relative overflow-hidden rounded-[26px] p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-green-400/10 blur-3xl" />

        <div className="relative z-10 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-green-300/20 bg-green-300/10 text-green-300 shadow-[0_0_24px_rgba(34,197,94,.08)]">
            <Crown size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <span className="inline-flex rounded-full border border-green-300/20 bg-green-300/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-green-300">
              Your next opportunity
            </span>

            <h2 className="mt-3 text-lg font-extrabold text-white">
              Ready to grow with SPL LEADX?
            </h2>

            <p className="mt-2 text-xs leading-6 text-slate-400">
              Explore available campaigns, review eligibility and terms,
              and complete the tasks that match your profile.
            </p>

            <NavLink
              to="/app/tasks"
              className="spl-primary-button mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold"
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
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-sky-300">
            Shortcuts
          </p>
          <h2 className="mt-1 text-lg font-extrabold text-white">
            Quick Access
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Jump directly to your important sections
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <NavLink
            to="/app/tasks"
            className="spl-glass group rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:border-green-300/35"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-green-300/20 bg-green-300/10 text-green-300">
                <BriefcaseBusiness size={21} />
              </div>

              <ArrowUpRight size={18} className="text-green-300 transition group-hover:-translate-y-1 group-hover:translate-x-1" />
            </div>

            <h3 className="mt-5 text-sm font-extrabold text-white">
              Explore Campaigns
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Discover available earning opportunities.
            </p>

            <div className="mt-4 flex items-center gap-2 text-[10px] font-bold text-green-300">
              Explore now <ChevronRight size={13} />
            </div>
          </NavLink>

          <NavLink
            to="/app/leads"
            className="spl-glass group rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:border-sky-300/35"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-300/10 text-sky-300">
                <ClipboardList size={21} />
              </div>

              <ArrowUpRight size={18} className="text-sky-300 transition group-hover:-translate-y-1 group-hover:translate-x-1" />
            </div>

            <h3 className="mt-5 text-sm font-extrabold text-white">
              Track My Leads
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Check submitted leads and their status.
            </p>

            <div className="mt-4 flex items-center gap-2 text-[10px] font-bold text-sky-300">
              View leads <ChevronRight size={13} />
            </div>
          </NavLink>
        </div>
      </section>

      {/* SUPPORT */}
      <NavLink
        to="/app/support"
        className="group flex items-center justify-between gap-3 rounded-2xl border border-sky-300/15 bg-gradient-to-r from-sky-400/[0.07] to-transparent p-4 transition hover:border-sky-300/30"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/15 bg-sky-300/10 text-sky-300">
            <CircleHelp size={20} />
          </div>

          <div>
            <p className="text-sm font-bold text-white">
              Need Assistance?
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Connect with SPL LEADX support
            </p>
          </div>
        </div>

        <ArrowUpRight size={19} className="text-sky-300 transition group-hover:-translate-y-1 group-hover:translate-x-1" />
      </NavLink>

      <p className="pb-2 text-center text-[9px] font-semibold tracking-[.18em] text-slate-700">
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
        (item.path !== "/app" &&
          location.pathname.startsWith(item.path))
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
                  ? "border-green-300/20 bg-gradient-to-r from-green-400/15 to-sky-400/[0.06] text-green-300 shadow-[0_0_22px_rgba(34,197,94,.06)]"
                  : "border-transparent text-slate-400 hover:border-sky-300/10 hover:bg-white/[0.035] hover:text-white"
              } ${mobile ? "w-full" : ""}`
            }
          >
            <Icon size={18} className="shrink-0" />
            <span>{item.label}</span>
            <ChevronRight
              size={14}
              className="ml-auto opacity-0 transition group-hover:translate-x-1 group-hover:opacity-50"
            />
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="spl-app-shell min-h-screen bg-[#050b14] text-white">
      <style>{`
        .spl-app-shell {
          background:
            radial-gradient(ellipse at 10% 0%, rgba(14,165,233,.09), transparent 38%),
            radial-gradient(ellipse at 90% 75%, rgba(34,197,94,.055), transparent 35%),
            #050b14;
        }

        .spl-sidebar {
          background: linear-gradient(180deg, #091625 0%, #060e19 100%);
          border-right: 1px solid rgba(125,211,252,.11);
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
            radial-gradient(circle at 25% 15%, rgba(125,211,252,.35), transparent 48%),
            linear-gradient(145deg, #153c59, #071522 70%);
          border: 1px solid rgba(125,211,252,.35);
          box-shadow:
            inset 0 1px 0 rgba(255,255,255,.16),
            0 0 25px rgba(14,165,233,.15);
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
          border: 1px solid rgba(74,222,128,.45);
          border-radius: 50%;
          transform: rotate(-35deg);
          box-shadow: 0 0 12px rgba(74,222,128,.12);
        }

        .spl-brand-dot {
          position: absolute;
          right: 20%;
          top: 20%;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #86efac;
          box-shadow: 0 0 10px #4ade80;
        }

        .spl-header-glass {
          background: rgba(5,11,20,.84);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
          border-bottom: 1px solid rgba(125,211,252,.11);
        }

        .spl-bottom-nav {
          background: rgba(5,11,20,.94);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border-top: 1px solid rgba(125,211,252,.15);
          box-shadow: 0 -12px 40px rgba(0,0,0,.32);
        }

        .spl-bottom-active {
          color: #86efac;
          text-shadow: 0 0 14px rgba(74,222,128,.4);
        }

        .spl-avatar {
          background: linear-gradient(145deg, rgba(14,165,233,.22), rgba(34,197,94,.15));
          border: 1px solid rgba(125,211,252,.24);
          box-shadow: 0 0 20px rgba(14,165,233,.08);
        }

        @media (prefers-reduced-motion: reduce) {
          .spl-app-shell *,
          .spl-app-shell *::before,
          .spl-app-shell *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      <div className="flex min-h-screen">

        {/* DESKTOP SIDEBAR */}
        <aside className="spl-sidebar sticky top-0 hidden h-screen w-[258px] shrink-0 flex-col p-5 lg:flex">
          <NavLink to="/app" className="mb-9 flex items-center gap-3 px-1">
            <BrandMark />

            <div>
              <p className="text-lg font-black tracking-wide text-white">
                SPL <span className="text-green-400">LEADX</span>
              </p>
              <p className="mt-0.5 text-[9px] font-bold tracking-[.22em] text-slate-500">
                PARTNER PLATFORM
              </p>
            </div>
          </NavLink>

          <div className="mb-3 flex items-center justify-between px-3">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-slate-500">
              Main Menu
            </p>
            <span className="h-1.5 w-1.5 rounded-full bg-green-400 shadow-[0_0_8px_#4ade80]" />
          </div>

          <NavItems />

          <div className="mt-auto pt-6">
            <div className="mb-3 rounded-2xl border border-sky-300/10 bg-white/[0.035] p-3">
              <div className="flex items-center gap-3">
                <div className="spl-avatar flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold text-green-200">
                  {avatarLetter}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {displayName}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-500">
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

            <p className="mt-4 text-center text-[9px] tracking-widest text-slate-700">
              POWERED BY SPL LEADX
            </p>
          </div>
        </aside>

        {/* MAIN APPLICATION */}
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
                <p className="mt-0.5 hidden text-[10px] text-slate-500 sm:block">
                  Your SPL LEADX partner workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <NavLink
                to="/app/notifications"
                className="relative rounded-xl border border-sky-300/15 bg-white/[0.04] p-2.5 text-slate-300 transition hover:border-sky-300/35 hover:text-sky-300"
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

          {/* MOBILE SLIDE MENU */}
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
                  transition={{ duration: .24, ease: "easeOut" }}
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
                        <p className="text-[9px] tracking-widest text-slate-500">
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

                  <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-slate-500">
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
                          className="absolute -top-2 h-[3px] w-8 rounded-full bg-green-400 shadow-[0_0_12px_rgba(74,222,128,.8)]"
                        />
                      )}

                      <span
                        className={`flex h-8 w-10 items-center justify-center rounded-xl transition ${
                          isActive ? "bg-green-400/10" : ""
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
