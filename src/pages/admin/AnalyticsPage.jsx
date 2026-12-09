
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Users,
  Megaphone,
  ClipboardList,
  Wallet,
  CreditCard,
  TrendingUp,
  RefreshCw,
  CheckCircle2,
  Clock3,
  AlertCircle,
  BarChart3,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";

import supabase, { isSupabaseConfigured } from "../../lib/supabase";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const number = (value) =>
  new Intl.NumberFormat("en-IN").format(Number(value || 0));

function MetricCard({ title, value, subtitle, icon: Icon, accent }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-white/20">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <h3 className="mt-3 text-2xl font-bold text-white">
            {value}
          </h3>
          <p className="mt-2 text-xs text-slate-500">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${accent}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, children }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
      <div className="mb-5 flex items-center gap-2">
        <Icon size={19} className="text-amber-400" />
        <h2 className="font-semibold text-white">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function StatusBreakdown({ data = {} }) {
  const entries = Object.entries(data || {});
  const total = entries.reduce(
    (sum, [, value]) => sum + Number(value || 0),
    0
  );

  if (!entries.length) {
    return (
      <p className="text-sm text-slate-500">
        No records available yet.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {entries.map(([status, value]) => {
        const percentage = total
          ? (Number(value) / total) * 100
          : 0;

        return (
          <div key={status}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-sm capitalize text-slate-300">
                {status.replaceAll("_", " ")}
              </span>
              <span className="text-sm font-semibold text-white">
                {number(value)}
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-amber-400 transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function LoadingCard() {
  return (
    <div className="h-32 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]" />
  );
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(async (isRefresh = false) => {
    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase is not configured. Check your environment variables.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "admin_get_analytics"
      );

      if (rpcError) throw rpcError;

      if (!data || typeof data !== "object") {
        throw new Error("Analytics data could not be loaded.");
      }

      setAnalytics(data);
    } catch (err) {
      console.error("Analytics fetch error:", err);
      setError(
        err?.message || "Unable to load analytics. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const campaigns = analytics?.campaigns || {};
  const users = analytics?.users || {};
  const leads = analytics?.leads || {};
  const referrals = analytics?.referrals || {};
  const wallet = analytics?.wallet || {};
  const withdrawals = analytics?.withdrawals || {};

  const conversionRate =
    Number(leads.total) > 0
      ? ((Number(leads.status_breakdown?.approved || 0) /
          Number(leads.total)) *
          100).toFixed(1)
      : "0.0";

  return (
    <div className="min-h-full space-y-6 text-white">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
            <BarChart3 size={15} />
            Platform Insights
          </div>

          <h1 className="text-2xl font-bold sm:text-3xl">
            Analytics
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor campaign performance, user growth, lead conversion
            and platform earnings.
          </p>
        </div>

        <button
          onClick={() => fetchAnalytics(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p>{error}</p>
            <button
              onClick={() => fetchAnalytics()}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Main metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <LoadingCard key={index} />
          ))
        ) : (
          <>
            <MetricCard
              title="Total Users"
              value={number(users.total)}
              subtitle={`${number(users.new_last_30_days)} new in last 30 days`}
              icon={Users}
              accent="bg-blue-500/10 text-blue-400"
            />

            <MetricCard
              title="Live Campaigns"
              value={number(campaigns.live)}
              subtitle={`${number(campaigns.total)} total campaigns`}
              icon={Megaphone}
              accent="bg-amber-500/10 text-amber-400"
            />

            <MetricCard
              title="Total Leads"
              value={number(leads.total)}
              subtitle={`${number(leads.new_last_30_days)} new in last 30 days`}
              icon={ClipboardList}
              accent="bg-purple-500/10 text-purple-400"
            />

            <MetricCard
              title="Lead Approval Rate"
              value={`${conversionRate}%`}
              subtitle={`${number(leads.status_breakdown?.approved)} approved leads`}
              icon={TrendingUp}
              accent="bg-emerald-500/10 text-emerald-400"
            />
          </>
        )}
      </div>

      {/* Financial metrics */}
      <div>
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
          <Wallet size={19} className="text-amber-400" />
          Finance Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {loading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <LoadingCard key={index} />
            ))
          ) : (
            <>
              <MetricCard
                title="Wallet Balance"
                value={currency(wallet.total_balance)}
                subtitle={`${number(wallet.accounts)} wallet accounts`}
                icon={Wallet}
                accent="bg-cyan-500/10 text-cyan-400"
              />

              <MetricCard
                title="Total Earned"
                value={currency(wallet.total_earned)}
                subtitle="Lifetime wallet earnings"
                icon={TrendingUp}
                accent="bg-emerald-500/10 text-emerald-400"
              />

              <MetricCard
                title="Total Withdrawn"
                value={currency(wallet.total_withdrawn)}
                subtitle="Lifetime wallet withdrawals"
                icon={CreditCard}
                accent="bg-purple-500/10 text-purple-400"
              />

              <MetricCard
                title="Paid Withdrawals"
                value={currency(withdrawals.paid_amount)}
                subtitle={`${number(withdrawals.paid)} paid requests`}
                icon={CheckCircle2}
                accent="bg-amber-500/10 text-amber-400"
              />
            </>
          )}
        </div>
      </div>

      {/* Breakdown sections */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Section title="Campaign Performance" icon={Megaphone}>
          {loading ? (
            <div className="h-32 animate-pulse rounded-xl bg-white/5" />
          ) : (
            <StatusBreakdown data={campaigns.status_breakdown} />
          )}
        </Section>

        <Section title="User Growth & Account Status" icon={Users}>
          {loading ? (
            <div className="h-32 animate-pulse rounded-xl bg-white/5" />
          ) : (
            <>
              <div className="mb-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">Active Users</p>
                  <p className="mt-2 text-xl font-bold text-emerald-400">
                    {number(users.active)}
                  </p>
                </div>

                <div className="rounded-xl bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">Temporarily Blocked</p>
                  <p className="mt-2 text-xl font-bold text-amber-400">
                    {number(users.temporary_blocked)}
                  </p>
                </div>
              </div>

              <StatusBreakdown data={users.status_breakdown} />
            </>
          )}
        </Section>

        <Section title="Lead Status & Conversion" icon={ClipboardList}>
          {loading ? (
            <div className="h-32 animate-pulse rounded-xl bg-white/5" />
          ) : (
            <>
              <div className="mb-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">Approved</p>
                  <p className="mt-2 text-xl font-bold text-emerald-400">
                    {number(leads.status_breakdown?.approved)}
                  </p>
                </div>

                <div className="rounded-xl bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">New Leads (30 Days)</p>
                  <p className="mt-2 text-xl font-bold text-white">
                    {number(leads.new_last_30_days)}
                  </p>
                </div>
              </div>

              <StatusBreakdown data={leads.status_breakdown} />
            </>
          )}
        </Section>

        <Section title="Referral Performance" icon={ArrowUpRight}>
          {loading ? (
            <div className="h-32 animate-pulse rounded-xl bg-white/5" />
          ) : (
            <>
              <div className="mb-5 rounded-xl bg-white/[0.04] p-4">
                <p className="text-xs text-slate-400">Total Referrals</p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {number(referrals.total)}
                </p>
              </div>

              <StatusBreakdown data={referrals.status_breakdown} />
            </>
          )}
        </Section>

        <Section title="Withdrawal Status" icon={CreditCard}>
          {loading ? (
            <div className="h-32 animate-pulse rounded-xl bg-white/5" />
          ) : (
            <StatusBreakdown data={withdrawals.status_breakdown} />
          )}
        </Section>

        <Section title="Wallet Summary" icon={ShieldCheck}>
          {loading ? (
            <div className="h-32 animate-pulse rounded-xl bg-white/5" />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <span className="text-sm text-slate-400">Total Balance</span>
                <span className="font-semibold text-white">
                  {currency(wallet.total_balance)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <span className="text-sm text-slate-400">Total Earned</span>
                <span className="font-semibold text-emerald-400">
                  {currency(wallet.total_earned)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-400">Total Withdrawn</span>
                <span className="font-semibold text-white">
                  {currency(wallet.total_withdrawn)}
                </span>
              </div>
            </div>
          )}
        </Section>
      </div>

      {/* Footer */}
      <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Activity size={15} className="text-emerald-400" />
          Live database analytics
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Clock3 size={14} />
          {analytics?.generated_at
            ? `Last updated: ${new Date(analytics.generated_at).toLocaleString("en-IN")}`
            : "Waiting for analytics data"}
        </div>
      </div>
    </div>
  );
}
