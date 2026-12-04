
import { useState } from "react";
import {
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Wallet,
  Users,
  UserRound,
  Bell,
  Headset,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

import ProfilePage from "../pages/ProfilePage.jsx";

const navigation = [
  { label: "Dashboard", path: "/app", icon: LayoutDashboard, end: true },
  { label: "Explore Offers", path: "/app/campaigns", icon: BriefcaseBusiness },
  { label: "My Wallet", path: "/app/wallet", icon: Wallet },
  { label: "Referrals", path: "/app/referrals", icon: Users },
  { label: "Notifications", path: "/app/notifications", icon: Bell },
  { label: "Help & Support", path: "/app/support", icon: Headset },
  { label: "My Profile", path: "/app/profile", icon: UserRound },
];

function UserSidebar({ closeMenu }) {
  return (
    <aside className="flex h-full flex-col border-r border-white/10 bg-[#0a1020]">
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-300 to-amber-600 text-lg font-black text-black shadow-lg shadow-yellow-500/10">
          S
        </div>
        <div>
          <h2 className="text-lg font-black tracking-wide text-white">
            SPL <span className="text-yellow-400">LEADX</span>
          </h2>
          <p className="text-[10px] font-semibold uppercase tracking-[2px] text-slate-500">
            Partner Dashboard
          </p>
        </div>
        <button
          onClick={closeMenu}
          className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
      </div>

      <div className="px-4 pt-7">
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[2px] text-slate-500">
          Workspace
        </p>

        <nav className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                    isActive
                      ? "border border-yellow-400/20 bg-yellow-400/10 text-yellow-300 shadow-lg shadow-yellow-500/5"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`
                }
              >
                <Icon size={18} />
                {item.label}
                {item.label === "Explore Offers" && (
                  <ArrowUpRight size={14} className="ml-auto opacity-60" />
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto p-4">
        <div className="rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/10 to-indigo-500/5 p-4">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-400/10 text-blue-300">
            <ShieldCheck size={19} />
          </div>
          <p className="text-sm font-bold text-white">Secure Partner Zone</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Your account and activity will be protected by SPL LEADX security.
          </p>
        </div>

        <button
          onClick={() => {
            window.location.href = "/login";
          }}
          className="mt-4 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-400 transition hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut size={18} />
          Sign out
        </button>

        <p className="mt-4 text-center text-[10px] text-slate-600">
          SPL LEADX • Partner Platform
        </p>
      </div>
    </aside>
  );
}

function EmptyPage({ title, description, icon: Icon }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center rounded-3xl border border-white/10 bg-white/[0.02] px-6 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-yellow-400/20 bg-yellow-400/10 text-yellow-300">
        <Icon size={28} />
      </div>
      <h2 className="text-xl font-bold text-white">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
        {description}
      </p>
      <span className="mt-5 rounded-full border border-blue-400/20 bg-blue-400/10 px-4 py-2 text-xs font-semibold text-blue-300">
        Backend integration pending
      </span>
    </div>
  );
}

function DashboardHome() {
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-yellow-400/15 bg-gradient-to-br from-[#182039] via-[#111a30] to-[#101827] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-yellow-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 right-1/4 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative z-10 max-w-xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1.5 text-xs font-semibold text-yellow-300">
            <Sparkles size={14} />
            Welcome to SPL LEADX
          </div>

          <h1 className="text-3xl font-black leading-tight text-white sm:text-4xl">
            Turn your efforts into
            <span className="block text-yellow-400">real opportunities.</span>
          </h1>

          <p className="mt-3 max-w-md text-sm leading-6 text-slate-400">
            Explore available campaigns, complete eligible tasks and track
            your progress from one dashboard.
          </p>

          <NavLink
            to="/app/campaigns"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-5 py-3 text-sm font-extrabold text-black shadow-lg shadow-yellow-500/10 transition hover:brightness-110"
          >
            Explore Offers
            <ArrowUpRight size={17} />
          </NavLink>
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-white">Your Overview</h2>
          <p className="mt-1 text-xs text-slate-500">
            Your account summary will appear here.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total Earnings", value: "—", icon: Wallet },
            { label: "Available Balance", value: "—", icon: Wallet },
            { label: "Successful Leads", value: "—", icon: ShieldCheck },
            { label: "Pending Leads", value: "—", icon: BriefcaseBusiness },
          ].map((item) => {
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
                  <div className="rounded-xl bg-yellow-400/10 p-2 text-yellow-300">
                    <Icon size={18} />
                  </div>
                </div>
                <p className="mt-5 text-2xl font-black text-white">
                  {item.value}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  Awaiting live account data
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-400/10 text-blue-300">
            <BriefcaseBusiness size={20} />
          </div>
          <div>
            <h3 className="font-bold text-white">Campaign Activity</h3>
            <p className="text-xs text-slate-500">
              Your campaign activity will be displayed here.
            </p>
          </div>
        </div>
        <div className="mt-5 rounded-xl border border-dashed border-white/10 py-8 text-center">
          <p className="text-sm font-semibold text-slate-300">
            No campaign activity to display
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Connect the backend to load your real campaign records.
          </p>
        </div>
      </section>
    </div>
  );
}

function PageRoutes() {
  return (
    <Routes>
      <Route index element={<DashboardHome />} />

      <Route
        path="campaigns"
        element={
          <EmptyPage
            title="Explore Offers"
            description="Available campaigns and their reward details will appear here."
            icon={BriefcaseBusiness}
          />
        }
      />

      <Route
        path="wallet"
        element={
          <EmptyPage
            title="My Wallet"
            description="Your real balance, transaction history and withdrawal options will appear here."
            icon={Wallet}
          />
        }
      />

      <Route
        path="referrals"
        element={
          <EmptyPage
            title="Referral Center"
            description="Your referral code, invited partners and referral rewards will appear here."
            icon={Users}
          />
        }
      />

      <Route
        path="notifications"
        element={
          <EmptyPage
            title="Notifications"
            description="Important account, campaign and payment updates will appear here."
            icon={Bell}
          />
        }
      />

      <Route
        path="support"
        element={
          <EmptyPage
            title="Help & Support"
            description="Your private support conversation with the SPL LEADX admin will appear here."
            icon={Headset}
          />
        }
      />

      <Route path="profile" element={<ProfilePage />} />

      <Route path="*" element={<Navigate to="/app" replace />} />
    </Routes>
  );
}

export default function UserLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const currentPage =
    navigation.find((item) => item.path === location.pathname) || navigation[0];

  return (
    <div className="min-h-screen bg-[#080d19] text-white">
      {menuOpen && (
        <button
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label="Close navigation overlay"
        />
      )}

      <div className="fixed inset-y-0 left-0 z-50 hidden w-[260px] lg:block">
        <UserSidebar closeMenu={() => setMenuOpen(false)} />
      </div>

      <div
        className={`fixed inset-y-0 left-0 z-50 w-[280px] transition-transform duration-300 lg:hidden ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <UserSidebar closeMenu={() => setMenuOpen(false)} />
      </div>

      <div className="min-h-screen lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-white/10 bg-[#080d19]/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(true)}
              className="rounded-xl border border-white/10 p-2.5 text-slate-300 hover:bg-white/5 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            <div>
              <h1 className="text-sm font-bold text-white sm:text-base">
                {currentPage.label}
              </h1>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                SPL LEADX Partner Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/app/notifications"
              aria-label="Notifications"
              className="relative rounded-xl border border-white/10 p-2.5 text-slate-300 transition hover:border-yellow-400/30 hover:text-yellow-300"
            >
              <Bell size={18} />
            </NavLink>

            <NavLink
              to="/app/profile"
              aria-label="My profile"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-yellow-400/20 bg-yellow-400/10 text-yellow-300"
            >
              <UserRound size={19} />
            </NavLink>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-6 pb-28 sm:px-7 sm:py-8 lg:px-9 lg:pb-10">
          <PageRoutes />
        </main>

        <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-white/10 bg-[#0a1020]/95 px-1 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-xl lg:hidden">
          {[
            navigation[0],
            navigation[1],
            navigation[2],
            navigation[3],
            navigation[6],
          ].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-semibold transition ${
                    isActive ? "text-yellow-300" : "text-slate-500"
                  }`
                }
              >
                <Icon size={19} />
                <span>
                  {item.label === "Explore Offers"
                    ? "Offers"
                    : item.label === "My Wallet"
                      ? "Wallet"
                      : item.label === "Dashboard"
                        ? "Home"
                        : item.label === "My Profile"
                          ? "Profile"
                          : item.label}
                </span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
