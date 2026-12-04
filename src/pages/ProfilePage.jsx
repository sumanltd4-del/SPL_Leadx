
import React from "react";
import { useNavigate } from "react-router-dom";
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

function GlassButton({ item, onClick }) {
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className="profile-glass-button group flex w-full items-center gap-4 rounded-2xl p-4 text-left transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98]"
    >
      <span className="profile-glass-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-xl">
        <Icon size={22} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-white">
          {item.title}
        </span>
        <span className="mt-1 block text-xs text-slate-400">
          {item.description}
        </span>
      </span>

      <ChevronRight
        size={20}
        className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-1"
      />
    </button>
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
    <main className="min-h-screen bg-[#080E19] px-4 pb-28 pt-6 text-white sm:px-6">
      <div className="mx-auto w-full max-w-2xl">

        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm text-amber-400">
              SPL LEADX ACCOUNT
            </p>
            <h1 className="mt-1 text-2xl font-bold">
              My Profile
            </h1>
          </div>

          <button
            type="button"
            onClick={() => navigate("/app/security")}
            className="profile-glass-icon flex h-11 w-11 items-center justify-center rounded-xl"
            aria-label="Settings"
          >
            <Settings size={21} />
          </button>
        </div>

        {/* User Card */}
        <section className="profile-user-card mb-6 overflow-hidden rounded-3xl p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-600 text-2xl font-bold text-slate-950 shadow-lg">
              {displayName.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-bold">
                {displayName}
              </h2>
              <p className="mt-1 truncate text-sm text-slate-300">
                {email}
              </p>
              <span className="mt-2 inline-flex items-center gap-1 text-xs text-emerald-400">
                <ShieldCheck size={14} />
                SPL LEADX Member
              </span>
            </div>
          </div>
        </section>

        {/* Profile Options */}
        <div className="mb-4">
          <h2 className="text-base font-bold">
            Account Settings
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Manage your account and preferences
          </p>
        </div>

        <div className="space-y-3">
          {profileOptions.map((item) => (
            <GlassButton
              key={item.title}
              item={item}
              onClick={() => navigate(item.path)}
            />
          ))}
        </div>

        {/* Partner Login */}
        <section className="partner-glass-card mt-8 rounded-3xl p-5">
          <div className="flex items-center gap-3">
            <div className="profile-glass-icon flex h-12 w-12 items-center justify-center rounded-xl">
              <Shield size={23} />
            </div>

            <div className="flex-1">
              <h2 className="font-bold">
                Are you a partner?
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Access the SPL LEADX Partner Portal.
              </p>
            </div>

            <Sparkles size={20} className="text-amber-400" />
          </div>

          <button
            type="button"
            onClick={() => navigate("/partner-login")}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-500 px-4 py-3.5 font-bold text-slate-950 shadow-lg transition-all duration-300 hover:brightness-110 active:scale-[0.98]"
          >
            <ShieldCheck size={19} />
            Partner Login
            <ChevronRight size={19} />
          </button>
        </section>

        {/* Logout */}
        <button
          type="button"
          disabled={loading}
          onClick={handleLogout}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 font-semibold text-red-400 transition-all hover:bg-red-500/10 disabled:opacity-50"
        >
          <LogOut size={19} />
          Logout
        </button>

        <p className="mt-6 text-center text-xs text-slate-500">
          SPL LEADX · Your trusted partner platform
        </p>
      </div>

      <style>{`
        .profile-glass-button,
        .profile-user-card,
        .partner-glass-card {
          position: relative;
          overflow: hidden;
          border: 1px solid rgba(148, 190, 220, 0.17);
          background: linear-gradient(
            135deg,
            rgba(37, 66, 91, 0.48),
            rgba(16, 29, 47, 0.72)
          );
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          box-shadow:
            inset 0 1px 0 rgba(255,255,255,0.09),
            0 8px 25px rgba(0,0,0,0.16);
        }

        .profile-glass-button::before,
        .partner-glass-card::before {
          content: "";
          position: absolute;
          top: -100%;
          left: -70%;
          width: 45%;
          height: 300%;
          transform: rotate(25deg);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255,255,255,0.10),
            transparent
          );
          transition: left 0.8s ease;
          pointer-events: none;
        }

        .profile-glass-button:hover::before,
        .partner-glass-card:hover::before {
          left: 130%;
        }

        .profile-glass-icon {
          border: 1px solid rgba(238, 195, 99, 0.24);
          background: linear-gradient(
            145deg,
            rgba(238,195,99,0.16),
            rgba(56,91,122,0.22)
          );
          color: #F3C969;
          box-shadow: inset 0 1px 5px rgba(255,255,255,0.10);
        }

        .profile-glass-button:focus-visible,
        button:focus-visible {
          outline: 2px solid #F3C969;
          outline-offset: 3px;
        }
      `}</style>
    </main>
  );
}
