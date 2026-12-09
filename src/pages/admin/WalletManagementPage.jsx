
import React, { useCallback, useEffect, useState } from "react";
import {
  Wallet,
  Coins,
  ArrowDownLeft,
  ArrowUpRight,
  Users,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  UserRound,
} from "lucide-react";

import {
  supabase,
  isSupabaseConfigured,
} from "../../lib/supabase";

const PAGE_SIZE = 10;

const formatINR = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function SummaryCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-400">{title}</p>
          <h2 className="mt-2 text-2xl font-bold text-white">
            {formatINR(value)}
          </h2>
        </div>

        <div className="rounded-xl bg-blue-500/10 p-3">
          <Icon size={23} className="text-blue-400" />
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500">{description}</p>
    </div>
  );
}

export default function WalletManagementPage() {
  const [overview, setOverview] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchWalletOverview = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase configuration is missing. Please check environment variables.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "admin_get_wallet_overview",
        {
          p_search: search.trim() || null,
          p_limit: PAGE_SIZE,
          p_offset: page * PAGE_SIZE,
        }
      );

      if (rpcError) throw rpcError;

      if (!data || typeof data !== "object") {
        throw new Error("Invalid wallet overview response.");
      }

      setOverview(data);
      setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
    } catch (err) {
      console.error("Admin wallet overview error:", err);
      setError(
        err?.message ||
          "Unable to load wallet information. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    fetchWalletOverview();
  }, [fetchWalletOverview]);

  const totalCount = Number(overview?.total_count || 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const handleSearch = (value) => {
    setSearch(value);
    setPage(0);
  };

  return (
    <div className="min-h-screen space-y-6 bg-[#0b1120] p-4 text-white sm:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/10 p-3">
              <Wallet className="text-blue-400" size={26} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                Wallet & Earnings
              </h1>
              <p className="mt-1 text-sm text-gray-400">
                Monitor partner balances, earnings and withdrawals.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchWalletOverview}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Wallet data unavailable</p>
            <p className="mt-1 break-words">{error}</p>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Wallet Balance"
          value={overview?.total_balance}
          icon={Wallet}
          description="Combined current partner balances"
        />

        <SummaryCard
          title="Total Earnings"
          value={overview?.total_earned}
          icon={Coins}
          description="Total rewards credited"
        />

        <SummaryCard
          title="Total Withdrawn"
          value={overview?.total_withdrawn}
          icon={ArrowUpRight}
          description="Total completed withdrawals"
        />

        <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Wallet Accounts</p>
              <h2 className="mt-2 text-2xl font-bold text-white">
                {overview?.total_accounts ?? 0}
              </h2>
            </div>

            <div className="rounded-xl bg-purple-500/10 p-3">
              <Users size={23} className="text-purple-400" />
            </div>
          </div>

          <p className="mt-3 text-xs text-gray-500">
            Total accounts with wallet records
          </p>
        </div>
      </div>

      {/* Account List */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold">
              Partner Wallet Accounts
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              Search by partner name or account ID.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              type="search"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search partners..."
              className="w-full rounded-xl border border-white/10 bg-[#0b1120] py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-gray-400">
            <RefreshCw size={25} className="animate-spin text-blue-400" />
            <p className="text-sm">Loading wallet accounts...</p>
          </div>
        ) : error ? (
          <div className="p-10 text-center text-sm text-gray-400">
            Wallet accounts could not be loaded.
          </div>
        ) : accounts.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-gray-400">
            <Wallet size={30} />
            <p className="text-sm">No wallet accounts found.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/[0.03] text-xs uppercase text-gray-400">
                  <tr>
                    <th className="px-5 py-4 font-medium">Partner</th>
                    <th className="px-5 py-4 font-medium">Balance</th>
                    <th className="px-5 py-4 font-medium">Total Earned</th>
                    <th className="px-5 py-4 font-medium">Withdrawn</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Updated</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {accounts.map((account) => (
                    <tr
                      key={account.user_id}
                      className="transition hover:bg-white/[0.025]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500/10">
                            <UserRound
                              size={18}
                              className="text-blue-400"
                            />
                          </div>

                          <div className="min-w-0">
                            <p className="font-medium text-white">
                              {account.full_name || "Unnamed Partner"}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {account.account_id || "No account ID"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-emerald-400">
                        {formatINR(account.balance)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-gray-300">
                        {formatINR(account.total_earned)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-gray-300">
                        {formatINR(account.total_withdrawn)}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-gray-300">
                          {account.account_status || "Unknown"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-gray-400">
                        {formatDate(account.updated_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 p-4 md:hidden">
              {accounts.map((account) => (
                <div
                  key={account.user_id}
                  className="rounded-xl border border-white/10 bg-[#0b1120] p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-blue-500/10 p-3">
                      <UserRound size={19} className="text-blue-400" />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {account.full_name || "Unnamed Partner"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {account.account_id || "No account ID"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500">Balance</p>
                      <p className="mt-1 font-semibold text-emerald-400">
                        {formatINR(account.balance)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Total Earned</p>
                      <p className="mt-1 font-medium">
                        {formatINR(account.total_earned)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Withdrawn</p>
                      <p className="mt-1 font-medium">
                        {formatINR(account.total_withdrawn)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Status</p>
                      <p className="mt-1 text-sm">
                        {account.account_status || "Unknown"}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 border-t border-white/5 pt-3 text-xs text-gray-500">
                    Updated: {formatDate(account.updated_at)}
                  </p>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-gray-400">
                Showing {page * PAGE_SIZE + 1}–
                {Math.min((page + 1) * PAGE_SIZE, totalCount)} of{" "}
                {totalCount} accounts
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                  className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={15} />
                  Previous
                </button>

                <span className="px-2 text-xs text-gray-400">
                  {page + 1} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() =>
                    setPage((current) =>
                      Math.min(totalPages - 1, current + 1)
                    )
                  }
                  className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <p className="text-xs text-gray-500">
        This page currently provides read-only wallet monitoring. No partner
        balance or transaction is modified from this screen.
      </p>
    </div>
  );
}
