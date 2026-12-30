
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Wallet, TrendingUp, TrendingDown, Users, Search, RefreshCw,
  ArrowDownLeft, ArrowUpRight, Clock, ChevronLeft, ChevronRight,
  History, AlertCircle, Loader2, Download, Filter, X,
  CalendarDays, FileSpreadsheet, FileText, ShieldCheck, Activity
} from "lucide-react";

import { supabase, isSupabaseConfigured } from "../../lib/supabase";

const PAGE_SIZE = 50;

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const dateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata",
      })
    : "—";

const statusClass = (status) => ({
  completed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  failed: "bg-red-500/10 text-red-400 border-red-500/20",
}[String(status || "").toLowerCase()] || "bg-slate-500/10 text-slate-400 border-white/10");

const dateStart = (value) =>
  value ? new Date(`${value}T00:00:00+05:30`).toISOString() : null;

const dateEnd = (value) =>
  value ? new Date(`${value}T23:59:59.999+05:30`).toISOString() : null;

function csvCell(value) {
  let text = String(value ?? "");
  if (/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(text)) text = "'" + text;
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadCSV(rows) {
  const headers = [
    "Transaction ID", "Partner Name", "Account ID", "User ID",
    "Transaction Type", "Category", "Amount INR", "Status",
    "Description", "Reference ID", "Created At"
  ];

  const lines = rows.map((tx) => [
    tx.id, tx.full_name, tx.account_id, tx.user_id,
    tx.transaction_type, tx.category, tx.amount, tx.status,
    tx.description, tx.reference_id, tx.created_at
  ]);

  const csv = [headers, ...lines]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `SPL-LeadX-Wallet-Audit-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function StatCard({ title, value, icon: Icon, hint }) {
  return (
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
      {hint && <p className="mt-3 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function SmallMetric({ label, value, color = "text-white" }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-2 text-lg font-bold ${color}`}>{value}</p>
    </div>
  );
}

function EmptyState({ children }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <History size={34} className="mb-3 text-slate-600" />
      <p className="text-sm text-slate-400">{children}</p>
    </div>
  );
}

function ErrorState({ message, retry }) {
  return (
    <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5">
      <div className="flex items-center gap-2 text-red-400">
        <AlertCircle size={18} />
        <span className="font-semibold">Unable to load data</span>
      </div>
      <p className="mt-2 break-words text-sm text-slate-400">{message}</p>
      <button
        onClick={retry}
        className="mt-4 rounded-lg bg-red-500/10 px-4 py-2 text-sm text-red-300"
      >
        Try Again
      </button>
    </div>
  );
}

export default function WalletManagementPage() {
  const [activeTab, setActiveTab] = useState("overview");

  const [overview, setOverview] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({});

  const [accountSearch, setAccountSearch] = useState("");
  const [search, setSearch] = useState("");

  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [sort, setSort] = useState("newest");

  const [accountPage, setAccountPage] = useState(0);
  const [transactionPage, setTransactionPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);

  const [overviewLoading, setOverviewLoading] = useState(true);
  const [transactionLoading, setTransactionLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const exportLock=useRef(false);
  const [refreshing, setRefreshing] = useState(false);

  const [overviewError, setOverviewError] = useState("");
  const [transactionError, setTransactionError] = useState("");

  const [showFilters, setShowFilters] = useState(true);

  const activeFilterCount = useMemo(
    () => [type, category, status, fromDate, toDate, minAmount, maxAmount]
      .filter(Boolean).length,
    [type, category, status, fromDate, toDate, minAmount, maxAmount]
  );

  const overviewFetch = useCallback(async () => {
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
      setOverviewError(error.message || "Could not load wallet overview.");
    } finally {
      setOverviewLoading(false);
    }
  }, [accountSearch, accountPage]);

  const transactionFetch = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setTransactionError("Supabase is not configured.");
      setTransactionLoading(false);
      return;
    }

    setTransactionLoading(true);
    setTransactionError("");

    try {
      const { data, error } = await supabase.rpc(
        "admin_get_wallet_transactions_advanced",
        {
          p_search: search.trim() || null,
          p_limit: PAGE_SIZE,
          p_offset: transactionPage * PAGE_SIZE,
          p_transaction_type: type || null,
          p_category: category || null,
          p_status: status || null,
          p_from_date: dateStart(fromDate),
          p_to_date: dateEnd(toDate),
          p_min_amount: minAmount === "" ? null : Number(minAmount),
          p_max_amount: maxAmount === "" ? null : Number(maxAmount),
          p_sort_order: sort,
        }
      );

      if (error) throw error;

      setTransactions(data?.transactions || []);
      setTotalCount(Number(data?.total_count || 0));
      setSummary(data?.summary || {});
    } catch (error) {
      setTransactionError(error.message || "Could not load transactions.");
    } finally {
      setTransactionLoading(false);
    }
  }, [
    search, transactionPage, type, category, status,
    fromDate, toDate, minAmount, maxAmount, sort
  ]);

  useEffect(() => {
    overviewFetch();
  }, [overviewFetch]);

  useEffect(() => {
    transactionFetch();
  }, [transactionFetch]);

  const resetFilters = () => {
    setSearch("");
    setType("");
    setCategory("");
    setStatus("");
    setFromDate("");
    setToDate("");
    setMinAmount("");
    setMaxAmount("");
    setSort("newest");
    setTransactionPage(0);
  };

  const setQuickDate = (days) => {
    const today = new Date(Date.now()+330*60000);
    const start = new Date(today.getTime()-(days-1)*86400000);
    setFromDate(start.toISOString().slice(0,10));
    setToDate(today.toISOString().slice(0,10));
    setTransactionPage(0);
  };

  const refreshAll = async () => {
    setRefreshing(true);
    await Promise.all([overviewFetch(), transactionFetch()]);
    setRefreshing(false);
  };

  const exportTransactions = async (format="csv") => {
    if (exportLock.current) return;
    exportLock.current=true;

    setExportLoading(true);
    try {
      const { data, error } = await supabase.rpc(
        "admin_get_wallet_transactions_advanced",
        {
          p_search: search.trim() || null,
          p_limit: format==="pdf" ? 1 : 5000,
          p_offset: 0,
          p_transaction_type: type || null,
          p_category: category || null,
          p_status: status || null,
          p_from_date: dateStart(fromDate),
          p_to_date: dateEnd(toDate),
          p_min_amount: minAmount === "" ? null : Number(minAmount),
          p_max_amount: maxAmount === "" ? null : Number(maxAmount),
          p_sort_order: sort,
        }
      );

      if (error) throw error;

      if(format==="pdf"){
        const {adminWalletReportPDF}=await import("../../lib/adminWalletReport.mjs");
        const bytes=await adminWalletReportPDF(data,{search,type,category,status,fromDate,toDate,minAmount,maxAmount});
        const url=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}));
        const link=document.createElement("a");link.href=url;link.download="SPL-LEADX-Wallet-Audit-Summary.pdf";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
      }
      const rows = data?.transactions || [];
      if (!rows.length) {
        window.alert("No matching transactions to export.");
        return;
      }

      downloadCSV(rows);

      if (Number(data?.total_count || 0) > rows.length) {
        window.alert(
          `Exported ${rows.length} of ${data.total_count} matching records. Apply narrower filters to export the remaining records.`
        );
      }
    } catch (error) {
      window.alert(error.message || "Report export failed.");
    } finally {
      exportLock.current=false;setExportLoading(false);
    }
  };

  const accounts = overview?.accounts || [];
  const accountCount = Number(overview?.total_count || 0);
  const accountPages = Math.max(1, Math.ceil(accountCount / PAGE_SIZE));
  const transactionPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-3 text-sm text-white outline-none focus:border-indigo-500";

  return (
    <div className="min-h-screen space-y-6 bg-[#080d18] p-4 text-white sm:p-6 lg:p-8">

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Wallet className="text-indigo-400" size={26} />
            <h1 className="text-2xl font-bold sm:text-3xl">Wallet & Earnings</h1>
          </div>
          <p className="mt-2 text-sm text-slate-400">
            Advanced wallet monitoring, transaction analytics and audit reports.
          </p>
        </div>

        <button
          onClick={refreshAll}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh All
        </button>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Wallet Balance" value={money(overview?.total_balance)} icon={Wallet} hint="Current balance across wallet accounts" />
        <StatCard title="Total Earnings" value={money(overview?.total_earned)} icon={TrendingUp} hint="Lifetime partner earnings" />
        <StatCard title="Total Withdrawn" value={money(overview?.total_withdrawn)} icon={TrendingDown} hint="Recorded withdrawals" />
        <StatCard title="Wallet Accounts" value={Number(overview?.total_accounts || 0).toLocaleString("en-IN")} icon={Users} hint="Total wallet accounts" />
      </div>

      <nav className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          ["overview", "Wallet Overview", Wallet],
          ["transactions", "Transaction Intelligence", Activity],
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
              activeTab === id
                ? "bg-indigo-500 text-white"
                : "bg-white/5 text-slate-400 hover:bg-white/10"
            }`}
          >
            <Icon size={17} /> {label}
          </button>
        ))}
      </nav>

      {activeTab === "overview" && (
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">Partner Wallet Accounts</h2>
              <p className="text-sm text-slate-400">Search and monitor account balances.</p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={accountSearch}
                onChange={(e) => {
                  setAccountSearch(e.target.value);
                  setAccountPage(0);
                }}
                placeholder="Search name or account ID..."
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>

          {overviewError ? (
            <ErrorState message={overviewError} retry={overviewFetch} />
          ) : overviewLoading ? (
            <div className="flex justify-center gap-3 py-16 text-slate-400">
              <Loader2 className="animate-spin" /> Loading wallet accounts...
            </div>
          ) : !accounts.length ? (
            <EmptyState>No wallet accounts found.</EmptyState>
          ) : (
            <>
              <div className="hidden overflow-hidden rounded-2xl border border-white/10 bg-[#111827] md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-white/[0.03] text-xs uppercase text-slate-400">
                      <tr>
                        {["Partner", "Account ID", "Balance", "Total Earned", "Withdrawn", "Status"].map((h) => (
                          <th key={h} className="px-5 py-4">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {accounts.map((a) => (
                        <tr key={a.user_id} className="hover:bg-white/[0.025]">
                          <td className="px-5 py-4">
                            <p className="font-medium">{a.full_name || "Unknown Partner"}</p>
                            <p className="mt-1 text-xs text-slate-500">{a.user_id}</p>
                          </td>
                          <td className="px-5 py-4 text-slate-300">{a.account_id || "—"}</td>
                          <td className="px-5 py-4 font-semibold text-emerald-400">{money(a.balance)}</td>
                          <td className="px-5 py-4">{money(a.total_earned)}</td>
                          <td className="px-5 py-4">{money(a.total_withdrawn)}</td>
                          <td className="px-5 py-4">
                            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs">
                              {a.account_status || "Unknown"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid gap-3 md:hidden">
                {accounts.map((a) => (
                  <div key={a.user_id} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                    <div className="flex justify-between gap-3">
                      <div>
                        <p className="font-semibold">{a.full_name || "Unknown Partner"}</p>
                        <p className="mt-1 text-xs text-slate-500">{a.account_id || "No Account ID"}</p>
                      </div>
                      <span className="text-xs text-slate-400">{a.account_status || "Unknown"}</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div><p className="text-xs text-slate-500">Balance</p><p className="mt-1 font-bold text-emerald-400">{money(a.balance)}</p></div>
                      <div><p className="text-xs text-slate-500">Total Earned</p><p className="mt-1 font-semibold">{money(a.total_earned)}</p></div>
                      <div><p className="text-xs text-slate-500">Withdrawn</p><p className="mt-1">{money(a.total_withdrawn)}</p></div>
                      <div><p className="text-xs text-slate-500">Updated</p><p className="mt-1 text-xs">{dateTime(a.updated_at)}</p></div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Showing {accountPage * PAGE_SIZE + 1}–{Math.min((accountPage + 1) * PAGE_SIZE, accountCount)} of {accountCount}
                </p>
                <div className="flex items-center gap-2">
                  <button disabled={accountPage === 0} onClick={() => setAccountPage((p) => Math.max(0, p - 1))} className="rounded-lg border border-white/10 p-2 disabled:opacity-30"><ChevronLeft size={18} /></button>
                  <span className="text-sm text-slate-400">{accountPage + 1} / {accountPages}</span>
                  <button disabled={accountPage + 1 >= accountPages} onClick={() => setAccountPage((p) => p + 1)} className="rounded-lg border border-white/10 p-2 disabled:opacity-30"><ChevronRight size={18} /></button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {activeTab === "transactions" && (
        <section className="space-y-5">

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">Transaction Intelligence</h2>
              <p className="text-sm text-slate-400">Advanced filtering, analytics and audit export. Totals include all matching statuses; dates use IST.</p>
            </div>
            <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>exportTransactions("pdf")} disabled={exportLoading||transactionLoading} className="flex items-center justify-center gap-2 rounded-xl border border-yellow-400/30 px-4 py-3 text-sm font-semibold text-yellow-300 hover:bg-yellow-400/10 disabled:opacity-50"><FileText size={17}/> PDF Summary</button>
            <button
              onClick={()=>exportTransactions("csv")}
              disabled={exportLoading || transactionLoading}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {exportLoading ? <Loader2 size={17} className="animate-spin" /> : <FileSpreadsheet size={17} />}
              {exportLoading ? "Preparing report..." : "Export Filtered CSV"}
            </button></div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SmallMetric label="Filtered Transactions" value={totalCount.toLocaleString("en-IN")} />
            <SmallMetric label="Credit Total" value={money(summary.credit_total)} color="text-emerald-400" />
            <SmallMetric label="Debit Total" value={money(summary.debit_total)} color="text-red-400" />
            <SmallMetric label="Net Movement" value={money(Number(summary.credit_total || 0) - Number(summary.debit_total || 0))} color="text-indigo-300" />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SmallMetric label="Completed" value={Number(summary.completed_count || 0)} color="text-emerald-400" />
            <SmallMetric label="Pending" value={Number(summary.pending_count || 0)} color="text-amber-400" />
            <SmallMetric label="Failed" value={Number(summary.failed_count || 0)} color="text-red-400" />
            <SmallMetric label="Credit / Debit Count" value={`${summary.credit_count || 0} / ${summary.debit_count || 0}`} />
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111827] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Filter size={18} className="text-indigo-400" />
                <h3 className="font-semibold">Advanced Filters</h3>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-indigo-500/15 px-2 py-1 text-xs text-indigo-300">
                    {activeFilterCount} active
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowFilters((v) => !v)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">
                  {showFilters ? "Hide Filters" : "Show Filters"}
                </button>
                <button onClick={resetFilters} className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">
                  <X size={14} /> Reset
                </button>
              </div>
            </div>

            {showFilters && (
              <div className="mt-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      value={search}
                      onChange={(e) => { setSearch(e.target.value); setTransactionPage(0); }}
                      placeholder="Search partner, ID, description..."
                      className={`${inputClass} pl-9`}
                    />
                  </div>

                  <select value={type} onChange={(e) => { setType(e.target.value); setTransactionPage(0); }} className={inputClass}>
                    <option value="">All transaction types</option>
                    <option value="credit">Credit</option>
                    <option value="debit">Debit</option>
                  </select>

                  <select value={category} onChange={(e) => { setCategory(e.target.value); setTransactionPage(0); }} className={inputClass}>
                    <option value="">All categories</option>
                    <option value="referral_reward">Referral Reward</option>
                    <option value="task_reward">Task Reward</option>
                    <option value="withdrawal">Withdrawal</option>
                  </select>

                  <select value={status} onChange={(e) => { setStatus(e.target.value); setTransactionPage(0); }} className={inputClass}>
                    <option value="">All statuses</option>
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                  </select>

                  <select value={sort} onChange={(e) => { setSort(e.target.value); setTransactionPage(0); }} className={inputClass}>
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="highest">Highest amount</option>
                    <option value="lowest">Lowest amount</option>
                  </select>

                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" min="0" value={minAmount} onChange={(e) => { setMinAmount(e.target.value); setTransactionPage(0); }} placeholder="Min ₹" className={inputClass} />
                    <input type="number" min="0" value={maxAmount} onChange={(e) => { setMaxAmount(e.target.value); setTransactionPage(0); }} placeholder="Max ₹" className={inputClass} />
                  </div>

                  <label className="text-xs text-slate-400">
                    From date
                    <input type="date" value={fromDate} max={toDate || undefined} onChange={(e) => { setFromDate(e.target.value); setTransactionPage(0); }} className={`${inputClass} mt-1`} />
                  </label>

                  <label className="text-xs text-slate-400">
                    To date
                    <input type="date" value={toDate} min={fromDate || undefined} onChange={(e) => { setToDate(e.target.value); setTransactionPage(0); }} className={`${inputClass} mt-1`} />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1 text-xs text-slate-500"><CalendarDays size={14} /> Quick range:</span>
                  {[[1, "Today"], [7, "7 Days"], [30, "30 Days"], [90, "90 Days"]].map(([days, label]) => (
                    <button key={days} onClick={() => setQuickDate(days)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5">
                      {label}
                    </button>
                  ))}
                  <button onClick={() => { setFromDate(""); setToDate(""); setTransactionPage(0); }} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400">
                    All Time
                  </button>
                </div>

                {minAmount !== "" && maxAmount !== "" && Number(minAmount) > Number(maxAmount) && (
                  <p className="text-xs text-red-400">Minimum amount cannot exceed maximum amount.</p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">Transaction Records</h3>
              <p className="mt-1 text-xs text-slate-500">
                {totalCount.toLocaleString("en-IN")} matching records · Page size {PAGE_SIZE}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={15} className="text-emerald-400" />
              Admin read-only audit
            </div>
          </div>

          {transactionError ? (
            <ErrorState message={transactionError} retry={transactionFetch} />
          ) : transactionLoading ? (
            <div className="flex justify-center gap-3 py-16 text-slate-400">
              <Loader2 className="animate-spin" /> Applying filters...
            </div>
          ) : !transactions.length ? (
            <EmptyState>No transactions match the selected filters.</EmptyState>
          ) : (
            <>
              <div className="hidden overflow-hidden rounded-2xl border border-white/10 bg-[#111827] md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-white/[0.03] text-xs uppercase text-slate-400">
                      <tr>
                        {["Partner", "Type", "Category", "Amount", "Status", "Date"].map((h) => (
                          <th key={h} className="px-5 py-4">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {transactions.map((tx) => {
                        const credit = tx.transaction_type === "credit";
                        return (
                          <tr key={tx.id} className="hover:bg-white/[0.025]">
                            <td className="px-5 py-4">
                              <p className="font-medium">{tx.full_name || "Unknown Partner"}</p>
                              <p className="mt-1 text-xs text-slate-500">{tx.account_id || "No Account ID"}</p>
                              <p className="mt-1 max-w-[180px] truncate text-[10px] text-slate-600" title={tx.id}>{tx.id}</p>
                            </td>
                            <td className="px-5 py-4">
                              <span className={`flex items-center gap-2 ${credit ? "text-emerald-400" : "text-red-400"}`}>
                                {credit ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                                <span className="capitalize">{tx.transaction_type}</span>
                              </span>
                            </td>
                            <td className="px-5 py-4 capitalize text-slate-300">{String(tx.category || "—").replace(/_/g, " ")}</td>
                            <td className={`px-5 py-4 font-semibold ${credit ? "text-emerald-400" : "text-red-400"}`}>
                              {credit ? "+" : "-"}{money(tx.amount)}
                            </td>
                            <td className="px-5 py-4">
                              <span className={`rounded-full border px-3 py-1 text-xs capitalize ${statusClass(tx.status)}`}>{tx.status}</span>
                            </td>
                            <td className="px-5 py-4 text-xs text-slate-400">{dateTime(tx.created_at)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid gap-3 md:hidden">
                {transactions.map((tx) => {
                  const credit = tx.transaction_type === "credit";
                  return (
                    <div key={tx.id} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{tx.full_name || "Unknown Partner"}</p>
                          <p className="mt-1 text-xs text-slate-500">{tx.account_id || "No Account ID"}</p>
                        </div>
                        <span className={`rounded-full border px-2 py-1 text-xs capitalize ${statusClass(tx.status)}`}>{tx.status}</span>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs capitalize text-slate-400">{tx.transaction_type} · {String(tx.category || "—").replace(/_/g, " ")}</p>
                          <p className={`mt-1 text-lg font-bold ${credit ? "text-emerald-400" : "text-red-400"}`}>{credit ? "+" : "-"}{money(tx.amount)}</p>
                        </div>
                        <p className="text-right text-xs text-slate-400">{dateTime(tx.created_at)}</p>
                      </div>
                      {tx.description && <p className="mt-3 border-t border-white/5 pt-3 text-xs text-slate-400">{tx.description}</p>}
                      <p className="mt-2 break-all text-[10px] text-slate-600">Transaction ID: {tx.id}</p>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Showing {transactionPage * PAGE_SIZE + 1}–{Math.min((transactionPage + 1) * PAGE_SIZE, totalCount)} of {totalCount}
                </p>
                <div className="flex items-center gap-2">
                  <button disabled={transactionPage === 0} onClick={() => setTransactionPage((p) => Math.max(0, p - 1))} className="rounded-lg border border-white/10 p-2 disabled:opacity-30"><ChevronLeft size={18} /></button>
                  <span className="text-sm text-slate-400">{transactionPage + 1} / {transactionPages}</span>
                  <button disabled={transactionPage + 1 >= transactionPages} onClick={() => setTransactionPage((p) => p + 1)} className="rounded-lg border border-white/10 p-2 disabled:opacity-30"><ChevronRight size={18} /></button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-500">
        <span>SPL LeadX · Wallet Intelligence & Audit Center</span>
        <span className="flex items-center gap-1"><ShieldCheck size={14} /> Read-only monitoring · Admin access</span>
      </footer>
    </div>
  );
}
