
import { useState } from "react";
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
  Plus,
  Clock3,
  FileCheck2,
  Lock,
  Trash2,
  Gift,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import CampaignsPage from "../pages/CampaignsPage";
import LeadManagementPage from "../pages/admin/LeadManagementPage";
import ReferralManagementPage from "../pages/admin/ReferralManagementPage";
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
  const groups = [...new Set(adminNavigation.map((item) => item.group))];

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

                      {item.label === "Withdrawals" && (
                        <span className="ml-auto h-2 w-2 rounded-full bg-yellow-400" />
                      )}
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
              Super Admin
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

function AdminOverview() {
  const stats = [
    { label: "Total Users", value: "—", icon: Users },
    { label: "Active Campaigns", value: "—", icon: Megaphone },
    { label: "Total Leads", value: "—", icon: ClipboardList },
    { label: "Pending Withdrawals", value: "—", icon: Wallet },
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
        <div className="mb-4">
          <h2 className="text-lg font-bold text-white">Platform Overview</h2>
          <p className="mt-1 text-xs text-slate-500">
            Live statistics will load from the connected database.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-yellow-400/20"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-400">
                    {item.label}
                  </p>
                  <div className="rounded-xl bg-white/5 p-2.5 text-yellow-300">
                    <Icon size={19} />
                  </div>
                </div>

                <p className="mt-5 text-3xl font-black text-white">
                  {item.value}
                </p>

                <p className="mt-1 text-[10px] text-slate-500">
                  Awaiting live database data
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white">Recent Activity</h3>
              <p className="mt-1 text-xs text-slate-500">
                Latest platform operations
              </p>
            </div>
            <Activity size={19} className="text-blue-300" />
          </div>

          <div className="mt-5 flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 px-4 text-center">
            <Clock3 size={23} className="text-slate-500" />
            <p className="mt-3 text-sm font-semibold text-slate-300">
              No activity records
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Activity records will appear after database integration.
            </p>
          </div>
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
            {[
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
                desc: "Review referrals and ₹50 rewards",
                path: "/admin/referrals",
                icon: Gift,
              },
              {
                title: "Identity Requests",
                desc: "Approve or reject profile identity changes",
                path: "/admin/identity-requests",
                icon: FileCheck2,
              },
              {
                title: "Deletion Requests",
                desc: "Review user account deletion requests",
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
            ].map((item) => {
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
          Protected identity fields (Account ID, Referral Code, Registration
          Date) are locked against direct edits, and sensitive personal
          information updates follow verification and admin review.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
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

function AdminPlaceholder({ title, description, icon: Icon }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center rounded-3xl border border-white/10 bg-white/[0.02] px-6 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-yellow-400/20 bg-yellow-400/10 text-yellow-300">
        <Icon size={28} />
      </div>

      <h2 className="text-xl font-bold text-white">{title}</h2>

      <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
        {description}
      </p>

      <span className="mt-5 rounded-full border border-blue-400/20 bg-blue-400/10 px-4 py-2 text-xs font-semibold text-blue-300">
        Module structure ready • Backend pending
      </span>
    </div>
  );
}

function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<AdminOverview />} />

      <Route path="campaigns" element={<CampaignsPage />} />

      <Route
        path="users"
        element={
          <AdminPlaceholder
            title="User Management"
            description="Manage partner accounts, user status, profiles, KYC and account permissions."
            icon={Users}
          />
        }
      />

      <Route
        path="leads"
        element={<LeadManagementPage />}
      />

      <Route
        path="referrals"
        element={<ReferralManagementPage />}
      />

      <Route
        path="wallet"
        element={
          <AdminPlaceholder
            title="Wallet & Earnings"
            description="Monitor partner earnings, reward credits, adjustments and transaction history."
            icon={Wallet}
          />
        }
      />

      <Route
        path="withdrawals"
        element={
          <AdminPlaceholder
            title="Withdrawal Management"
            description="Review withdrawal requests, verify payment details and manage payout status."
            icon={CreditCard}
          />
        }
      />

      <Route
        path="support"
        element={
          <AdminPlaceholder
            title="Support Center"
            description="Manage private conversations and support requests between users and administrators."
            icon={MessageCircle}
          />
        }
      />

      <Route
        path="notifications"
        element={
          <AdminPlaceholder
            title="Notification Center"
            description="Create and manage platform announcements and user notifications."
            icon={Bell}
          />
        }
      />

      <Route
        path="analytics"
        element={
          <AdminPlaceholder
            title="Analytics"
            description="Review campaign performance, user growth, lead conversion and platform earnings."
            icon={BarChart3}
          />
        }
      />

      <Route
        path="identity-requests"
        element={<AdminPersonalInfoRequests />}
      />

      <Route
        path="personal-info-requests"
        element={<Navigate to="/admin/identity-requests" replace />}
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
        element={
          <AdminPlaceholder
            title="Admin Settings"
            description="Manage platform configuration, permissions, security and operational settings."
            icon={Settings}
          />
        }
      />

      <Route
        path="logs"
        element={
          <AdminPlaceholder
            title="Activity Logs"
            description="Track administrative actions and important system events."
            icon={FileText}
          />
        }
      />

      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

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
        item.path === location.pathname &&
        (item.end || location.pathname === item.path)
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
        className={`fixed inset-y-0 left-0 z-50 w-[280px] transition-transform duration-300 lg:hidden ${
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
                Super Admin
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
