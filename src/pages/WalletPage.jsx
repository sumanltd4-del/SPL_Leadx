
import React, { useState } from "react";
import {
  Wallet,
  ArrowDownToLine,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  CheckCircle2,
  CalendarDays,
  History,
  ShieldCheck,
  CreditCard,
  IndianRupee,
  ChevronRight,
  Info,
} from "lucide-react";

const initialTransactions = [
  {
    id: "SLX-1001",
    title: "Campaign Reward",
    subtitle: "Account Opening Campaign",
    amount: 150,
    type: "credit",
    status: "Received",
    date: "Sample transaction",
  },
  {
    id: "SLX-1002",
    title: "Withdrawal Request",
    subtitle: "UPI Withdrawal",
    amount: 200,
    type: "debit",
    status: "Pending",
    date: "Sample transaction",
  },
];

function StatCard({ title, amount, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className={`rounded-xl p-2 ${color}`}>
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-4 text-2xl font-bold text-white">
        ₹{amount.toLocaleString("en-IN")}
      </p>
    </div>
  );
}

export default function WalletPage() {
  const [activeFilter, setActiveFilter] = useState("All");

  const transactions = initialTransactions.filter((item) => {
    if (activeFilter === "All") return true;
    if (activeFilter === "Received") return item.type === "credit";
    return item.type === "debit";
  });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-10 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">My Wallet</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage your earnings and withdrawals
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-300">
          <ShieldCheck size={15} />
          Secure Wallet
        </div>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-amber-400/20 bg-gradient-to-br from-[#273754] via-[#17243c] to-[#101323] p-6 sm:p-8">
        <div className="absolute -right-10 -top-12 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-sm text-amber-200">
            <Wallet size={18} />
            Available Balance
          </div>

          <div className="mt-4 flex items-center gap-2">
            <IndianRupee size={30} className="text-amber-300" />
            <span className="text-4xl font-black tracking-tight sm:text-5xl">
              0.00
            </span>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Actual wallet balance will appear after backend integration.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              disabled
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-3 text-sm font-bold text-slate-950 opacity-70"
            >
              <ArrowDownToLine size={18} />
              Withdraw
            </button>

            <button
              type="button"
              disabled
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white opacity-70"
            >
              <History size={18} />
              Withdrawal History
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Earnings"
          amount={0}
          icon={ArrowDownLeft}
          color="bg-emerald-400/10 text-emerald-300"
        />
        <StatCard
          title="Pending Rewards"
          amount={0}
          icon={Clock}
          color="bg-amber-400/10 text-amber-300"
        />
        <StatCard
          title="Total Withdrawn"
          amount={0}
          icon={ArrowUpRight}
          color="bg-blue-400/10 text-blue-300"
        />
      </div>

      <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Transaction History</h2>
            <p className="mt-1 text-xs text-slate-400">
              Track your wallet activity
            </p>
          </div>
          <CalendarDays size={20} className="text-slate-400" />
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          {["All", "Received", "Withdrawals"].map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                activeFilter === filter
                  ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                  : "border-white/10 text-slate-400 hover:bg-white/5"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="mt-3 space-y-3">
          {transactions.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b1220] p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    item.type === "credit"
                      ? "bg-emerald-400/10 text-emerald-300"
                      : "bg-red-400/10 text-red-300"
                  }`}
                >
                  {item.type === "credit" ? (
                    <ArrowDownLeft size={21} />
                  ) : (
                    <ArrowUpRight size={21} />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {item.title}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {item.subtitle}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-600">
                    {item.date} · {item.id}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p
                  className={`font-bold ${
                    item.type === "credit"
                      ? "text-emerald-300"
                      : "text-red-300"
                  }`}
                >
                  {item.type === "credit" ? "+" : "-"}₹
                  {item.amount.toFixed(2)}
                </p>
                <p
                  className={`mt-1 text-xs ${
                    item.status === "Received"
                      ? "text-emerald-300"
                      : "text-amber-300"
                  }`}
                >
                  {item.status}
                </p>
              </div>
            </div>
          ))}

          {transactions.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center">
              <History className="mx-auto h-8 w-8 text-slate-500" />
              <p className="mt-3 text-sm text-slate-400">
                No transactions found.
              </p>
            </div>
          )}
        </div>

        <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-slate-500">
          <Info size={15} className="mt-0.5 shrink-0" />
          Sample entries are for interface preview only. Real transactions
          will be loaded securely from the database.
        </p>
      </section>

      <section className="rounded-2xl border border-blue-400/15 bg-blue-400/[0.05] p-5">
        <div className="flex items-center gap-3">
          <CreditCard className="text-blue-300" size={21} />
          <h3 className="font-semibold">Withdrawal Information</h3>
        </div>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Withdrawal methods will include UPI, bank transfer and eligible
          Google Play redeem codes. Minimum limits, verification and
          processing timelines will be configured before launch.
        </p>
        <div className="mt-3 flex items-center gap-2 text-xs text-blue-300">
          <Clock size={15} />
          Withdrawal system setup pending
          <ChevronRight size={15} />
        </div>
      </section>
    </div>
  );
}
