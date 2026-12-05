import React from "react";
import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownToLine,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  BriefcaseBusiness,
  Users,
  Rocket,
  Crown,
  ClipboardList,
  CircleHelp,
  ChevronRight,
  Activity,
  Coins,
  Gift,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
  },
};

function Hero3DWalletArt() {
  return (
    <div className="relative flex h-28 w-32 shrink-0 items-center justify-center self-center sm:h-32 sm:w-36">
      {/* Glow Aura */}
      <div className="animate-pulse-glow pointer-events-none absolute inset-2 rounded-3xl bg-gradient-to-tr from-emerald-400/25 via-sky-400/20 to-amber-300/20 blur-xl" />

      {/* Orbit Ring */}
      <div className="animate-orbit pointer-events-none absolute inset-1 rounded-full border border-dashed border-amber-300/30" />

      {/* Floating Gold Coins */}
      <span className="animate-coin-bob pointer-events-none absolute left-2 top-1 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-amber-200/80 bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 text-xs font-black text-amber-950 shadow-[0_6px_14px_rgba(245,196,81,0.5)]">
        ₹
      </span>

      <span
        className="animate-coin-bob pointer-events-none absolute right-2 top-2 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-yellow-100/80 bg-gradient-to-br from-amber-200 via-yellow-400 to-orange-500 text-[10px] font-black text-amber-950 shadow-[0_6px_12px_rgba(251,191,36,0.45)]"
        style={{ animationDelay: "0.8s" }}
      >
        <Coins size={12} />
      </span>

      {/* 3D Wallet Card */}
      <div className="animate-float relative z-10 w-24 rounded-2xl border border-sky-200/35 bg-gradient-to-br from-sky-500/85 via-blue-700/85 to-emerald-600/80 p-3 shadow-[0_14px_28px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.35)] sm:w-28">
        <div className="flex items-center justify-between">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-600 text-xs font-black italic text-amber-950 shadow">
            S
          </span>
          <span className="h-2.5 w-6 rounded-full bg-white/30" />
        </div>

        <div className="mt-3 flex items-center justify-between rounded-lg bg-black/25 px-2 py-1.5">
          <span className="text-[9px] font-extrabold uppercase tracking-wider text-amber-200">
            LEADX
          </span>
          <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" />
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { user } = useAuth();

  const firstName =
    user?.user_metadata?.full_name?.split(" ")[0] ||
    user?.user_metadata?.name?.split(" ")[0] ||
    "Suman";

  // Existing Supabase/app state hooks can replace these values seamlessly
  const availableBalance = 0;
  const totalEarnings = 0;
  const completedTasks = 0;
  const referralsCount = 0;

  const overviewCards = [
    {
      label: "Total Earnings",
      value: `₹${Number(totalEarnings).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      subtitle: "Your earned rewards",
      icon: TrendingUp,
      cardBg:
        "bg-gradient-to-br from-[#092b28] via-[#071929] to-[#050e1c] border-emerald-400/25",
      badgeStyle: "bg-emerald-400/15 text-emerald-300 border-emerald-300/25",
      glowColor: "rgba(34, 197, 94, 0.16)",
    },
    {
      label: "Completed Tasks",
      value: String(completedTasks),
      subtitle: "Successfully completed",
      icon: BriefcaseBusiness,
      cardBg:
        "bg-gradient-to-br from-[#12204a] via-[#09162e] to-[#050c1a] border-sky-400/25",
      badgeStyle: "bg-sky-400/15 text-sky-300 border-sky-300/25",
      glowColor: "rgba(56, 189, 248, 0.16)",
    },
    {
      label: "My Referrals",
      value: String(referralsCount),
      subtitle: "People you invited",
      icon: Users,
      cardBg:
        "bg-gradient-to-br from-[#332009] via-[#1c1409] to-[#080c14] border-amber-400/30",
      badgeStyle: "bg-amber-400/15 text-amber-300 border-amber-300/25",
      glowColor: "rgba(245, 196, 81, 0.16)",
    },
  ];

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-6xl space-y-6 pb-20 text-white sm:space-y-7"
    >
      {/* 1. WALLET HERO BANNER */}
      <motion.div variants={itemFadeUp}>
        <div className="group relative overflow-hidden rounded-[28px] border border-emerald-400/30 bg-gradient-to-br from-[#092c27] via-[#081933] to-[#040b17] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.48)] sm:p-7">
          {/* Ambient Glow Layers */}
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-sky-500/20 blur-3xl transition duration-500 group-hover:bg-sky-400/30" />
          <div className="pointer-events-none absolute -bottom-20 right-6 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl transition duration-500 group-hover:bg-emerald-400/30" />

          {/* Light Sweep Effect */}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.07] to-transparent"
            style={{ animation: "splSweep 7.5s ease-in-out infinite" }}
          />

          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-300/30 bg-emerald-400/15 text-emerald-300 shadow-[0_0_20px_rgba(52,211,153,0.2)]">
                    <Wallet size={21} />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-white">
                      My Wallet
                    </p>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300/75">
                      SPL LEADX WALLET
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1 text-[11px] font-bold text-emerald-200">
                  <ShieldCheck size={13} />
                  Secure
                </span>
              </div>

              <div className="mt-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-200/70">
                  Available Balance
                </p>

                <div className="mt-1.5 flex items-center gap-2.5">
                  <span className="text-4xl font-black tracking-tight text-white sm:text-5xl">
                    ₹
                    {Number(availableBalance).toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                  <Sparkles
                    size={22}
                    className="animate-coin-bob text-amber-300"
                  />
                </div>

                <p className="mt-1.5 text-xs text-slate-300/70">
                  Your SPL LEADX earnings in one place
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <NavLink
                  to="/app/wallet"
                  className="spl-cta-emerald inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm"
                >
                  <ArrowDownToLine size={16} />
                  Withdraw
                </NavLink>

                <NavLink
                  to="/app/wallet"
                  className="spl-cta-ghost inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm"
                >
                  Withdrawal History
                </NavLink>

                <NavLink
                  to="/app/wallet"
                  aria-label="Open Wallet"
                  className="ml-auto flex h-10 w-10 items-center justify-center rounded-full border border-emerald-300/30 bg-emerald-400/15 text-emerald-300 transition hover:scale-105 hover:bg-emerald-400/25 lg:ml-2"
                >
                  <ArrowUpRight size={18} />
                </NavLink>
              </div>
            </div>

            <Hero3DWalletArt />
          </div>
        </div>
      </motion.div>

      {/* 2. ROCKET WELCOME BANNER */}
      <motion.div variants={itemFadeUp}>
        <div className="group relative overflow-hidden rounded-[26px] border border-sky-300/25 bg-gradient-to-r from-[#06233b] via-[#082f42] to-[#07362b] p-5 shadow-[0_18px_45px_rgba(0,0,0,0.4)] sm:p-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-400/20 blur-3xl transition duration-500 group-hover:bg-emerald-400/30" />

          <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">
                <Crown size={12} className="text-amber-300" />
                Welcome to SPL LEADX
              </span>

              <h2 className="mt-3 text-xl font-black tracking-tight text-white sm:text-2xl">
                Hello, {firstName}! <span className="ml-1">👋</span>
              </h2>

              <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-slate-200/75 sm:text-sm">
                Discover new campaigns, complete eligible tasks and grow your earnings with SPL LEADX.
              </p>

              <NavLink
                to="/app/tasks"
                className="spl-cta-emerald mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm"
              >
                Explore Tasks
                <ArrowUpRight size={16} />
              </NavLink>
            </div>

            <div className="animate-float relative flex h-24 w-24 shrink-0 items-center justify-center self-end rounded-3xl border border-emerald-300/25 bg-gradient-to-br from-sky-400/20 to-emerald-400/20 shadow-[0_0_28px_rgba(52,211,153,0.2)] sm:h-28 sm:w-28 sm:self-center">
              <Rocket
                size={42}
                className="rotate-45 text-emerald-300 drop-shadow-[0_0_14px_rgba(74,222,128,0.55)]"
              />
              <Sparkles
                size={15}
                className="animate-coin-bob absolute right-2.5 top-2.5 text-amber-300"
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* 3. YOUR OVERVIEW (3 COLOR-CODED CARDS) */}
      <motion.section variants={itemFadeUp}>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-amber-300" />
              <h2 className="text-lg font-extrabold text-white">
                Your Overview
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Your activity summary
            </p>
          </div>

          <NavLink
            to="/app/leads"
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 transition hover:text-emerald-200"
          >
            View All <ArrowUpRight size={14} />
          </NavLink>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {overviewCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className={`group relative overflow-hidden rounded-2xl border p-4 transition duration-300 hover:-translate-y-1 sm:p-5 ${card.cardBg}`}
              >
                <div
                  className="pointer-events-none absolute -right-8 -bottom-8 h-28 w-28 rounded-full blur-2xl transition duration-500 group-hover:scale-125"
                  style={{ background: card.glowColor }}
                />

                <div className="relative z-10 flex items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border ${card.badgeStyle}`}
                  >
                    <Icon size={19} />
                  </div>
                  <Activity size={15} className="text-slate-500" />
                </div>

                <p className="relative z-10 mt-4 text-2xl font-black tracking-tight text-white">
                  {card.value}
                </p>

                <p className="relative z-10 mt-1 text-xs font-bold text-slate-100">
                  {card.label}
                </p>

                <p className="relative z-10 mt-0.5 text-[11px] text-slate-400">
                  {card.subtitle}
                </p>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* 4. QUICK ACCESS */}
      <motion.section variants={itemFadeUp}>
        <div className="mb-4">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-amber-300" />
            <h2 className="text-lg font-extrabold text-white">
              Quick Access
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Continue where you left off
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <NavLink
            to="/app/tasks"
            className="group relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl border border-emerald-400/25 bg-gradient-to-r from-[#072926] via-[#071829] to-[#050d1a] p-4 transition duration-300 hover:-translate-y-0.5 hover:border-emerald-300/45 sm:p-5"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-300/30 bg-emerald-400/15 text-emerald-300">
                <BriefcaseBusiness size={20} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  Explore Campaigns
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Discover available earning opportunities.
                </p>
              </div>
            </div>

            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-300/25 bg-emerald-400/10 text-emerald-300 transition group-hover:translate-x-0.5">
              <ChevronRight size={17} />
            </span>
          </NavLink>

          <NavLink
            to="/app/leads"
            className="group relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl border border-sky-400/25 bg-gradient-to-r from-[#09233d] via-[#071629] to-[#050d1a] p-4 transition duration-300 hover:-translate-y-0.5 hover:border-sky-300/45 sm:p-5"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-300/30 bg-sky-400/15 text-sky-300">
                <ClipboardList size={20} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  Track My Leads
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Check submitted leads and their status.
                </p>
              </div>
            </div>

            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-sky-300/25 bg-sky-400/10 text-sky-300 transition group-hover:translate-x-0.5">
              <ChevronRight size={17} />
            </span>
          </NavLink>
        </div>
      </motion.section>

      {/* 5. GET STARTED BANNER */}
      <motion.div variants={itemFadeUp}>
        <div className="relative overflow-hidden rounded-[24px] border border-emerald-400/25 bg-gradient-to-r from-[#072629] via-[#06182c] to-[#06291e] p-4 sm:p-5">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5 sm:items-center">
              <div className="animate-float flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/35 bg-gradient-to-br from-sky-500/25 to-amber-400/20 text-amber-300 shadow-[0_0_20px_rgba(245,196,81,0.2)]">
                <Gift size={22} />
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-white sm:text-base">
                  Get Started with SPL LEADX
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300/75">
                  Explore campaigns and check eligibility and terms before proceeding. Your actual earnings and task progress will be reflected as backend data updates.
                </p>
              </div>
            </div>

            <NavLink
              to="/app/tasks"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-300/35 bg-emerald-400/15 px-4 py-2 text-xs font-extrabold text-emerald-300 transition hover:bg-emerald-400/25"
            >
              View Opportunities
              <ArrowUpRight size={15} />
            </NavLink>
          </div>
        </div>
      </motion.div>

      {/* 6. SUPPORT STRIP */}
      <motion.div variants={itemFadeUp}>
        <NavLink
          to="/app/support"
          className="group flex items-center justify-between gap-3 rounded-2xl border border-sky-300/20 bg-gradient-to-r from-sky-400/10 via-emerald-400/[0.04] to-transparent p-4 transition hover:border-emerald-300/35"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/15 text-sky-300">
              <CircleHelp size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Need Assistance?</p>
              <p className="text-xs text-slate-400">
                Connect with SPL LEADX support
              </p>
            </div>
          </div>

          <ArrowUpRight
            size={18}
            className="text-sky-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </NavLink>
      </motion.div>
    </motion.div>
  );
}
