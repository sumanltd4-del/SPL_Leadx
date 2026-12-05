import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  UserRound,
  Landmark,
  ShieldCheck,
  Wallet,
  Users,
  Bell,
  Headset,
  FileText,
  Lock,
  ChevronRight,
  Shield,
  LogOut,
  Settings,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const profileOptions = [
  {
    title: "Personal Information",
    description: "Manage your personal details",
    icon: UserRound,
    path: "/app/profile/personal",
  },
  {
    title: "Add / Manage Bank",
    description: "Manage your bank accounts",
    icon: Landmark,
    path: "/app/profile/bank",
  },
  {
    title: "KYC Verification",
    description: "Verify your identity",
    icon: ShieldCheck,
    path: "/app/profile/kyc",
  },
  {
    title: "Wallet & Payments",
    description: "Manage payment preferences",
    icon: Wallet,
    path: "/app/wallet",
  },
  {
    title: "My Referrals",
    description: "Track your invited friends",
    icon: Users,
    path: "/app/referrals",
  },
  {
    title: "Notifications",
    description: "View your latest updates",
    icon: Bell,
    path: "/app/notifications",
  },
  {
    title: "Help & Support",
    description: "Get help from our support team",
    icon: Headset,
    path: "/app/support",
  },
  {
    title: "Legal & Policies",
    description: "Terms, privacy and policies",
    icon: FileText,
    path: "/app/legal",
  },
  {
    title: "Security & Account",
    description: "Password and account security",
    icon: Lock,
    path: "/app/security",
  },
];

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.045 },
  },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
  },
};

function ProfileOptionButton({ item, onClick }) {
  const Icon = item.icon;

  return (
    <motion.button
      variants={itemFadeUp}
      whileTap={{ scale: 0.985 }}
      type="button"
      onClick={onClick}
      className="spl-panel group flex w-full items-center gap-3.5 rounded-2xl p-3.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300/35 sm:p-4"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-gradient-to-br from-amber-300/15 to-sky-400/15 text-amber-300 shadow-[inset_0_1px_4px_rgba(255,255,255,0.08)]">
        <Icon size={20} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-extrabold text-white">
          {item.title}
        </span>
        <span className="mt-0.5 block truncate text-xs text-slate-400">
          {item.description}
        </span>
      </span>

      <ChevronRight
        size={18}
        className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-emerald-300"
      />
    </motion.button>
  );
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, loading } = useAuth();

  const displayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    "SPL LEADX User";

  const email = user?.email || "Email not available";

  const handleLogout = async () => {
    const result = await logout();

    if (result?.error) {
      alert(result.error.message || "Unable to logout.");
      return;
    }

    navigate("/login", { replace: true });
  };

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-2xl space-y-5 pb-20 text-white"
    >
      {/* Header */}
      <motion.div
        variants={itemFadeUp}
        className="flex items-center justify-between gap-3"
      >
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-0.5">
            <Sparkles size={11} className="text-amber-300" />
            <span className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-amber-200">
              SPL LEADX ACCOUNT
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            My <span className="text-green-400">Profile</span>
          </h1>
        </div>

        <motion.button
          whileTap={{ scale: 0.95 }}
          type="button"
          onClick={() => navigate("/app/security")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-amber-300 transition hover:border-emerald-300/35 hover:bg-emerald-400/10"
          aria-label="Settings"
        >
          <Settings size={20} />
        </motion.button>
      </motion.div>

      {/* User Card */}
      <motion.section
        variants={itemFadeUp}
        className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#092c27] via-[#081933] to-[#040b17] p-4 shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:p-5"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-400/15 blur-2xl" />

        <div className="relative z-10 flex items-center gap-3.5 sm:gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-200/40 bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 text-xl font-black text-slate-950 shadow-lg sm:h-16 sm:w-16 sm:text-2xl">
            {displayName.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-black text-white sm:text-lg">
              {displayName}
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-300/80 sm:text-sm">
              {email}
            </p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              <ShieldCheck size={13} />
              SPL LEADX Member
            </span>
          </div>
        </div>
      </motion.section>

      {/* Account Settings */}
      <motion.div variants={itemFadeUp}>
        <h2 className="text-sm font-extrabold text-white sm:text-base">
          Account Settings
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Manage your account and preferences
        </p>
      </motion.div>

      <motion.div variants={containerStagger} className="space-y-2.5">
        {profileOptions.map((item) => (
          <ProfileOptionButton
            key={item.title}
            item={item}
            onClick={() => navigate(item.path)}
          />
        ))}
      </motion.div>

      {/* Partner Login */}
      <motion.section
        variants={itemFadeUp}
        className="spl-panel relative overflow-hidden rounded-3xl p-4 sm:p-5"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
            <Shield size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-black text-white sm:text-base">
              Are you a partner?
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-400">
              Access the SPL LEADX Partner Portal.
            </p>
          </div>

          <Sparkles size={18} className="shrink-0 text-amber-300" />
        </div>

        <motion.button
          whileTap={{ scale: 0.985 }}
          type="button"
          onClick={() => navigate("/partner-login")}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200/40 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-4 py-3 text-sm font-black text-slate-950 shadow-[0_8px_24px_rgba(245,196,81,0.18)] transition hover:brightness-105"
        >
          <ShieldCheck size={18} />
          Partner Login
          <ChevronRight size={18} />
        </motion.button>
      </motion.section>

      {/* Logout */}
      <motion.div variants={itemFadeUp}>
        <motion.button
          whileTap={{ scale: 0.985 }}
          type="button"
          disabled={loading}
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/25 bg-red-500/10 p-3.5 text-sm font-bold text-red-300 transition hover:bg-red-500/15 disabled:opacity-50"
        >
          <LogOut size={18} />
          Logout
        </motion.button>
      </motion.div>

      <p className="pt-1 text-center text-[11px] text-slate-500">
        SPL LEADX · Your trusted partner platform
      </p>
    </motion.div>
  );
}
