
import React, { useCallback, useEffect, useState } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Users,
  Search,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  ChevronLeft,
  ChevronRight,
  History,
  AlertCircle,
  Loader2,
  IndianRupee,
  LayoutDashboard,
} from "lucide-react";

import {
  supabase,
  isSupabaseConfigured,
} from "../../lib/supabase";

const PAGE_SIZE = 50;

const formatINR = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusStyle = (status) => {
  switch (String(status || "").toLowerCase()) {
    case "completed":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    case "pending":
      return "bg-amber-500/10 text-amber-400 border-amber-500/20";
    case "failed":
      return "bg-red-500/10 text-red-400 border-red-500/20";
    default:
      return "bg-slate-500/10 text-slate-400 border-slate-500/20";
  }
};

const StatCard = ({ title, value, icon: Icon, description }) => (
  <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm text-slate-400">{title}</p>
        <h3 className="mt-2 text-xl font-bold text-white sm:text-2xl">
          {value}
        </h3>
      </div>

      <div className="rounded-xl bg-indigo-500/10 p-3">
        <Icon size={22} className="text-indigo-400" />
      </div>
    </div>

    {description && (
      <p className="mt-3 text-xs text-slate-500">{description}</p>
    )}
  </div>
);

const EmptyState = ({ message }) => (
  <div className="flex flex-col items-center justify-center py-14 text-center">
    <History size={34} className="mb-3 text-slate-600" />
    <p className="text-sm text-slate-400">{message}</p>
  </div>
);

const ErrorState = ({ message, onRetry }) => (
  <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5">
    <div className="flex items-center gap-2 text-red-400">
      <AlertCircle size={18} />
      <span className="font-semibold">Unable to load data</span>
    </div>

    <p className="mt-2 break-words text-sm text-slate-400">{message}</p>

    <button
      onClick={onRetry}
      className="mt-4 rounded-lg bg-red-500/10 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/20"
    >
      Try Again
    </button>
  </div>
);

export default function WalletManagementPage() {
  const [activeTab, setActiveTab] = useState("overview");

  const [overview, setOverview] = useState(null);
  const [transactions, setTransactions] = useState([]);

  const [accountSearch, setAccountSearch] = useState("");
  const [transactionSearch, setTransactionSearch] = useState("");

  const [accountPage, setAccountPage] = useState(0);
  const [transactionPage, setTransactionPage] = useState(0);

  const [overviewLoading, setOverviewLoading] = useState(true);
  const [transactionLoading, setTransactionLoading] = useState(false);

  const [overviewError, setOverviewError] = useState("");
  const [transactionError, setTransactionError] = useState("");

  const [transactionCount, setTransactionCount] = useState(0);

  const [refreshing, setRefreshing] = useState(false);

  const fetchOverview = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setOverviewError("Supabase is not configured.");
      setOverviewLoading(false);
      return;
    }

    setOverviewLoading(true);
    setOverviewError("");

    try {
      const { data, error } = await supabase.rpc(
        "admin_get_wallet_overview",
        {
          p_search: accountSearch.trim() || null,
          p_limit: PAGE_SIZE,
          p_offset: accountPage * PAGE_SIZE,
        }
      );

      if (error) throw error;

      setOverview(data || null);
    } catch (error) {
      setOverviewError(error.message || "Failed to load wallet overview.");
    } finally {
      setOverviewLoading(false);
    }
  }, [accountSearch, accountPage]);

  const fetchTransactions = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setTransactionError("Supabase is not configured.");
      setTransactionLoading(false);
      return;
    }

    setTransactionLoading(true);
    setTransactionError("");

    try {
      const { data, error } = await supabase.rpc(
        "admin_get_wallet_transactions",
        {
          p_search: transactionSearch.trim() || null,
          p_limit: PAGE_SIZE,
          p_offset: transactionPage * PAGE_SIZE,
        }
      );

      if (error) throw error;

      setTransactions(data?.transactions || []);
      setTransactionCount(Number(data?.total_count || 0));
    } catch (error) {
      setTransactionError(
        error.message || "Failed to load transaction history."
      );
    } finally {
      setTransactionLoading(false);
    }
  }, [transactionSearch, transactionPage]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const refreshAll = async () => {
    setRefreshing(true);

    await Promise.all([
      fetchOverview(),
      fetchTransactions(),
    ]);

    setRefreshing(false);
  };

  const accounts = overview?.accounts || [];

  const accountCount = Number(
    overview?.total_count || 0
  );

  const transactionTotalPages = Math.max(
    1,
    Math.ceil(transactionCount / PAGE_SIZE)
  );

  const accountTotalPages = Math.max(
    1,
    Math.ceil(accountCount / PAGE_SIZE)
  );

  const tabs = [
    {
      id: "overview",
      label: "Wallet Overview",
      icon: LayoutDashboard,
    },
    {
      id: "transactions",
      label: "Transaction History",
      icon: History,
    },
  ];

  return (
    <div className="min-h-screen space-y-6 bg-[#080d18] p-4 text-white sm:p-6 lg:p-8">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Wallet className="text-indigo-400" size={25} />
            <h1 className="text-2xl font-bold sm:text-3xl">
              Wallet & Earnings
            </h1>
          </div>

          <p className="mt-2 text-sm text-slate-400">
            Monitor partner wallets, earnings and transactions.
          </p>
        </div>

        <button
          onClick={refreshAll}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh Data
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total Wallet Balance"
          value={formatINR(overview?.total_balance)}
          icon={Wallet}
          description="Current balance across all wallet accounts"
        />

        <StatCard
          title="Total Earnings"
          value={formatINR(overview?.total_earned)}
          icon={TrendingUp}
          description="Total earned by partners"
        />

        <StatCard
          title="Total Withdrawn"
          value={formatINR(overview?.total_withdrawn)}
          icon={TrendingDown}
          description="Total recorded withdrawals"
        />

        <StatCard
          title="Wallet Accounts"
          value={Number(overview?.total_accounts || 0).toLocaleString("en-IN")}
          icon={Users}
          description="Total wallet accounts"
        />

      </div>

      {/* TABS */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${
                active
                  ? "bg-indigo-500 text-white"
                  : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={17} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* WALLET OVERVIEW */}
      {activeTab === "overview" && (
        <section className="space-y-4">

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">
                Partner Wallet Accounts
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Search and monitor partner wallet balances.
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                type="search"
                value={accountSearch}
                onChange={(e) => {
                  setAccountSearch(e.target.value);
                  setAccountPage(0);
                }}
                placeholder="Search name or account ID..."
                className="w-full rounded-xl border border-white/10 bg-[#111827] py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {overviewError ? (
            <ErrorState
              message={overviewError}
              onRetry={fetchOverview}
            />
          ) : overviewLoading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-400">
              <Loader2 className="animate-spin" size={22} />
              Loading wallet accounts...
            </div>
          ) : accounts.length === 0 ? (
            <EmptyState message="No wallet accounts found." />
          ) : (
            <>
              {/* DESKTOP TABLE */}
              <div className="hidden overflow-hidden rounded-2xl border border-white/10 bg-[#111827] md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase text-slate-400">
                      <tr>
                        <th className="px-5 py-4">Partner</th>
                        <th className="px-5 py-4">Account ID</th>
                        <th className="px-5 py-4">Balance</th>
                        <th className="px-5 py-4">Total Earned</th>
                        <th className="px-5 py-4">Withdrawn</th>
                        <th className="px-5 py-4">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-white/5">
                      {accounts.map((account) => (
                        <tr
                          key={account.user_id}
                          className="hover:bg-white/[0.025]"
                        >
                          <td className="px-5 py-4">
                            <p className="font-medium text-white">
                              {account.full_name || "Unknown Partner"}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {account.user_id}
                            </p>
                          </td>

                          <td className="px-5 py-4 text-slate-300">
                            {account.account_id || "—"}
                          </td>

                          <td className="px-5 py-4 font-semibold text-emerald-400">
                            {formatINR(account.balance)}
                          </td>

                          <td className="px-5 py-4 text-slate-300">
                            {formatINR(account.total_earned)}
                          </td>

                          <td className="px-5 py-4 text-slate-300">
                            {formatINR(account.total_withdrawn)}
                          </td>

                          <td className="px-5 py-4">
                            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                              {account.account_status || "Unknown"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* MOBILE CARDS */}
              <div className="grid gap-3 md:hidden">
                {accounts.map((account) => (
                  <div
                    key={account.user_id}
                    className="rounded-2xl border border-white/10 bg-[#111827] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">
                          {account.full_name || "Unknown Partner"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {account.account_id || "No Account ID"}
                        </p>
                      </div>

                      <span className="rounded-full bg-white/5 px-2 py-1 text-xs text-slate-400">
                        {account.account_status || "Unknown"}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-slate-500">Balance</p>
                        <p className="mt-1 font-bold text-emerald-400">
                          {formatINR(account.balance)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Total Earned</p>
                        <p className="mt-1 font-semibold">
                          {formatINR(account.total_earned)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Withdrawn</p>
                        <p className="mt-1 font-semibold">
                          {formatINR(account.total_withdrawn)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Updated</p>
                        <p className="mt-1 text-xs text-slate-300">
                          {formatDate(account.updated_at)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* ACCOUNT PAGINATION */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Showing {accountPage * PAGE_SIZE + 1}–
                  {Math.min((accountPage + 1) * PAGE_SIZE, accountCount)}
                  {" "}of {accountCount} accounts
                </p>

                <div className="flex gap-2">
                  <button
                    disabled={accountPage === 0}
                    onClick={() => setAccountPage((p) => Math.max(0, p - 1))}
                    className="rounded-lg border border-white/10 p-2 disabled:opacity-30"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <span className="flex items-center px-2 text-sm text-slate-400">
                    {accountPage + 1} / {accountTotalPages}
                  </span>

                  <button
                    disabled={accountPage + 1 >= accountTotalPages}
                    onClick={() => setAccountPage((p) => p + 1)}
                    className="rounded-lg border border-white/10 p-2 disabled:opacity-30"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* TRANSACTION HISTORY */}
      {activeTab === "transactions" && (
        <section className="space-y-4">

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">
                All Wallet Transactions
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Review partner credits, debits and withdrawal records.
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                type="search"
                value={transactionSearch}
                onChange={(e) => {
                  setTransactionSearch(e.target.value);
                  setTransactionPage(0);
                }}
                placeholder="Search partner, type or status..."
                className="w-full rounded-xl border border-white/10 bg-[#111827] py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {transactionError ? (
            <ErrorState
              message={transactionError}
              onRetry={fetchTransactions}
            />
          ) : transactionLoading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-400">
              <Loader2 className="animate-spin" size={22} />
              Loading transactions...
            </div>
          ) : transactions.length === 0 ? (
            <EmptyState message="No transactions found." />
          ) : (
            <>
              {/* DESKTOP TABLE */}
              <div className="hidden overflow-hidden rounded-2xl border border-white/10 bg-[#111827] md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase text-slate-400">
                      <tr>
                        <th className="px-5 py-4">Partner</th>
                        <th className="px-5 py-4">Transaction</th>
                        <th className="px-5 py-4">Category</th>
                        <th className="px-5 py-4">Amount</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4">Date</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-white/5">
                      {transactions.map((tx) => {
                        const isCredit = tx.transaction_type === "credit";

                        return (
                          <tr key={tx.id} className="hover:bg-white/[0.025]">
                            <td className="px-5 py-4">
                              <p className="font-medium">
                                {tx.full_name || "Unknown Partner"}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {tx.account_id || "No Account ID"}
                              </p>
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center gap-2">
                                {isCredit ? (
                                  <ArrowDownLeft
                                    size={17}
                                    className="text-emerald-400"
                                  />
                                ) : (
                                  <ArrowUpRight
                                    size={17}
                                    className="text-red-400"
                                  />
                                )}

                                <span className="capitalize">
                                  {tx.transaction_type}
                                </span>
                              </div>
                            </td>

                            <td className="px-5 py-4 text-slate-300">
                              {String(tx.category || "—").replaceAll("_", " ")}
                            </td>

                            <td
                              className={`px-5 py-4 font-semibold ${
                                isCredit
                                  ? "text-emerald-400"
                                  : "text-red-400"
                              }`}
                            >
                              {isCredit ? "+" : "-"}
                              {formatINR(tx.amount)}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`rounded-full border px-3 py-1 text-xs capitalize ${statusStyle(tx.status)}`}
                              >
                                {tx.status}
                              </span>
                            </td>

                            <td className="px-5 py-4 text-xs text-slate-400">
                              {formatDate(tx.created_at)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* MOBILE TRANSACTION CARDS */}
              <div className="grid gap-3 md:hidden">
                {transactions.map((tx) => {
                  const isCredit = tx.transaction_type === "credit";

                  return (
                    <div
                      key={tx.id}
                      className="rounded-2xl border border-white/10 bg-[#111827] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">
                            {tx.full_name || "Unknown Partner"}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {tx.account_id || "No Account ID"}
                          </p>
                        </div>

                        <span
                          className={`rounded-full border px-2 py-1 text-xs capitalize ${statusStyle(tx.status)}`}
                        >
                          {tx.status}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs capitalize text-slate-400">
                            {tx.transaction_type} · {String(tx.category || "—").replaceAll("_", " ")}
                          </p>

                          <p
                            className={`mt-1 text-lg font-bold ${
                              isCredit ? "text-emerald-400" : "text-red-400"
                            }`}
                          >
                            {isCredit ? "+" : "-"}
                            {formatINR(tx.amount)}
                          </p>
                        </div>

                        <div className="text-right">
                          <Clock
                            size={15}
                            className="ml-auto text-slate-500"
                          />
                          <p className="mt-1 text-xs text-slate-400">
                            {formatDate(tx.created_at)}
                          </p>
                        </div>
                      </div>

                      {tx.description && (
                        <p className="mt-3 border-t border-white/5 pt-3 text-xs text-slate-400">
                          {tx.description}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* TRANSACTION PAGINATION */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Showing {transactionPage * PAGE_SIZE + 1}–
                  {Math.min((transactionPage + 1) * PAGE_SIZE, transactionCount)}
                  {" "}of {transactionCount} transactions
                </p>

                <div className="flex gap-2">
                  <button
                    disabled={transactionPage === 0}
                    onClick={() =>
                      setTransactionPage((p) => Math.max(0, p - 1))
                    }
                    className="rounded-lg border border-white/10 p-2 disabled:opacity-30"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <span className="flex items-center px-2 text-sm text-slate-400">
                    {transactionPage + 1} / {transactionTotalPages}
                  </span>

                  <button
                    disabled={transactionPage + 1 >= transactionTotalPages}
                    onClick={() => setTransactionPage((p) => p + 1)}
                    className="rounded-lg border border-white/10 p-2 disabled:opacity-30"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* FOOTER */}
      <div className="border-t border-white/10 pt-4 text-xs text-slate-500">
        SPL LeadX Admin Wallet · Read-only transaction monitoring
      </div>
    </div>
  );
}
