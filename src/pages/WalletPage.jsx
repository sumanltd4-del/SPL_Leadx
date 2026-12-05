import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Wallet,
  ArrowDownToLine,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  CalendarDays,
  History,
  ShieldCheck,
  CreditCard,
  IndianRupee,
  ChevronRight,
  Info,
  Sparkles,
  LockKeyhole,
  Coins,
} from "lucide-react";

const cardReveal = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
};

function StatCard({ title, amount, icon: Icon, theme = "green", index = 0 }) {
  const badgeStyles = {
    green: "border-green-300/25 bg-green-400/15 text-green-300",
    gold: "border-amber-300/25 bg-amber-400/15 text-amber-300",
    cyan: "border-sky-300/25 bg-sky-400/15 text-sky-300",
  }[theme];

  return (
    <motion.div
      variants={cardReveal}
      initial="initial"
      animate="animate"
      transition={{ duration: 0.35, delay: 0.08 * index }}
      className="spl-panel group relative overflow-hidden rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:border-green-300/35"
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-sky-400/10 blur-2xl transition duration-500 group-hover:bg-green-400/15" />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          {title}
        </p>
        <div className={`rounded-xl border p-2.5 ${badgeStyles}`}>
          <Icon size={18} />
        </div>
      </div>

      <p className="relative z-10 mt-4 text-2xl font-black tracking-tight text-white sm:text-3xl">
        ₹{Number(amount || 0).toLocaleString("en-IN")}
      </p>
    </motion.div>
  );
}

/* =========================================
   3D ANIMATED COIN-BOX WALLET VISUAL
========================================= */

function AnimatedCoinVault3D() {
  return (
    <div className="spl-coin-vault relative flex h-32 w-36 shrink-0 items-center justify-center self-center sm:h-36 sm:w-40">
      <style>{`
        @keyframes splVaultFloat {
          0%, 100% {
            transform: translateY(0px) rotate(-1deg);
          }
          50% {
            transform: translateY(-7px) rotate(1.5deg);
          }
        }

        @keyframes splCoinDrop1 {
          0% {
            opacity: 0;
            transform: translate(-18px, -32px) scale(0.65) rotate(-18deg);
          }
          22% {
            opacity: 1;
          }
          75% {
            opacity: 1;
            transform: translate(-6px, 4px) scale(1) rotate(12deg);
          }
          100% {
            opacity: 0;
            transform: translate(-6px, 14px) scale(0.75) rotate(24deg);
          }
        }

        @keyframes splCoinDrop2 {
          0% {
            opacity: 0;
            transform: translate(16px, -38px) scale(0.6) rotate(20deg);
          }
          25% {
            opacity: 1;
          }
          75% {
            opacity: 1;
            transform: translate(6px, 2px) scale(1.04) rotate(-14deg);
          }
          100% {
            opacity: 0;
            transform: translate(6px, 13px) scale(0.75) rotate(-25deg);
          }
        }

        @keyframes splCoinOrbit {
          0%, 100% {
            transform: translate(24px, -18px) rotate(0deg);
          }
          50% {
            transform: translate(30px, -28px) rotate(180deg);
          }
        }

        @keyframes splSparkleTwinkle {
          0%, 100% {
            opacity: 0.35;
            transform: scale(0.8);
          }
          50% {
            opacity: 1;
            transform: scale(1.25);
          }
        }

        .spl-vault-body {
          animation: splVaultFloat 4.2s ease-in-out infinite;
        }

        .spl-coin-drop-1 {
          animation: splCoinDrop1 2.8s cubic-bezier(0.32, 0.72, 0, 1) infinite;
        }

        .spl-coin-drop-2 {
          animation: splCoinDrop2 3.2s cubic-bezier(0.32, 0.72, 0, 1) 0.9s infinite;
        }

        .spl-coin-orbit {
          animation: splCoinOrbit 4.5s ease-in-out infinite;
        }

        .spl-twinkle {
          animation: splSparkleTwinkle 2.4s ease-in-out infinite;
        }
      `}</style>

      {/* Ambient Back Glow */}
      <div className="pointer-events-none absolute inset-2 rounded-3xl bg-gradient-to-tr from-emerald-400/20 via-amber-300/15 to-sky-400/20 blur-xl" />

      {/* Sparkles */}
      <Sparkles
        size={14}
        className="spl-twinkle pointer-events-none absolute left-3 top-2 text-amber-300"
      />
      <Sparkles
        size={12}
        className="spl-twinkle pointer-events-none absolute right-3 top-4 text-emerald-300"
      />

      {/* Falling / Collecting Gold Coins */}
      <div className="spl-coin-drop-1 pointer-events-none absolute z-20 flex h-7 w-7 items-center justify-center rounded-full border border-amber-200/80 bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 text-[11px] font-black text-amber-950 shadow-[0_6px_16px_rgba(245,196,81,0.55)]">
        ₹
      </div>

      <div className="spl-coin-drop-2 pointer-events-none absolute z-20 flex h-6 w-6 items-center justify-center rounded-full border border-yellow-100/80 bg-gradient-to-br from-amber-200 via-yellow-400 to-orange-500 text-[10px] font-black text-amber-950 shadow-[0_6px_14px_rgba(251,191,36,0.5)]">
        ₹
      </div>

      <div className="spl-coin-orbit pointer-events-none absolute z-20 flex h-6 w-6 items-center justify-center rounded-full border border-emerald-200/70 bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 text-[10px] font-black text-amber-950 shadow-[0_4px_12px_rgba(245,196,81,0.45)]">
        <Coins size={12} />
      </div>

      {/* 3D Coin Box / Wallet Container */}
      <div className="spl-vault-body relative z-10 mt-5 w-28 sm:w-32">
        {/* Top Rim / Box Opening */}
        <div className="mx-auto h-3.5 w-[92%] rounded-t-xl border border-b-0 border-amber-300/45 bg-gradient-to-r from-amber-500/35 via-yellow-300/30 to-emerald-400/30 shadow-[inset_0_2px_6px_rgba(255,255,255,0.2)]" />

        {/* 3D Front Box / Vault Face */}
        <div className="relative overflow-hidden rounded-2xl border border-sky-200/30 bg-gradient-to-br from-[#163861] via-[#0b1e38] to-[#072622] p-3 shadow-[0_14px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.22)]">
          {/* Top Gloss */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/10 to-transparent" />

          {/* Gold Lock / Clasp Badge */}
          <div className="flex items-center justify-between">
            <span className="h-2 w-8 rounded-full bg-amber-300/35" />
            <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-amber-300/50 bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 shadow-sm">
              ₹
            </span>
          </div>

          {/* Center Coin Stack Slot */}
          <div className="mt-2.5 flex items-center justify-between rounded-xl border border-white/10 bg-black/35 px-2.5 py-2">
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-300">
              Vault
            </span>
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#4ade80]" />
          </div>
        </div>

        {/* Base Shadow */}
        <div className="mx-auto mt-1.5 h-2 w-24 rounded-full bg-emerald-400/20 blur-md" />
      </div>
    </div>
  );
}

/* =========================================
   WALLET PAGE
========================================= */

export default function WalletPage() {
  const [activeFilter, setActiveFilter] = useState("All");

  // Backend integration will replace these initial values.
  const walletBalance = 0;
  const totalEarnings = 0;
  const pendingRewards = 0;
  const totalWithdrawn = 0;

  // No sample transactions are displayed.
  const transactions = [];

  const filteredTransactions = transactions.filter((item) => {
    if (activeFilter === "All") return true;
    if (activeFilter === "Received") return item.type === "credit";
    return item.type === "debit";
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto min-h-screen w-full max-w-6xl space-y-6 pb-24 text-white"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-green-400/20 bg-green-400/10 px-3 py-1">
            <Sparkles size={14} className="text-green-300" />
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-green-300">
              SPL LEADX FINANCE
            </span>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-white">
            My <span className="text-green-400">Wallet</span>
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Manage your earnings and withdrawals
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-green-400/25 bg-green-400/10 px-3.5 py-2 text-xs font-bold text-green-300">
          <ShieldCheck size={15} />
          Secure Wallet
        </div>
      </div>

      {/* Main Wallet Hero Card with 3D Animated Coin Vault */}
      <div className="group relative overflow-hidden rounded-[28px] border border-sky-300/25 bg-gradient-to-br from-[#0e2a4a] via-[#08172b] to-[#06211e] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-emerald-400/12 blur-3xl transition duration-700 group-hover:bg-emerald-400/20" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-56 w-56 rounded-full bg-sky-400/12 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold text-sky-200">
                <Wallet size={19} className="text-green-300" />
                Available Balance
              </div>

              <div className="rounded-xl border border-amber-300/25 bg-amber-400/10 p-2 text-amber-300">
                <LockKeyhole size={17} />
              </div>
            </div>

            <div className="mt-5 flex items-center gap-1.5">
              <IndianRupee size={30} className="text-green-300" />
              <span className="text-5xl font-black tracking-tight text-white sm:text-6xl">
                {walletBalance.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>

            <p className="mt-2.5 text-xs text-slate-300/70">
              Your verified and withdrawable wallet balance
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                disabled
                className="spl-cta-emerald flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm"
              >
                <ArrowDownToLine size={18} />
                Withdraw
              </button>

              <button
                type="button"
                disabled
                className="spl-cta-ghost flex items-center gap-2 rounded-xl px-5 py-3.5 text-sm"
              >
                <History size={18} />
                Withdrawal History
              </button>
            </div>

            <div className="mt-5 flex items-center gap-2 text-[11px] text-amber-200/75">
              <Info size={14} className="shrink-0 text-amber-300" />
              Withdrawal service setup is pending.
            </div>
          </div>

          {/* 3D Coin Collecting Animation Box */}
          <AnimatedCoinVault3D />
        </div>
      </div>

      {/* Wallet Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Earnings"
          amount={totalEarnings}
          icon={ArrowDownLeft}
          theme="green"
          index={0}
        />

        <StatCard
          title="Pending Rewards"
          amount={pendingRewards}
          icon={Clock}
          theme="gold"
          index={1}
        />

        <StatCard
          title="Total Withdrawn"
          amount={totalWithdrawn}
          icon={ArrowUpRight}
          theme="cyan"
          index={2}
        />
      </div>

      {/* Transaction History */}
      <section className="spl-panel overflow-hidden rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Transaction History
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Track your wallet activity
            </p>
          </div>

          <div className="rounded-xl border border-sky-300/20 bg-sky-400/10 p-2.5 text-sky-300">
            <CalendarDays size={19} />
          </div>
        </div>

        {/* Filters */}
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          {["All", "Received", "Withdrawals"].map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${
                activeFilter === filter
                  ? "border-green-300/40 bg-green-400/15 text-green-300 shadow-[0_0_16px_rgba(34,197,94,0.14)]"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-sky-300/25 hover:text-white"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Transactions List / Empty State */}
        <div className="mt-3 space-y-3">
          {filteredTransactions.length > 0 ? (
            filteredTransactions.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-300/15 bg-black/30 p-4 transition hover:border-green-300/30"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      item.type === "credit"
                        ? "bg-green-400/15 text-green-300"
                        : "bg-red-500/15 text-red-400"
                    }`}
                  >
                    {item.type === "credit" ? (
                      <ArrowDownLeft size={21} />
                    ) : (
                      <ArrowUpRight size={21} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">
                      {item.title}
                    </p>

                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      {item.subtitle}
                    </p>

                    <p className="mt-1 text-[10px] text-slate-500">
                      {item.date} · {item.id}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p
                    className={`font-black ${
                      item.type === "credit"
                        ? "text-green-300"
                        : "text-red-400"
                    }`}
                  >
                    {item.type === "credit" ? "+" : "-"}₹
                    {Number(item.amount).toFixed(2)}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {item.status}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-3xl border border-dashed border-sky-300/20 bg-black/25 px-5 py-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-green-300/20 bg-green-400/10">
                <History size={26} className="text-green-300/80" />
              </div>

              <h3 className="mt-4 font-bold text-white">
                No transactions yet
              </h3>

              <p className="mx-auto mt-2 max-w-xs text-xs leading-5 text-slate-400">
                Your campaign rewards and withdrawal records will appear here once wallet services are connected.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Withdrawal Information */}
      <section className="spl-panel rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-amber-300/25 bg-amber-400/10 p-3 text-amber-300">
            <CreditCard size={21} />
          </div>

          <div>
            <h3 className="font-bold text-white">
              Withdrawal Information
            </h3>

            <p className="mt-0.5 text-xs text-slate-400">
              Secure and verified payouts
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { name: "UPI Transfer", detail: "UPI ID" },
            { name: "Bank Transfer", detail: "Bank Account" },
            { name: "Eligible Gift Codes", detail: "If supported" },
          ].map((method) => (
            <div
              key={method.name}
              className="rounded-2xl border border-sky-300/15 bg-black/25 p-4 transition hover:border-green-300/30"
            >
              <p className="text-sm font-bold text-white">
                {method.name}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {method.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-xs font-semibold text-amber-200">
          <Clock size={15} className="shrink-0 text-amber-300" />
          Withdrawal system setup pending
          <ChevronRight size={15} className="ml-auto" />
        </div>

        <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-400">
          <Info size={15} className="mt-0.5 shrink-0 text-sky-300" />
          Minimum withdrawal limits, KYC verification and payout processing timelines will be configured before launch.
        </p>
      </section>

      {/* Security Footer */}
      <div className="flex items-center justify-center gap-2 pb-2 text-[11px] text-slate-500">
        <ShieldCheck size={14} className="text-green-400" />
        SPL LEADX Secure Wallet
      </div>
    </motion.div>
  );
}
