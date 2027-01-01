
import React, { useState, memo } from "react";
import {
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
} from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import {
  LayoutDashboard,
  BarChart3,
  Gem,
  BriefcaseBusiness,
  Wallet,
  Users,
  UserRound,
  Bell,
  Headset,
  LogOut,
  Menu,
  X,
  ClipboardList,
  ChevronRight,
  IdCard,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import { useNotifications } from "../context/NotificationContext";
import PushPermissionPrompt from "../components/PushPermissionPrompt";
import { useStaffAccess } from "../hooks/useStaffAccess";
import {useCurrentMemberName} from "../hooks/useCurrentMemberName";
import {useProfileAvatar} from "../hooks/useProfileAvatar";

import PartnerLevelsPage from "../pages/PartnerLevelsPage.jsx";
import PartnerIntelligencePage from "../pages/PartnerIntelligencePage.jsx";
import HomePage from "../pages/HomePage.jsx";
import ProfilePage from "../pages/ProfilePage.jsx";
import PartnerCardPage from "../pages/PartnerCardPage.jsx";
import PersonalInformationPage from "../pages/PersonalInformationPage.jsx";
import BankDetailsPage from "../pages/BankDetailsPage.jsx";
import KYCPage from "../pages/KYCPage.jsx";
import SecurityPage from "../pages/SecurityPage.jsx";
import LegalPage from "../pages/LegalPage.jsx";
import NotificationsPage from "../pages/NotificationsPage.jsx";
import SupportPage from "../pages/SupportPage.jsx";
import WalletPage from "../pages/WalletPage.jsx";
import WithdrawalPage from "../pages/WithdrawalPage.jsx";
import ReferralPage from "../pages/ReferralPage.jsx";

import TasksPage from "../pages/TasksPage.jsx";
import CampaignDetailsPage from "../pages/CampaignDetailsPage.jsx";
import LeadSubmissionPage from "../pages/LeadSubmissionPage.jsx";
import MyLeadsPage from "../pages/MyLeadsPage.jsx";
import LeadDetailsPage from "../pages/LeadDetailsPage.jsx";

/* =========================================
   NAVIGATION CONFIG
========================================= */

const navigation = [
  { label: "Dashboard", path: "/app", icon: LayoutDashboard },
  { label: "Partner Intelligence", path: "/app/insights", icon: BarChart3 },
  { label: "Partner Levels", path: "/app/levels", icon: Gem },
  { label: "Explore Tasks", path: "/app/tasks", icon: BriefcaseBusiness },
  { label: "My Leads", path: "/app/leads", icon: ClipboardList },
  { label: "My Wallet", path: "/app/wallet", icon: Wallet },
  { label: "Referrals", path: "/app/referrals", icon: Users },
  { label: "Notifications", path: "/app/notifications", icon: Bell },
  { label: "Support", path: "/app/support", icon: Headset },
  { label: "My Partner Card", path: "/app/profile/partner-card", icon: IdCard },
  { label: "My Profile", path: "/app/profile", icon: UserRound },
];

const mobileNavigation = [
  { label: "Home", path: "/app", icon: LayoutDashboard },
  { label: "Tasks", path: "/app/tasks", icon: BriefcaseBusiness },
  { label: "Wallet", path: "/app/wallet", icon: Wallet },
  { label: "Referrals", path: "/app/referrals", icon: Users },
  { label: "Profile", path: "/app/profile", icon: UserRound },
];

/* =========================================
   SHARED BRAND MARK
========================================= */

const BrandMark = memo(function BrandMark({ size = "large" }) {
  const small = size === "small";

  return (
    <div
      className={`spl-brand-mark ${
        small ? "h-10 w-10 rounded-xl" : "h-14 w-14 rounded-2xl"
      }`}
    >
      <div className="spl-brand-orbit" />
      <span className={small ? "text-xl" : "text-3xl"}>S</span>
      <span className="spl-brand-dot" />
    </div>
  );
});

/* =========================================
   REUSABLE NAVIGATION
========================================= */

const NavItems = memo(function NavItems({
  mobile = false,
  onNavigate,
  showStaff = false,
}) {
  const location=useLocation();
  return (
    <nav className="space-y-1.5">
      {(showStaff ? [...navigation, { label: "Staff Workspace", path: "/staff", icon: BriefcaseBusiness }] : navigation).map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/app"||(item.path==="/app/profile"&&location.pathname.startsWith("/app/profile/partner-card"))}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors duration-150 ${
                isActive
                  ? "border-green-300/25 bg-gradient-to-r from-green-400/15 to-sky-400/[0.08] text-green-300"
                  : "border-transparent text-slate-400 hover:border-sky-300/10 hover:bg-white/[0.04] hover:text-white"
              } ${mobile ? "w-full" : ""}`
            }
          >
            <Icon size={18} className="shrink-0" />

            <span>{item.label}</span>

            <ChevronRight
              size={14}
              className="ml-auto opacity-0 transition-opacity group-hover:opacity-60"
            />
          </NavLink>
        );
      })}
    </nav>
  );
});

/* =========================================
   MOBILE BOTTOM NAVIGATION
========================================= */

const BottomNavigation = memo(function BottomNavigation() {
  return (
    <nav className="spl-bottom-nav fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 px-1 spl-safe-bottom pt-2 lg:hidden">
      {mobileNavigation.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/app"}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition-colors duration-150 ${
                isActive
                  ? "spl-bottom-active"
                  : "text-slate-500 hover:text-slate-200"
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute -top-2 h-[3px] w-8 rounded-full bg-green-400 shadow-[0_0_10px_rgba(74,222,128,0.65)]" />
                )}

                <span
                  className={`flex h-8 w-10 items-center justify-center rounded-xl ${
                    isActive ? "bg-green-400/10" : ""
                  }`}
                >
                  <Icon size={19} />
                </span>

                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
});

/* =========================================
   USER APPLICATION LAYOUT
========================================= */

function UserLayout() {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const profilePhoto=useProfileAvatar(user?.id);
  const { access } = useStaffAccess({monitor:true});
  const showStaff = access?.role === "staff" || access?.role === "super_admin";
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const pathname = location.pathname;
  const currentName=useCurrentMemberName(user?.id,pathname);

  const currentPage =
    pathname.startsWith("/app/tasks/") &&
    pathname.includes("/submit/")
      ? "Lead Submission"
      : pathname.startsWith("/app/tasks/") &&
        pathname !== "/app/tasks"
      ? "Campaign Details"
      : pathname.startsWith("/app/leads/")
      ? "Lead Details"
      : pathname.endsWith("/withdrawal")
      ? "Withdraw Money"
      : pathname.endsWith("/legal")
      ? "Legal & Policies"
      : pathname.endsWith("/security")
      ? "Security & Account"
      : navigation.find(
          (item) =>
            item.path === pathname ||
            (item.path !== "/app" &&
              pathname.startsWith(item.path))
        )?.label || "Dashboard";

  const displayName =
    currentName ||
    user?.email ||
    "User Account";

  const avatarLetter = displayName.charAt(0).toUpperCase();

  return (
    <div className="spl-app-shell min-h-screen bg-[#040914] text-white">
      <style>{`
        .spl-sidebar {
          background: linear-gradient(180deg, #091728 0%, #050d18 100%);
          border-right: 1px solid rgba(125, 211, 252, 0.14);
        }

        .spl-brand-mark {
          position: relative;
          display: flex;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          color: #dff8ff;
          font-weight: 950;
          font-style: italic;
          background:
            radial-gradient(circle at 25% 15%, rgba(125, 211, 252, 0.35), transparent 48%),
            linear-gradient(145deg, #133956, #061320 72%);
          border: 1px solid rgba(125, 211, 252, 0.35);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.16),
            0 0 18px rgba(14, 165, 233, 0.12);
        }

        .spl-brand-mark > span:first-of-type {
          position: relative;
          z-index: 2;
          background: linear-gradient(145deg, #ffffff, #7dd3fc 48%, #4ade80);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .spl-brand-orbit {
          position: absolute;
          width: 145%;
          height: 55%;
          border: 1px solid rgba(74, 222, 128, 0.48);
          border-radius: 50%;
          transform: rotate(-35deg);
        }

        .spl-brand-dot {
          position: absolute;
          right: 20%;
          top: 20%;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #fde047;
        }

        .spl-header-glass {
          background: rgba(4, 9, 20, 0.97);
          border-bottom: 1px solid rgba(125, 211, 252, 0.14);
        }

        .spl-bottom-nav {
          background: #07111f;
          border-top: 1px solid rgba(125, 211, 252, 0.16);
          box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.3);
        }

        .spl-bottom-active {
          color: #86efac;
          text-shadow: 0 0 10px rgba(74, 222, 128, 0.35);
        }

        .spl-avatar {
          background: linear-gradient(145deg, rgba(14, 165, 233, 0.24), rgba(34, 197, 94, 0.18));
          border: 1px solid rgba(125, 211, 252, 0.28);
        }

        @media (prefers-reduced-motion: reduce) {
          .spl-app-shell *,
          .spl-app-shell *::before,
          .spl-app-shell *::after {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
          }
        }
      `}</style>

      <div className="flex min-h-screen">
        {/* DESKTOP SIDEBAR */}

        <aside className="spl-sidebar sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col p-5 lg:flex">
          <NavLink to="/app" className="mb-8 flex items-center gap-3 px-1">
            <BrandMark />

            <div>
              <p className="text-lg font-black tracking-wide text-white">
                SPL <span className="text-green-400">LEADX</span>
              </p>

              <p className="mt-0.5 text-[9px] font-bold tracking-[0.22em] text-slate-400">
                PARTNER PLATFORM
              </p>
            </div>
          </NavLink>

          <div className="mb-3 flex items-center justify-between px-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              Main Menu
            </p>

            <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
          </div>

          <NavItems showStaff={showStaff} />

          <div className="mt-auto pt-6">
            <div className="mb-3 rounded-2xl border border-sky-300/15 bg-white/[0.035] p-3">
              <div className="flex items-center gap-3">
                <div className="spl-avatar flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold text-green-200">
                  {profilePhoto?<img src={profilePhoto} alt="" className="h-full w-full rounded-[inherit] object-cover"/>:avatarLetter}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {displayName}
                  </p>

                  <p className="mt-0.5 text-[10px] text-slate-400">
                    SPL LEADX Partner
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-400 transition-colors hover:bg-red-500/10"
            >
              <LogOut size={18} />
              Logout
            </button>

            <p className="mt-3 text-center text-[9px] tracking-widest text-slate-600">
              POWERED BY SPL LEADX
            </p>
          </div>
        </aside>

        {/* MAIN CONTENT */}

        <div className="min-w-0 flex-1">
          {/* TOP HEADER */}

          <header className="spl-header-glass spl-safe-header sticky top-0 z-30 flex min-h-[80px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:min-h-[72px] lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => setMenuOpen((previous) => !previous)}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-sky-300/15 bg-white/[0.04] text-slate-300 transition-colors hover:bg-sky-300/10 hover:text-white lg:hidden"
                aria-label="Toggle menu"
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>

              <div className="min-w-0">
                <p className="truncate text-base font-extrabold text-white">
                  {currentPage}
                </p>

                <p className="mt-0.5 hidden text-[10px] text-slate-400 sm:block">
                  Your SPL LEADX partner workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <NavLink
                to="/app/notifications"
                className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-sky-300/15 bg-white/[0.04] text-slate-300 transition-colors hover:border-green-300/35 hover:text-green-300"
                aria-label="Notifications"
              >
                <Bell size={23} />
                {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-[#040914] bg-emerald-400 px-1 text-[10px] font-black text-slate-950" aria-label={unreadCount+" unread"}>{unreadCount>99?"99+":unreadCount}</span>}
              </NavLink>

              <NavLink
                to="/app/profile"
                className="spl-avatar flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full text-base font-bold text-green-200"
                aria-label="Profile"
              >
                {profilePhoto?<img src={profilePhoto} alt="" className="h-full w-full rounded-[inherit] object-cover"/>:avatarLetter}
              </NavLink>
            </div>
          </header>

          <PushPermissionPrompt />

          {/* MOBILE DRAWER */}

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="fixed inset-0 z-50 bg-black/75 lg:hidden"
                onClick={closeMenu}
              >
                <motion.aside
                  initial={{ x: -260 }}
                  animate={{ x: 0 }}
                  exit={{ x: -260 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="spl-sidebar spl-safe-drawer flex h-full w-[min(300px,85vw)] flex-col overflow-y-auto p-5"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="mb-8 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <BrandMark size="small" />

                      <div>
                        <p className="font-black text-white">
                          SPL <span className="text-green-400">LEADX</span>
                        </p>

                        <p className="text-[9px] tracking-widest text-slate-400">
                          PARTNER PLATFORM
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={closeMenu}
                      className="rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/5"
                      aria-label="Close menu"
                    >
                      <X size={19} />
                    </button>
                  </div>

                  <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                    Navigation
                  </p>

                  <NavItems mobile onNavigate={closeMenu} showStaff={showStaff} />

                  <div className="mt-auto border-t border-white/10 pt-5">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="spl-avatar flex h-9 w-9 items-center justify-center rounded-xl font-bold text-green-200">
                        {profilePhoto?<img src={profilePhoto} alt="" className="h-full w-full rounded-[inherit] object-cover"/>:avatarLetter}
                      </div>

                      <p className="truncate text-xs text-slate-300">
                        {user?.email || "User Account"}
                      </p>
                    </div>

                    <button
                      onClick={logout}
                      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-400 transition-colors hover:bg-red-500/10"
                    >
                      <LogOut size={18} />
                      Logout
                    </button>
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>

          {/* PAGE CONTENT */}

          <main className="mx-auto min-h-[calc(100vh-80px)] max-w-[1440px] px-4 py-6 pb-28 sm:px-6 sm:py-7 lg:px-8 lg:pb-10">
            <motion.div
              key={location.pathname}
              initial={false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.12 }}
            >
              <Routes>
                {/* DASHBOARD */}

                <Route index element={<HomePage />} />
                <Route path="insights" element={<PartnerIntelligencePage />} />
                <Route path="levels" element={<PartnerLevelsPage />} />

                {/* CAMPAIGN ROUTES */}

                <Route path="tasks" element={<TasksPage />} />
                <Route path="campaigns" element={<Navigate to="/app/tasks" replace />} />

                <Route
                  path="tasks/:campaignId"
                  element={<CampaignDetailsPage />}
                />

                <Route
                  path="tasks/:campaignId/submit/:leadType"
                  element={<LeadSubmissionPage />}
                />

                {/* LEAD ROUTES */}

                <Route path="leads" element={<MyLeadsPage />} />

                <Route
                  path="leads/:leadId"
                  element={<LeadDetailsPage />}
                />

                {/* WALLET */}

                <Route path="wallet" element={<WalletPage />} />
                <Route path="withdrawal" element={<WithdrawalPage />} />

                {/* OTHER PAGES */}

                <Route path="referrals" element={<ReferralPage />} />

                <Route
                  path="notifications"
                  element={<NotificationsPage />}
                />

                <Route path="support" element={<SupportPage />} />
                <Route path="security" element={<SecurityPage />} />
                <Route path="legal" element={<LegalPage />} />

                {/* PROFILE */}

                <Route path="profile" element={<ProfilePage />} />
                <Route path="profile/partner-card" element={<PartnerCardPage />} />

                <Route
                  path="profile/personal"
                  element={<PersonalInformationPage />}
                />

                <Route path="profile/bank" element={<BankDetailsPage />} />

                <Route path="profile/kyc" element={<KYCPage />} />

                <Route
                  path="profile/security"
                  element={<SecurityPage />}
                />

                <Route
                  path="profile/legal"
                  element={<LegalPage />}
                />

                {/* FALLBACK */}

                <Route
                  path="*"
                  element={<Navigate to="/app" replace />}
                />
              </Routes>
            </motion.div>
          </main>

          {/* MOBILE BOTTOM NAVIGATION */}

          <BottomNavigation />
        </div>
      </div>
    </div>
  );
}

export default UserLayout;

