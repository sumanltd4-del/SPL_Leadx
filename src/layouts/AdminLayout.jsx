
import { supabase } from "../lib/supabase";
import { useEffect, useState } from "react";
import {
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  LayoutDashboard,
  Megaphone,
  Users,
  ClipboardList,
  Wallet,
  CreditCard,
  MessageCircle,
  Settings,
  ShieldCheck,
  Bell,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Activity,
  UserCog,
  FileText,
  BarChart3,
  Gem,
  Plus,
  Clock3,
  RefreshCw,
  FileCheck2,
  Lock,
  Trash2,
  Gift,
  Landmark,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import CampaignsPage from "../pages/CampaignsPage";
import LeadManagementPage from "../pages/admin/LeadManagementPage";
import ReferralManagementPage from "../pages/admin/ReferralManagementPage";
import WithdrawalsPage from "../pages/admin/WithdrawalsPage";
import BankManagementPage from "../pages/admin/BankManagementPage";
import AdminUsersPage from "../pages/admin/AdminUsersPage";
import AdminSupportPage from "../pages/admin/AdminSupportPage";
import AdminNotificationsPage from "../pages/admin/AdminNotificationsPage";
import PartnerLevelsAdminPage from "../pages/admin/PartnerLevelsAdminPage";
import BusinessIntelligencePage from "../pages/admin/BusinessIntelligencePage";
import AnalyticsPage from "../pages/admin/AnalyticsPage";
import WalletManagementPage from "../pages/admin/WalletManagementPage";
import AdminSettingsPage from "../pages/AdminSettings";

import AdminPersonalInfoRequests from "../components/AdminPersonalInfoRequests";
import AdminDeletionRequests from "../components/AdminDeletionRequests";

const adminNavigation = [
  {
    label: "Overview",
    path: "/admin",
    icon: LayoutDashboard,
    end: true,
    group: "MAIN MENU",
  },
  {
    label: "Business Intelligence",
    path: "/admin/intelligence",
    icon: BarChart3,
    group: "MAIN MENU",
  },
  {
    label: "Partner Levels",
    path: "/admin/levels",
    icon: Gem,
    group: "MANAGEMENT",
  },
  {
    label: "Campaigns",
    path: "/admin/campaigns",
    icon: Megaphone,
    group: "MANAGEMENT",
  },
  {
    label: "Users",
    path: "/admin/users",
    icon: Users,
    group: "MANAGEMENT",
  },
  {
    label: "Lead Management",
    path: "/admin/leads",
    icon: ClipboardList,
    group: "MANAGEMENT",
  },
  {
    label: "Referral Management",
    path: "/admin/referrals",
    icon: Gift,
    group: "MANAGEMENT",
  },
  {
    label: "Wallet & Earnings",
    path: "/admin/wallet",
    icon: Wallet,
    group: "FINANCE",
  },
  {
    label: "Withdrawals",
    path: "/admin/withdrawals",
    icon: CreditCard,
    group: "FINANCE",
  },
  {
    label: "Bank Management",
    path: "/admin/banks",
    icon: Landmark,
    group: "FINANCE",
  },
  {
    label: "Support Center",
    path: "/admin/support",
    icon: MessageCircle,
    group: "OPERATIONS",
  },
  {
    label: "Notifications",
    path: "/admin/notifications",
    icon: Bell,
    group: "OPERATIONS",
  },
  {
    label: "Analytics",
    path: "/admin/analytics",
    icon: BarChart3,
    group: "OPERATIONS",
  },
  {
    label: "KYC Requests",
    path: "/admin/kyc",
    icon: ShieldCheck,
    group: "SYSTEM",
  },
  {
    label: "Identity Requests",
    path: "/admin/identity-requests",
    icon: FileCheck2,
    group: "SYSTEM",
  },
  {
    label: "Deletion Requests",
    path: "/admin/deletion-requests",
    icon: Trash2,
    group: "SYSTEM",
  },
  {
    label: "Fraud Monitor",
    path: "/admin/monitor",
    icon: ShieldCheck,
    group: "SYSTEM",
  },
  {
    label: "Security & Account",
    path: "/admin/security",
    icon: Lock,
    group: "SYSTEM",
  },
  {
    label: "Admin Settings",
    path: "/admin/settings",
    icon: Settings,
    group: "SYSTEM",
  },
  {
    label: "Activity Logs",
    path: "/admin/logs",
    icon: Activity,
    group: "SYSTEM",
  },
];

function AdminSidebar({ closeMenu, onSignOut }) {
  const groups = [
    ...new Set(adminNavigation.map((item) => item.group)),
  ];

  return (
    <aside className="flex h-full flex-col border-r border-white/10 bg-[#090e1b]">
      <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-300 to-amber-600 text-lg font-black text-black shadow-lg shadow-yellow-500/10">
          S
        </div>

        <div>
          <h2 className="text-lg font-black tracking-wide text-white">
            SPL <span className="text-yellow-400">LEADX</span>
          </h2>
          <p className="text-[9px] font-bold uppercase tracking-[2px] text-slate-500">
            Administration
          </p>
        </div>

        <button
          onClick={closeMenu}
          className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"
          aria-label="Close admin menu"
        >
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        {groups.map((group) => (
          <div key={group} className="mb-6">
            <p className="mb-2 px-3 text-[9px] font-extrabold tracking-[2px] text-slate-600">
              {group}
            </p>

            <nav className="space-y-1">
              {adminNavigation
                .filter((item) => item.group === group)
                .map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.end}
                      onClick={closeMenu}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold transition-all ${
                          isActive
                            ? "border border-yellow-400/20 bg-yellow-400/10 text-yellow-300 shadow-lg shadow-yellow-500/5"
                            : "text-slate-400 hover:bg-white/5 hover:text-white"
                        }`
                      }
                    >
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
            </nav>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-xl border border-yellow-400/10 bg-yellow-400/[0.04] p-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-400/10 text-yellow-300">
            <ShieldCheck size={19} />
          </div>

          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-white">
              Administrator
            </p>
            <p className="text-[10px] text-slate-500">
              Administrative access
            </p>
          </div>
        </div>

        <button
          onClick={onSignOut}
          className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-400 transition hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut size={17} />
          Sign out
        </button>
      </div>
    </aside>
  );
}

const dashboardCounts = [
  ["Pending bank accounts", "banks", "user_bank_accounts", "status", "pending"],
  ["Pending bank changes", "banks", "bank_change_requests", "status", "pending"],
  ["Open support tickets", "support", "support_tickets", "status", "open"],
  ["Submitted identity changes", "identity-requests", "personal_info_change_requests", "status", "submitted"],
  ["Submitted deletions", "deletion-requests", "account_deletion_requests", "request_status", "submitted"],
];

async function readOverview(signal) {
  const tasks = [
    supabase.rpc("admin_get_analytics").abortSignal(signal),
    supabase.rpc("admin_get_recent_activity", { p_limit: 6 })
      .select("activity_id,activity_type,title,created_at").abortSignal(signal),
    ...dashboardCounts.map(([, , table, field, status]) =>
      supabase.from(table).select("id", { count: "exact", head: true })
        .eq(field, status).abortSignal(signal)
    ),
  ];
  const responses = await Promise.allSettled(tasks);
  const [analytics, activity, ...counts] = responses.map((response) =>
    response.status === "fulfilled" && !response.value.error ? response.value : null
  );
  return {
    metrics: analytics?.data,
    events: Array.isArray(activity?.data) ? activity.data : null,
    counts: counts.map((response) => response?.count),
    checked: new Date(),
  };
}

function statusCount(group, status) {
  const breakdown = group?.status_breakdown;
  if (!breakdown || typeof breakdown !== "object" || Array.isArray(breakdown)) return;
  return breakdown[status] ?? 0;
}

const hasCount = (value) => Number.isSafeInteger(value) && value >= 0;
const formatCount = (value) => hasCount(value) ? value.toLocaleString("en-IN") : "Unavailable";

function AdminOverview() {
  const [revision, setRevision] = useState(0);
  const [overview, setOverview] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    setOverview(null);
    readOverview(signal)
      .catch(() => ({ checked: new Date() }))
      .then((result) => {
        if (!signal.aborted) setOverview(result);
      });
    return () => controller.abort();
  }, [revision]);

  const metrics = overview?.metrics;
  const stats = [
    { label: "Total Users", value: metrics?.users?.total, icon: Users, path: "users" },
    { label: "Live Campaigns", value: metrics?.campaigns?.live, icon: Megaphone, path: "campaigns" },
    { label: "Total Leads", value: metrics?.leads?.total, icon: ClipboardList, path: "leads" },
    { label: "Pending Withdrawals", value: statusCount(metrics?.withdrawals, "pending"), icon: Wallet, path: "withdrawals" },
  ];
  const queue = [
    ["Pending leads", "leads", statusCount(metrics?.leads, "pending")],
    ["Leads under review", "leads", statusCount(metrics?.leads, "in_progress")],
    ["Pending withdrawals", "withdrawals", statusCount(metrics?.withdrawals, "pending")],
    ["Eligible referrals", "referrals", statusCount(metrics?.referrals, "eligible")],
    ...dashboardCounts.map(([label, path], index) => [label, path, overview?.counts?.[index]]),
  ];
  const partial = overview && (!overview.events || stats.some((item) => !hasCount(item.value))
    || queue.some(([, , count]) => !hasCount(count)));

  const quickLinks = [
    { title: "KYC Requests", desc: "Track PAN and face checks", path: "/admin/kyc", icon: ShieldCheck },
    { title: "Analytics", desc: "View performance and earnings", path: "/admin/analytics", icon: BarChart3 },
    { title: "Fraud Monitor", desc: "Review withdrawal signals and status history", path: "/admin/monitor", icon: ShieldCheck },
    { title: "Activity Logs", desc: "Review events and data export requests", path: "/admin/logs", icon: Activity },
    {
      title: "Campaign Management",
      desc: "Create and manage offers",
      path: "/admin/campaigns",
      icon: Megaphone,
    },
    {
      title: "Review Leads",
      desc: "Monitor lead submissions",
      path: "/admin/leads",
      icon: ClipboardList,
    },
    {
      title: "Referral Management",
      desc: "Review referrals and rewards",
      path: "/admin/referrals",
      icon: Gift,
    },
    {
      title: "Wallet & Earnings",
      desc: "Monitor partner wallet balances",
      path: "/admin/wallet",
      icon: Wallet,
    },
    {
      title: "Bank Management",
      desc: "Approve bank accounts and changes",
      path: "/admin/banks",
      icon: Landmark,
    },
    {
      title: "Identity Requests",
      desc: "Review profile identity changes",
      path: "/admin/identity-requests",
      icon: FileCheck2,
    },
    {
      title: "Deletion Requests",
      desc: "Review user deletion requests",
      path: "/admin/deletion-requests",
      icon: Trash2,
    },
    {
      title: "Withdrawal Requests",
      desc: "Review payout requests",
      path: "/admin/withdrawals",
      icon: CreditCard,
    },
    {
      title: "Platform Settings",
      desc: "Configure system options",
      path: "/admin/settings",
      icon: Settings,
    },
  ];

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-3xl border border-yellow-400/15 bg-gradient-to-br from-[#1b243d] via-[#111a30] to-[#101827] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-yellow-400/10 blur-3xl" />

        <div className="relative z-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-yellow-300">
            <ShieldCheck size={13} />
            Control Center
          </div>

          <h1 className="text-3xl font-black text-white sm:text-4xl">
            Admin <span className="text-yellow-400">Dashboard</span>
          </h1>

          <p className="mt-3 max-w-lg text-sm leading-6 text-slate-400">
            Manage campaigns, monitor partner activity, review leads and
            control platform operations from one central workspace.
          </p>

          <NavLink
            to="/admin/campaigns"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-5 py-3 text-sm font-extrabold text-black transition hover:brightness-110"
          >
            <Plus size={17} />
            Manage Campaigns
          </NavLink>
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Platform Overview</h2>
            <p role="status" className="mt-1 text-xs text-slate-400">
              {overview ? "Checked " + logDate.format(overview.checked) + " IST" : "Loading dashboard…"}
            </p>
          </div>
          <button disabled={!overview} onClick={() => setRevision((n) => n + 1)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm text-yellow-300 disabled:opacity-50">
            <RefreshCw size={16} className={!overview ? "animate-spin" : ""} /> Refresh dashboard
          </button>
        </div>
        {partial && <p role="alert" className="mb-4 text-sm text-amber-300">Some data is unavailable. Refresh to retry.</p>}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {stats.map(({ label, icon: Icon, path, value }) => (
            <NavLink key={path} to={"/admin/" + path}
              className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-yellow-400/50 sm:p-5">
              <Icon size={19} className="mb-3 text-yellow-300" />
              <p className="text-xs font-semibold text-slate-300">{label}</p>
              <p className={hasCount(value) ? "mt-2 break-words text-2xl font-black" : "mt-2 text-sm text-slate-400"}>
                {overview ? formatCount(value) : "…"}
              </p>
            </NavLink>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
        <h2 className="font-bold">Review queue</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {queue.map(([label, path, count]) => (
            <NavLink key={label} to={"/admin/" + path}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-3 text-sm hover:bg-white/10">
              <span className="text-slate-300">{label}</span>
              <span className="flex items-center gap-1 font-bold text-yellow-300">
                {overview ? formatCount(count) : "…"} <ChevronRight size={15} />
              </span>
            </NavLink>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-white">Recent Activity</h3>
            <NavLink to="/admin/logs" className="py-2 text-xs font-bold text-yellow-300">Activity Logs →</NavLink>
          </div>
          {!overview?.events?.length && (
            <p className="py-8 text-sm text-slate-400">
              {!overview ? "Loading activity…" : overview.events ? "No recent activity." : "Activity unavailable."}
            </p>
          )}
          <ul className="divide-y divide-white/10">
            {overview?.events?.map((event) => (
              <li key={event.activity_id} className="flex items-start gap-3 py-4">
                <Clock3 size={16} className="mt-1 shrink-0 text-emerald-300" />
                <div>
                  <p className="text-sm font-semibold text-slate-100">{event.title}</p>
                  <time className="text-xs text-slate-400" dateTime={event.created_at}>
                    {Number.isFinite(Date.parse(event.created_at)) ? logDate.format(new Date(event.created_at)) + " IST" : "Time unavailable"}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white">Quick Management</h3>
              <p className="mt-1 text-xs text-slate-500">
                Access important admin sections
              </p>
            </div>
            <UserCog size={19} className="text-yellow-300" />
          </div>

          <div className="mt-5 space-y-2">
            {quickLinks.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 transition hover:border-yellow-400/20 hover:bg-white/[0.05]"
                >
                  <div className="rounded-lg bg-yellow-400/10 p-2 text-yellow-300">
                    <Icon size={17} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-200">
                      {item.title}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {item.desc}
                    </p>
                  </div>

                  <ChevronRight size={16} className="text-slate-500" />
                </NavLink>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

function AdminSecurityOverview() {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6">
        <div className="flex items-center gap-2.5 text-yellow-300">
          <Lock size={20} />
          <h2 className="text-lg font-bold text-white">
            Security &amp; Account Controls
          </h2>
        </div>

        <p className="mt-2 text-xs leading-6 text-slate-400">
          Protected identity fields (Account ID, Referral Code,
          Registration Date) are locked against direct edits, and
          sensitive personal information updates follow verification
          and admin review.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <NavLink to="/admin/monitor" className="rounded-xl border border-yellow-300/30 px-4 py-3 text-xs font-bold text-yellow-200">Fraud Monitor</NavLink>
          <NavLink
            to="/admin/identity-requests"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-4 py-2.5 text-xs font-extrabold text-black"
          >
            <FileCheck2 size={15} />
            Open Identity Change Requests
          </NavLink>

          <NavLink
            to="/admin/deletion-requests"
            className="inline-flex items-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-xs font-extrabold text-rose-200"
          >
            <Trash2 size={15} />
            Open Deletion Requests
          </NavLink>
        </div>
      </div>

      <AdminPersonalInfoRequests />
    </div>
  );
}

const logSources = [
  { name: "Identity", table: "personal_identity_audit_logs", event: "action_type", detail: "actor_role" },
  { name: "Security", table: "security_audit_logs", event: "event_type", detail: "status" },
  { name: "Bank accounts", table: "bank_account_audit_logs", event: "action" },
  { name: "Data exports", table: "user_data_export_requests", event: "status", time: "requested_at", title: "Data export" },
];
const logPageSize = 20;
const logDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Kolkata",
});

function ActivityResults({ source, page, onPage }) {
  const timeField = source.time || "created_at";
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    async function readPage() {
      try {
        const start = page * logPageSize;
        const columns = ["id", timeField, source.event, source.detail].filter(Boolean);
        const { data, error } = source.table === "security_audit_logs"
          ? await supabase.rpc("spl_admin_monitor", {p_view: "security", p_offset: start}).abortSignal(controller.signal)
          : await supabase.from(source.table)
          .select(columns.join(","))
          .order(timeField, { ascending: false })
          .order("id", { ascending: false })
          .range(start, start + logPageSize)
          .abortSignal(controller.signal);
        if (error || !Array.isArray(data)) throw new Error("Read failed");
        if (!controller.signal.aborted) setResult({ rows: data });
      } catch {
        if (!controller.signal.aborted) setResult({ failed: true });
      }
    }
    readPage();
    return () => controller.abort();
  }, [source, page, timeField]);

  if (!result) return <p role="status" className="py-8 text-slate-300">Loading activity…</p>;
  if (result.failed) return <p role="alert" className="py-8 text-rose-300">Could not load activity. Check your access and try Refresh.</p>;

  const { rows } = result;
  const button = "rounded-xl border border-white/15 px-4 py-3 text-sm disabled:opacity-40";
  return (
    <>
      {!rows.length && <p role="status" className="py-8 text-slate-300">No visible events on this page.</p>}
      <ul className="divide-y divide-white/10">
        {rows.slice(0, logPageSize).map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-4">
            <div className="min-w-0">
              <p className="break-words font-semibold capitalize">{source.title && source.title + " · "}{String(row[source.event] || "Event").replaceAll("_", " ")}</p>
              {source.detail && row[source.detail] && (
                <p className="text-xs text-emerald-300">
                  {source.detail === "status" ? "Status" : "Actor role"} · {row[source.detail]}
                </p>
              )}
            </div>
            <time className="text-xs text-slate-300" dateTime={row[timeField]}>
              {row[timeField] && Number.isFinite(Date.parse(row[timeField]))
                ? logDate.format(new Date(row[timeField])) + " IST" : "Time unavailable"}
            </time>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-4">
        <button className={button} disabled={!page} onClick={() => onPage(page - 1)}>Previous</button>
        <span className="text-xs text-slate-300">Page {page + 1}</span>
        <button className={button} disabled={rows.length <= logPageSize} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </>
  );
}

function AdminActivityLogs() {
  const [source, setSource] = useState(logSources[0]);
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  return (
    <section className="space-y-5 rounded-3xl border border-white/10 bg-[#07152c] p-4 text-white sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Activity Logs</h2>
          <p className="mt-1 text-sm text-slate-300">Read-only history · Newest first · India time</p>
        </div>
        <button className="rounded-xl border border-white/15 px-4 py-3 text-sm" onClick={() => {
          setPage(0);
          setRevision((n) => n + 1);
        }}>Refresh</button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Activity category">
        {logSources.map((item) => (
          <button key={item.table} aria-pressed={source === item}
            className="rounded-xl bg-white/5 px-4 py-3 text-sm font-bold aria-pressed:bg-emerald-400 aria-pressed:text-slate-950"
            onClick={() => { setSource(item); setPage(0); }}>
            {item.name}
          </button>
        ))}
      </div>
      {source.table === "security_audit_logs" && <p className="text-xs text-slate-400">Member-reported security events. Review these alongside server records.</p>}
      <ActivityResults key={[source.table, page, revision].join("-")} source={source} page={page} onPage={setPage} />
    </section>
  );
}

function AdminMonitor() {
  const [view, setView] = useState("flags");
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const action = "rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold hover:bg-white/5 disabled:opacity-40";
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold"><ShieldCheck className="text-yellow-300" /> Fraud Monitor</h2>
        <button className={action} onClick={() => setRevision(r => r + 1)}>Refresh</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {["flags", "history"].map(id => (
          <button key={id} aria-pressed={view === id} onClick={() => {setPage(0); setView(id);}}
            className={action + (view === id ? " bg-yellow-400/15 text-yellow-200" : "")}>
            {id === "flags" ? "Review queue" : "Withdrawal history"}
          </button>
        ))}
        <NavLink className="px-3 py-2 text-sm text-sky-300" to="/admin/logs">Activity logs →</NavLink>
      </div>
      <p className="max-w-3xl text-sm leading-6 text-slate-300">
        {view === "flags"
          ? "Review open requests when a member has 3+ requests in 24 hours, 2+ refunds in 7 days, or a linked bank approved within 24 hours before the request. These signals do not establish fraud or block payments."
          : "New requests and status changes recorded since monitoring began. Times shown in IST."}
      </p>
      <MonitorRows key={[view,page,revision].join("-")} view={view} page={page} onPage={setPage} action={action} />
    </section>
  );
}

function MonitorRows({view, page, onPage, action}) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      try {
        const {data, error} = await supabase.rpc("spl_admin_monitor", {
          p_view: view, p_offset: page * logPageSize
        }).abortSignal(controller.signal);
        if (error || !Array.isArray(data)) throw new Error();
        if (!controller.signal.aborted) setResult({rows:data});
      } catch {
        if (!controller.signal.aborted) setResult({failed:true});
      }
    }
    read();
    return () => controller.abort();
  }, [view,page]);
  if (!result) return <p role="status">Loading records…</p>;
  if (result.failed) return <p role="alert" className="text-rose-300">Records unavailable. Check access and try Refresh.</p>;
  const {rows} = result;
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 sm:px-6">
      {!rows.length && <p role="status" className="py-8 text-slate-300">
        {page ? "No records on this page." : view === "flags" ? "No open requests match these rules." : "No withdrawal events recorded yet."}
      </p>}
      <ol className="divide-y divide-white/10">
        {rows.slice(0, logPageSize).map(row => (
          <li key={row.id ?? row.request_id} className="flex flex-wrap items-center justify-between gap-4 py-5">
            <div className="min-w-0 space-y-2">
              <p className="break-words font-bold">
                {row.member_code || "Member ID unavailable"} · {view === "flags"
                  ? "₹" + Number(row.amount).toLocaleString("en-IN") + " · " + row.status
                  : (row.previous_status || "Created") + " → " + row.status}
              </p>
              {view === "flags" ? (
                <div className="flex flex-wrap gap-2 text-xs font-medium text-amber-200">
                  {row.requests_24h >= 3 && <span>{row.requests_24h} requests in 24h</span>}
                  {row.refunds_7d >= 2 && <span>{row.refunds_7d} refunds in 7d</span>}
                  {row.recent_bank && <span>Newly approved bank</span>}
                </div>
              ) : <p className="text-sm text-slate-300">{row.actor_type} {row.actor_code}</p>}
              <p className="break-all text-xs text-slate-400">Request {row.request_id}</p>
              <time className="block text-xs text-slate-400">{logDate.format(new Date(row.created_at))} IST</time>
            </div>
            <NavLink to={"/admin/withdrawals/" + row.request_id} className="rounded-xl border border-yellow-400/25 px-4 py-3 text-sm font-bold text-yellow-200">Open request →</NavLink>
          </li>
        ))}
      </ol>
      <div className="flex items-center justify-between gap-2 border-t border-white/10 py-4">
        <button className={action} disabled={!page} onClick={() => onPage(page-1)}>Previous</button>
        <span className="text-xs text-slate-300">Page {page+1}</span>
        <button className={action} disabled={rows.length <= logPageSize} onClick={() => onPage(page+1)}>Next</button>
      </div>
    </div>
  );
}

function AdminKyc() {
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [ack, setAck] = useState(null);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    async function load() {
      try {
        const { data, error } = await supabase.rpc("spl_kyc_admin", {
          p_offset: page * 20, p_ack: ack
        }).abortSignal(controller.signal);
        if (error || !Array.isArray(data)) throw new Error();
        if (active) setRows(data);
      } catch {
        if (active) { setRows([]); setError(true); }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; controller.abort(); };
  }, [page, revision, ack]);
  function update(next, id = null) {
    setLoading(true);
    setAck(id);
    setPage(next);
    setRevision(n=>n+1);
  }
  const btn = "rounded-xl border border-white/15 px-4 py-3 text-sm font-bold disabled:opacity-40";
  return (
    <section className="space-y-5 rounded-3xl border border-white/10 bg-[#07152c] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">KYC Requests</h2>
        <button className={btn} disabled={loading} onClick={()=>update(0)}>Refresh</button>
      </div>
      <p className="text-sm leading-6 text-slate-300">Acknowledge a request to let the member know it was seen. Only provider results can confirm verification.</p>
      {loading ? <p role="status">Loading requests…</p> : error ?
        <p role="alert" className="text-rose-300">Could not confirm the queue. Refresh to retry.</p>
        : rows.length === 0 ? <p className="py-6 text-slate-400">No KYC requests on this page.</p> :
        <ul className="divide-y divide-white/10">
        {rows.slice(0,20).map(row=>(
          <li key={row.request_id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p className="font-bold">{row.member_code} · {row.request_id.slice(0,8).toUpperCase()}</p>
              <p className="mt-1 text-xs text-slate-400">{logDate.format(new Date(row.requested_at))} IST</p>
              <p className="mt-2 text-sm capitalize">PAN · {row.pan_status} &nbsp; Face · {row.face_status}</p>
            </div>
            {row.acknowledged_at ? <span className="text-sm text-emerald-300">Acknowledged</span> :
              <button className={btn} onClick={()=>update(page,row.request_id)}>Acknowledge</button>}
          </li>
        ))}
        </ul>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className={btn} disabled={loading || !page} onClick={()=>update(page-1)}>Previous</button>
        <span className="text-xs">Page {page+1}</span>
        <button className={btn} disabled={loading || rows.length<=20} onClick={()=>update(page+1)}>Next</button>
      </div>
    </section>
  );
}

function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<AdminOverview />} />
      <Route path="intelligence" element={<BusinessIntelligencePage />} />
      <Route path="levels" element={<PartnerLevelsAdminPage />} />

      <Route path="campaigns" element={<CampaignsPage />} />
      <Route path="users" element={<AdminUsersPage />} />
      <Route path="leads" element={<LeadManagementPage />} />
      <Route path="referrals" element={<ReferralManagementPage />} />

      <Route
        path="wallet"
        element={<WalletManagementPage />}
      />

      <Route path="withdrawals" element={<WithdrawalsPage />} />

      <Route path="banks" element={<BankManagementPage />} />

      <Route path="support" element={<AdminSupportPage />} />

      <Route
        path="notifications"
        element={<AdminNotificationsPage />}
      />

      <Route path="analytics" element={<AnalyticsPage />} />

      <Route
        path="identity-requests"
        element={<AdminPersonalInfoRequests />}
      />

      <Route
        path="personal-info-requests"
        element={
          <Navigate to="/admin/identity-requests" replace />
        }
      />

      <Route
        path="deletion-requests"
        element={<AdminDeletionRequests />}
      />

      <Route
        path="security"
        element={<AdminSecurityOverview />}
      />

      <Route
        path="settings"
        element={<AdminSettingsPage />}
      />

      <Route path="kyc" element={<AdminKyc />} />
      <Route path="monitor" element={<AdminMonitor />} />
      <Route path="withdrawals/:requestId" element={<WithdrawalsPage />} />
      <Route path="logs" element={<AdminActivityLogs />} />

      <Route
        path="*"
        element={<Navigate to="/admin" replace />}
      />
    </Routes>
  );
}

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const { logout } = useAuth();

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const handleSignOut = async () => {
    try {
      await logout();
    } finally {
      navigate("/partner-login", { replace: true });
    }
  };

  const currentPage =
    adminNavigation.find(
      (item) =>
        item.path === location.pathname ||
        (item.path === "/admin/withdrawals" && location.pathname.startsWith(item.path + "/"))
    ) || adminNavigation[0];

  return (
    <div className="min-h-screen bg-[#080d19] text-white">
      {menuOpen && (
        <button
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label="Close admin navigation overlay"
        />
      )}

      <div className="fixed inset-y-0 left-0 z-50 hidden w-[260px] lg:block">
        <AdminSidebar
          closeMenu={() => setMenuOpen(false)}
          onSignOut={handleSignOut}
        />
      </div>

      <div
        inert={!menuOpen}
        className={`fixed inset-y-0 left-0 z-50 w-[280px] max-w-full transition-transform duration-300 lg:hidden ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <AdminSidebar
          closeMenu={() => setMenuOpen(false)}
          onSignOut={handleSignOut}
        />
      </div>

      <div className="min-h-screen lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-white/10 bg-[#080d19]/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(true)}
              className="rounded-xl border border-white/10 p-2.5 text-slate-300 hover:bg-white/5 lg:hidden"
              aria-expanded={menuOpen}
              aria-label="Open admin navigation"
            >
              <Menu size={20} />
            </button>

            <div>
              <h1 className="text-sm font-bold text-white sm:text-base">
                {currentPage.label}
              </h1>

              <p className="hidden text-[11px] text-slate-500 sm:block">
                SPL LEADX • Admin Control Center
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/admin/notifications"
              aria-label="Admin notifications"
              className="rounded-xl border border-white/10 p-2.5 text-slate-300 transition hover:border-yellow-400/30 hover:text-yellow-300"
            >
              <Bell size={18} />
            </NavLink>

            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-yellow-400/10 text-yellow-300">
                <ShieldCheck size={16} />
              </div>

              <span className="hidden text-xs font-bold text-slate-300 sm:block">
                Administrator
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] px-4 py-6 pb-10 sm:px-7 sm:py-8 lg:px-9">
          <AdminRoutes />
        </main>
      </div>
    </div>
  );
}
