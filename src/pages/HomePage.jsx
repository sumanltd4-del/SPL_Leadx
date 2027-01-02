
import React, { useEffect, useState } from "react";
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
  Coins,
  Gift,
  RefreshCw,
  Clock3,
  AlertCircle,
} from "lucide-react";
import {useCurrentMemberName} from "../hooks/useCurrentMemberName";
import { useAuth } from "../context/AuthContext.jsx";
import { LevelMiniCard } from "../components/levels/LevelUI";
import AndroidAppDownload from "../components/AndroidAppDownload";
import { supabase } from "../lib/supabase";

const EMPTY_DASHBOARD = {
  availableBalance: null, totalEarnings: null, approvedLeads: null,
  pendingLeads: null, referralsCount: null,
};

function dashboardNumber(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function dashboardCount(result) {
  if (!result || result.error) return null;
  return Number.isSafeInteger(result.count) && result.count >= 0 ? result.count : null;
}

function formatDashboardValue(value, currency = false) {
  if (value === null || value === undefined) return "—";
  return (currency ? "₹" : "") + value.toLocaleString("en-IN",
    currency ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});
}

async function readDashboardSummary(client, userId, signal) {
  if (!userId) return { ...EMPTY_DASHBOARD };
  const reads = [
    () => client.from("wallet_accounts").select("balance,total_earned")
      .eq("user_id", userId).maybeSingle().abortSignal(signal),
    () => client.from("lead_submissions").select("id", { count: "exact", head: true })
      .eq("partner_user_id", userId).eq("status", "approved").abortSignal(signal),
    () => client.from("lead_submissions").select("id", { count: "exact", head: true })
      .eq("partner_user_id", userId).in("status", ["pending", "in_progress"]).abortSignal(signal),
    () => client.from("referral_relationships").select("id", { count: "exact", head: true })
      .eq("referrer_user_id", userId).abortSignal(signal),
  ];
  const responses = await Promise.allSettled(reads.map((read) => Promise.resolve().then(read)));
  const [wallet, approved, pending, referrals] = responses.map((response) =>
    response.status === "fulfilled" ? response.value : null);
  return {
    availableBalance: wallet && !wallet.error ? dashboardNumber(wallet.data?.balance) : null,
    totalEarnings: wallet && !wallet.error ? dashboardNumber(wallet.data?.total_earned) : null,
    approvedLeads: dashboardCount(approved),
    pendingLeads: dashboardCount(pending),
    referralsCount: dashboardCount(referrals),
  };
}

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
  },
};

/* =========================================
   RIGHT-SIDE 3D COIN-BOX VAULT ANIMATION
========================================= */

function CompactCoinVault3D() {
  return (
    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28">
      <style>{`
        @keyframes splHomeVaultFloat {
          0%, 100% {
            transform: translateY(0px) rotate(-1deg);
          }
          50% {
            transform: translateY(-5px) rotate(1.5deg);
          }
        }

        @keyframes splHomeCoinDropA {
          0% {
            opacity: 0;
            transform: translate(-12px, -24px) scale(0.6) rotate(-14deg);
          }
          25% {
            opacity: 1;
          }
          75% {
            opacity: 1;
            transform: translate(-4px, 2px) scale(0.96) rotate(10deg);
          }
          100% {
            opacity: 0;
            transform: translate(-4px, 10px) scale(0.7) rotate(18deg);
          }
        }

        @keyframes splHomeCoinDropB {
          0% {
            opacity: 0;
            transform: translate(12px, -28px) scale(0.6) rotate(16deg);
          }
          25% {
            opacity: 1;
          }
          75% {
            opacity: 1;
            transform: translate(5px, 1px) scale(0.96) rotate(-12deg);
          }
          100% {
            opacity: 0;
            transform: translate(5px, 10px) scale(0.7) rotate(-20deg);
          }
        }

        .spl-home-vault-float {
          animation: splHomeVaultFloat 4s ease-in-out infinite;
        }

        .spl-home-coin-a {
          animation: splHomeCoinDropA 2.7s ease-in-out infinite;
        }

        .spl-home-coin-b {
          animation: splHomeCoinDropB 3.1s ease-in-out 0.9s infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .spl-home-vault-float, .spl-home-coin-a, .spl-home-coin-b { animation: none !important; }
        }
      `}</style>

      <div className="pointer-events-none absolute inset-1 rounded-full bg-gradient-to-tr from-emerald-400/25 via-amber-300/20 to-sky-400/25 blur-lg" />

      <span className="spl-home-coin-a pointer-events-none absolute z-20 flex h-5 w-5 items-center justify-center rounded-full border border-amber-100/80 bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 text-[9px] font-black text-amber-950 shadow-md">
        ₹
      </span>

      <span className="spl-home-coin-b pointer-events-none absolute z-20 flex h-5 w-5 items-center justify-center rounded-full border border-yellow-100/80 bg-gradient-to-br from-amber-200 via-yellow-400 to-orange-500 text-[9px] font-black text-amber-950 shadow-md">
        <Coins size={10} />
      </span>

      <div className="spl-home-vault-float relative z-10 mt-3 w-20 sm:w-24">
        <div className="mx-auto h-2.5 w-[90%] rounded-t-lg border border-b-0 border-amber-300/45 bg-gradient-to-r from-amber-500/40 via-yellow-300/35 to-emerald-400/35" />

        <div className="relative overflow-hidden rounded-xl border border-sky-200/35 bg-gradient-to-br from-[#163861] via-[#0b1e38] to-[#072622] p-2 shadow-[0_10px_22px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.22)]">
          <div className="flex items-center justify-between">
            <span className="h-1.5 w-6 rounded-full bg-amber-300/40" />
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-amber-300 to-amber-500 text-[10px] font-black text-amber-950">
              ₹
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between rounded-lg bg-black/40 px-2 py-1">
            <span className="text-[8px] font-extrabold uppercase tracking-wider text-emerald-300">
              LEADX
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#4ade80]" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================
   HOME PAGE (/app)
========================================= */

export default function HomePage() {
  const { user, accountStatusLoading } = useAuth();

  const name=useCurrentMemberName(user?.id,"home");
  const firstName = name.split(/\s+/)[0] || "Partner";

  const userId = user?.id;
  const [summary, setSummary] = useState(null);
  const [revision, setRevision] = useState(0);
  const current = !accountStatusLoading && summary?.userId === userId && summary?.revision === revision ? summary : null;
  const loading = !current && Boolean(userId);
  const values = current?.values || EMPTY_DASHBOARD;
  const unavailable = Boolean(current) && Object.values(values).some((value) => value === null);

  useEffect(() => {
    if (!userId || accountStatusLoading) return;
    const controller = new AbortController();
    readDashboardSummary(supabase, userId, controller.signal).then((data) => {
      if (!controller.signal.aborted) setSummary({ userId, revision, values: data, checkedAt: new Date() });
    });
    return () => controller.abort();
  }, [userId, revision, accountStatusLoading]);

  useEffect(() => {
    if (!userId) return;
    const refresh = () => setRevision((value) => value + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [userId]);

  const overviewCards = [
    {
      label: "Total Earnings",
      value: formatDashboardValue(values.totalEarnings, true),
      subtitle: "Earned rewards",
      to: "/app/wallet",
      icon: TrendingUp,
      cardBg:
        "bg-gradient-to-br from-[#092b28] via-[#071929] to-[#050e1c] border-emerald-400/25",
      badgeStyle: "bg-emerald-400/15 text-emerald-300 border-emerald-300/25",
    },
    {
      label: "Approved Leads",
      value: formatDashboardValue(values.approvedLeads),
      subtitle: "Successfully reviewed",
      to: "/app/leads",
      icon: BriefcaseBusiness,
      cardBg:
        "bg-gradient-to-br from-[#12204a] via-[#09162e] to-[#050c1a] border-sky-400/25",
      badgeStyle: "bg-sky-400/15 text-sky-300 border-sky-300/25",
    },
    {
      label: "My Referrals",
      value: formatDashboardValue(values.referralsCount),
      subtitle: "Registered referrals",
      to: "/app/referrals",
      icon: Users,
      cardBg:
        "bg-gradient-to-br from-[#332009] via-[#1c1409] to-[#080c14] border-amber-400/30",
      badgeStyle: "bg-amber-400/15 text-amber-300 border-amber-300/25",
    },
    {
      label: "Leads in Progress",
      value: formatDashboardValue(values.pendingLeads),
      subtitle: "Awaiting review",
      to: "/app/leads",
      icon: Clock3,
      cardBg: "bg-gradient-to-br from-[#252019] via-[#111929] to-[#080c14] border-amber-300/25",
      badgeStyle: "bg-amber-400/15 text-amber-200 border-amber-300/25",
    },
  ];

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-6xl space-y-5 pb-20 text-white"
    >
      <NavLink to="/app/insights" className="group flex flex-wrap items-center gap-4 rounded-2xl border border-emerald-300/20 bg-gradient-to-r from-[#12332c] to-[#0c1728] p-4 transition-colors hover:border-emerald-300/50 focus-visible:outline-2 focus-visible:outline-emerald-300 sm:p-5">
        <span className="rounded-xl bg-emerald-300/10 p-3 text-emerald-300"><TrendingUp size={24}/></span>
        <span className="min-w-0 flex-1"><span className="block text-base font-bold text-white">Partner intelligence</span><span className="mt-1 block text-xs text-slate-300 sm:text-sm">Earning trends, monthly goals and campaign recommendations</span></span>
        <ChevronRight size={20} className="text-emerald-300"/>
      </NavLink>
      <LevelMiniCard />
      {/* 1. COMPACT WALLET CARD */}
      <motion.div variants={itemFadeUp}>
        <div className="group relative overflow-hidden rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-[#092c27] via-[#081933] to-[#040b17] p-4 shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:p-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-400/15 blur-2xl" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-300/30 bg-emerald-400/15 text-emerald-300">
                <Wallet size={18} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-white sm:text-sm">
                  My Wallet
                </p>
                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-300/75">
                  SPL LEADX WALLET
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
              <ShieldCheck size={12} />
              Secure
            </span>
          </div>

          <div className="relative z-10 mt-4 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-200/70">
                Available Balance
              </p>

              <div className="mt-1 flex items-center gap-1.5">
                <span className="min-w-0 break-words text-2xl font-black tracking-tight text-white sm:text-4xl">
                  {formatDashboardValue(values.availableBalance, true)}
                </span>

                <Sparkles
                  size={17}
                  className="animate-coin-bob shrink-0 text-amber-300"
                />
              </div>

              <p className="mt-1 text-[11px] text-slate-300/70">
                Your SPL LEADX earnings in one place
              </p>
            </div>

            <CompactCoinVault3D />
          </div>

          <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5">
            <NavLink
              to="/app/withdrawal"
              className="spl-cta-emerald inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <ArrowDownToLine size={14} />
              Withdraw
            </NavLink>

            <NavLink
              to="/app/withdrawal#withdrawal-history"
              className="spl-cta-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
            >
              Withdrawal History
            </NavLink>

            <NavLink
              to="/app/wallet"
              aria-label="Open Wallet"
              className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-300/30 bg-emerald-400/15 text-emerald-300 transition hover:bg-emerald-400/25"
            >
              <ArrowUpRight size={15} />
            </NavLink>
          </div>
        </div>
      </motion.div>

      {/* 2. COMPACT ROCKET WELCOME BANNER */}
      <motion.div variants={itemFadeUp}>
        <div className="relative flex items-center justify-between gap-3 overflow-hidden rounded-3xl border border-sky-300/25 bg-gradient-to-r from-[#06233b] via-[#082f42] to-[#07362b] p-4 shadow-[0_14px_35px_rgba(0,0,0,0.38)] sm:p-5">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-200">
              <Crown size={11} className="text-amber-300" />
              Welcome to SPL LEADX
            </span>

            <h2 className="mt-2 text-lg font-black tracking-tight text-white sm:text-xl">
              Hello, {firstName}! 👋
            </h2>

            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-200/75">
              Discover new campaigns, complete eligible tasks and grow your earnings with SPL LEADX.
            </p>

            <NavLink
              to="/app/tasks"
              className="spl-cta-emerald mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
            >
              Explore Tasks
              <ArrowUpRight size={14} />
            </NavLink>
          </div>

          <div className="animate-float relative flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-emerald-300/25 bg-gradient-to-br from-sky-400/20 to-emerald-400/20 sm:h-24 sm:w-24">
            <Rocket
              size={34}
              className="rotate-45 text-emerald-300 drop-shadow-[0_0_12px_rgba(74,222,128,0.5)]"
            />
            <Sparkles
              size={13}
              className="animate-coin-bob absolute right-2 top-2 text-amber-300"
            />
          </div>
        </div>
      </motion.div>

      {/* 3. YOUR OVERVIEW */}
      <motion.section variants={itemFadeUp}>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <Sparkles size={14} className="text-amber-300" />
              <h2 className="text-base font-extrabold text-white sm:text-lg">
                Your Overview
              </h2>
            </div>
            <p className="text-[11px] text-slate-400">
              Your activity summary
            </p>
          </div>

          <button type="button" disabled={loading || accountStatusLoading} onClick={() => setRevision((value) => value + 1)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-bold text-emerald-300 disabled:opacity-50">
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>

        <p role="status" className="mb-3 text-xs leading-5 text-slate-400">
          {loading || accountStatusLoading ? "Loading your latest activity…" : current ? "Updated " + current.checkedAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) + " IST" : "Activity unavailable"}
        </p>
        {unavailable && <p role="alert" className="mb-3 flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-xs text-amber-200"><AlertCircle size={15} className="shrink-0" /> Some data could not be verified. Refresh to try again; unavailable figures are shown as —.</p>}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
          {overviewCards.map((card) => {
            const Icon = card.icon;

            return (
              <NavLink
                key={card.label}
                to={card.to}
                className={`min-w-0 relative overflow-hidden rounded-2xl border p-3 transition duration-200 hover:-translate-y-0.5 sm:p-4 ${card.cardBg}`}
              >
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border sm:h-9 sm:w-9 ${card.badgeStyle}`}
                >
                  <Icon size={16} />
                </div>

                <p className="mt-3 break-words text-base font-black tracking-tight text-white sm:text-xl">
                  {card.value}
                </p>

                <p className="mt-0.5 text-[11px] font-bold text-slate-100 sm:text-xs">
                  {card.label}
                </p>

                <p className="mt-0.5 hidden truncate text-[10px] text-slate-400 sm:block">
                  {card.subtitle}
                </p>
              </NavLink>
            );
          })}
        </div>
      </motion.section>

      {/* 4. QUICK ACCESS */}
      <motion.section variants={itemFadeUp}>
        <div className="mb-3">
          <div className="flex items-center gap-1.5">
            <Sparkles size={14} className="text-amber-300" />
            <h2 className="text-base font-extrabold text-white sm:text-lg">
              Quick Access
            </h2>
          </div>
          <p className="text-[11px] text-slate-400">
            Continue where you left off
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3.5">
          <NavLink
            to="/app/tasks"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-gradient-to-r from-[#072926] via-[#071829] to-[#050d1a] p-3.5 transition hover:border-emerald-300/45 sm:p-4"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-300/30 bg-emerald-400/15 text-emerald-300">
                <BriefcaseBusiness size={18} />
              </div>
              <div>
                <h3 className="text-xs font-extrabold text-white sm:text-sm">
                  Explore Campaigns
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Discover available earning opportunities.
                </p>
              </div>
            </div>

            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-300/25 bg-emerald-400/10 text-emerald-300 transition group-hover:translate-x-0.5">
              <ChevronRight size={15} />
            </span>
          </NavLink>

          <NavLink
            to="/app/leads"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-sky-400/25 bg-gradient-to-r from-[#09233d] via-[#071629] to-[#050d1a] p-3.5 transition hover:border-sky-300/45 sm:p-4"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-300/30 bg-sky-400/15 text-sky-300">
                <ClipboardList size={18} />
              </div>
              <div>
                <h3 className="text-xs font-extrabold text-white sm:text-sm">
                  Track My Leads
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Check submitted leads and their status.
                </p>
              </div>
            </div>

            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sky-300/25 bg-sky-400/10 text-sky-300 transition group-hover:translate-x-0.5">
              <ChevronRight size={15} />
            </span>
          </NavLink>
        </div>
      </motion.section>

      {/* 5. GET STARTED BANNER */}
      <motion.div variants={itemFadeUp}>
        <div className="flex items-center gap-3.5 rounded-2xl border border-emerald-400/25 bg-gradient-to-r from-[#072629] via-[#06182c] to-[#06291e] p-3.5 sm:p-4">
          <div className="animate-float flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/35 bg-gradient-to-br from-sky-500/25 to-amber-400/20 text-amber-300">
            <Gift size={20} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-xs font-extrabold text-white sm:text-sm">
              Get Started with SPL LEADX
            </h3>
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-300/75">
              Explore campaigns and check eligibility and terms before proceeding.
            </p>
            <NavLink
              to="/app/tasks"
              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-300 hover:text-emerald-200"
            >
              View Opportunities <ArrowUpRight size={12} />
            </NavLink>
          </div>
        </div>
      </motion.div>

      {/* 6. SUPPORT STRIP */}
      <motion.div variants={itemFadeUp}>
        <NavLink
          to="/app/support"
          className="group flex items-center justify-between gap-3 rounded-2xl border border-sky-300/20 bg-gradient-to-r from-sky-400/10 via-emerald-400/[0.04] to-transparent p-3.5 transition hover:border-emerald-300/35"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/15 text-sky-300">
              <CircleHelp size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-white sm:text-sm">
                Need Assistance?
              </p>
              <p className="text-[11px] text-slate-400">
                Connect with SPL LEADX support
              </p>
            </div>
          </div>

          <ArrowUpRight
            size={16}
            className="text-sky-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </NavLink>
      </motion.div>

      <motion.div variants={itemFadeUp}>
        <AndroidAppDownload />
      </motion.div>
    </motion.div>
  );
}
