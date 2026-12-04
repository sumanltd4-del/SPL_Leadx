
import React, { useState } from "react";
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
} from "lucide-react";

function StatCard({ title, amount, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111111] p-5 transition hover:border-yellow-500/30">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">{title}</p>
        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-black text-white">
        ₹{Number(amount || 0).toLocaleString("en-IN")}
      </p>
    </div>
  );
}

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
    <div className="mx-auto min-h-screen w-full max-w-6xl space-y-6 pb-28 text-white">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Sparkles size={16} className="text-yellow-400" />
            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-yellow-400">
              SPL LEADX FINANCE
            </span>
          </div>

          <h1 className="text-3xl font-black tracking-tight">
            My <span className="text-yellow-400">Wallet</span>
          </h1>

          <p className="mt-1 text-sm text-gray-400">
            Manage your earnings and withdrawals
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-2 text-xs font-semibold text-green-400">
          <ShieldCheck size={15} />
          Secure Wallet
        </div>
      </div>

      {/* Main Wallet Card */}
      <div className="group relative overflow-hidden rounded-[28px] border border-yellow-500/20 bg-gradient-to-br from-[#28200d] via-[#151515] to-[#080808] p-6 shadow-2xl sm:p-8">

        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-yellow-500/10 blur-3xl transition duration-700 group-hover:bg-yellow-500/20" />

        <div className="pointer-events-none absolute -bottom-24 left-10 h-48 w-48 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-yellow-200">
              <Wallet size={19} />
              Available Balance
            </div>

            <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-2 text-yellow-400">
              <LockKeyhole size={17} />
            </div>
          </div>

          <div className="mt-5 flex items-center gap-1">
            <IndianRupee size={30} className="text-yellow-400" />

            <span className="text-5xl font-black tracking-tight text-white sm:text-6xl">
              {walletBalance.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>

          <p className="mt-3 text-xs text-gray-400">
            Your verified and withdrawable wallet balance
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              disabled
              className="flex cursor-not-allowed items-center gap-2 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 px-6 py-3.5 text-sm font-black text-black opacity-60"
            >
              <ArrowDownToLine size={18} />
              Withdraw
            </button>

            <button
              type="button"
              disabled
              className="flex cursor-not-allowed items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3.5 text-sm font-semibold text-white opacity-60"
            >
              <History size={18} />
              Withdrawal History
            </button>
          </div>

          <div className="mt-5 flex items-center gap-2 text-[11px] text-yellow-200/60">
            <Info size={14} />
            Withdrawal service setup is pending.
          </div>
        </div>
      </div>

      {/* Wallet Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Earnings"
          amount={totalEarnings}
          icon={ArrowDownLeft}
          color="bg-green-500/10 text-green-400"
        />

        <StatCard
          title="Pending Rewards"
          amount={pendingRewards}
          icon={Clock}
          color="bg-yellow-500/10 text-yellow-400"
        />

        <StatCard
          title="Total Withdrawn"
          amount={totalWithdrawn}
          icon={ArrowUpRight}
          color="bg-blue-500/10 text-blue-400"
        />
      </div>

      {/* Transaction History */}
      <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#111111] p-5 sm:p-6">

        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-white">
              Transaction History
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Track your wallet activity
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
            <CalendarDays size={19} className="text-yellow-400" />
          </div>
        </div>

        {/* Filters */}
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          {["All", "Received", "Withdrawals"].map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`shrink-0 rounded-full border px-4 py-2.5 text-xs font-bold transition ${
                activeFilter === filter
                  ? "border-yellow-400/40 bg-yellow-400/10 text-yellow-400"
                  : "border-white/10 bg-white/[0.02] text-gray-400 hover:bg-white/5"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Transactions */}
        <div className="mt-3 space-y-3">
          {filteredTransactions.length > 0 ? (
            filteredTransactions.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/30 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      item.type === "credit"
                        ? "bg-green-500/10 text-green-400"
                        : "bg-red-500/10 text-red-400"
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

                    <p className="mt-1 truncate text-xs text-gray-500">
                      {item.subtitle}
                    </p>

                    <p className="mt-1 text-[10px] text-gray-600">
                      {item.date} · {item.id}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p
                    className={`font-black ${
                      item.type === "credit"
                        ? "text-green-400"
                        : "text-red-400"
                    }`}
                  >
                    {item.type === "credit" ? "+" : "-"}₹
                    {Number(item.amount).toFixed(2)}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    {item.status}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-3xl border border-dashed border-white/10 bg-black/20 px-5 py-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-yellow-500/10 bg-yellow-500/5">
                <History size={26} className="text-yellow-500/60" />
              </div>

              <h3 className="mt-4 font-bold text-white">
                No transactions yet
              </h3>

              <p className="mx-auto mt-2 max-w-xs text-xs leading-5 text-gray-500">
                Your campaign rewards and withdrawal records will appear here once wallet services are connected.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Withdrawal Information */}
      <section className="rounded-3xl border border-yellow-500/15 bg-gradient-to-br from-[#19160e] to-[#101010] p-5 sm:p-6">

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-yellow-500/10 p-3">
            <CreditCard size={21} className="text-yellow-400" />
          </div>

          <div>
            <h3 className="font-bold text-white">
              Withdrawal Information
            </h3>

            <p className="mt-1 text-xs text-gray-500">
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
              className="rounded-2xl border border-white/10 bg-black/20 p-4"
            >
              <p className="text-sm font-bold text-white">
                {method.name}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                {method.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-yellow-500/10 bg-yellow-500/5 p-3 text-xs text-yellow-300">
          <Clock size={15} />
          Withdrawal system setup pending
          <ChevronRight size={15} className="ml-auto" />
        </div>

        <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-gray-500">
          <Info size={15} className="mt-0.5 shrink-0" />
          Minimum withdrawal limits, KYC verification and payout processing timelines will be configured before launch.
        </p>
      </section>

      {/* Security Footer */}
      <div className="flex items-center justify-center gap-2 pb-3 text-[11px] text-gray-600">
        <ShieldCheck size={14} />
        SPL LEADX Secure Wallet
      </div>
    </div>
  );
}
