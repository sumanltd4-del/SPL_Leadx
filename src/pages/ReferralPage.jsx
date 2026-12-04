
import React, { useState } from "react";
import {
  Users,
  Gift,
  Copy,
  Share2,
  IndianRupee,
  CheckCircle2,
  Clock,
  UserPlus,
  Trophy,
  Info,
  ArrowUpRight,
  Link2,
  Sparkles,
  ShieldCheck,
  Gem,
  Crown,
  Droplets,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const referralSteps = [
  {
    icon: Share2,
    title: "Share your referral code",
    description: "Invite friends using your personal referral link.",
  },
  {
    icon: UserPlus,
    title: "Your friend registers",
    description: "Your friend creates an account using your referral code.",
  },
  {
    icon: CheckCircle2,
    title: "Friend completes an eligible task",
    description: "Your invited friend must complete at least one qualifying task.",
  },
  {
    icon: IndianRupee,
    title: "Admin approves your reward",
    description: "After successful review, ₹50 can be credited to your wallet.",
  },
];

function GlassCard({ children, className = "" }) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-amber-300/15 bg-gradient-to-br from-[#201b12]/95 via-[#111111]/95 to-[#15120d]/95 shadow-[0_12px_45px_rgba(0,0,0,0.35)] backdrop-blur-xl ${className}`}
    >
      {children}
    </div>
  );
}

function StatCard({ title, value, icon: Icon, subtitle }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-amber-300/10 bg-gradient-to-br from-[#211b11] to-[#101010] p-4 transition duration-300 hover:-translate-y-1 hover:border-amber-300/30">
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-amber-400/10 blur-2xl transition group-hover:bg-amber-300/20" />

      <div className="relative flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-gray-400">{title}</p>
        <div className="rounded-xl border border-amber-300/15 bg-amber-400/10 p-2">
          <Icon size={18} className="text-amber-300" />
        </div>
      </div>

      <p className="relative mt-4 text-2xl font-black tracking-tight text-white">
        {value}
      </p>

      <p className="relative mt-1 text-[10px] text-gray-500">
        {subtitle}
      </p>
    </div>
  );
}

export default function ReferralPage() {
  const { user } = useAuth();
  const [copied, setCopied] = useState("");

  const referralCode =
    user?.user_metadata?.referral_code || "SPLXXXXXX";

  const referralLink =
    `${window.location.origin}/register?ref=${encodeURIComponent(referralCode)}`;

  const isCodeConfigured = referralCode !== "SPLXXXXXX";

  const copyText = async (value, type) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);

      window.setTimeout(() => {
        setCopied((current) => current === type ? "" : current);
      }, 2200);
    } catch {
      alert("Copy was not available. Please copy the text manually.");
    }
  };

  const shareReferral = async () => {
    const shareData = {
      title: "Join SPL LEADX",
      text: `Join SPL LEADX using my referral code ${referralCode}. Register and complete an eligible task to qualify for the referral reward.`,
      url: referralLink,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Share failed:", error);
        }
      }
    } else {
      await copyText(`${shareData.text}\n${referralLink}`, "share");
    }
  };

  return (
    <div className="relative mx-auto min-h-screen w-full max-w-6xl space-y-6 overflow-hidden pb-10 text-white">

      <style>{`
        @keyframes referralFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }

        @keyframes referralShimmer {
          0% { transform: translateX(-130%) rotate(18deg); }
          100% { transform: translateX(230%) rotate(18deg); }
        }

        @keyframes referralWater {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(12px, -12px) scale(1.08); }
        }

        @keyframes referralGlow {
          0%, 100% { opacity: .35; }
          50% { opacity: .8; }
        }

        .referral-float {
          animation: referralFloat 5s ease-in-out infinite;
        }

        .referral-water {
          animation: referralWater 7s ease-in-out infinite;
        }

        .referral-shimmer {
          animation: referralShimmer 6s ease-in-out infinite;
        }

        .referral-glow {
          animation: referralGlow 4s ease-in-out infinite;
        }

        .referral-glass {
          background: linear-gradient(
            135deg,
            rgba(255,255,255,.10),
            rgba(255,255,255,.015) 45%,
            rgba(245,190,75,.06)
          );
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
        }

        @media (prefers-reduced-motion: reduce) {
          .referral-float,
          .referral-water,
          .referral-shimmer,
          .referral-glow {
            animation: none !important;
          }
        }
      `}</style>

      {/* HEADER */}
      <div className="relative flex items-center justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Gem size={17} className="text-amber-300" />
            <span className="text-[10px] font-black uppercase tracking-[0.28em] text-amber-300">
              SPL LEADX Rewards
            </span>
          </div>

          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            Refer & <span className="text-amber-300">Earn</span>
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Share opportunities. Grow together.
          </p>
        </div>

        <div className="referral-float flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-300/20 bg-gradient-to-br from-amber-300/20 to-amber-700/10 shadow-[0_0_30px_rgba(245,190,75,0.12)]">
          <Crown size={27} className="text-amber-300" />
        </div>
      </div>

      {/* GOLDEN HERO */}
      <GlassCard className="min-h-[390px]">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-400/15 blur-[75px] referral-water" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-yellow-600/10 blur-[80px] referral-water" />

        <div className="pointer-events-none absolute right-8 top-8 opacity-20">
          <Sparkles size={100} className="text-amber-200" />
        </div>

        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="referral-shimmer absolute -left-1/2 top-0 h-full w-1/3 bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" />
        </div>

        <div className="relative z-10 p-5 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-2">
            <Gift size={15} className="text-amber-300" />
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-200">
              Exclusive Referral Program
            </span>
          </div>

          <h2 className="mt-6 text-3xl font-black leading-tight sm:text-4xl">
            Invite Friends.
            <br />
            <span className="bg-gradient-to-r from-yellow-200 via-amber-300 to-yellow-600 bg-clip-text text-transparent">
              Earn ₹50 Rewards.
            </span>
          </h2>

          <p className="mt-4 max-w-lg text-sm leading-6 text-gray-300">
            Invite your friends to SPL LEADX. When they register and
            complete at least one eligible task, your referral can
            qualify for a ₹50 reward after admin approval.
          </p>

          {/* REFERRAL CODE GLASS */}
          <div className="referral-glass relative mt-7 overflow-hidden rounded-2xl border border-amber-300/25 p-4 shadow-[0_8px_35px_rgba(0,0,0,0.25)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200/70">
                  Your Personal Referral Code
                </p>

                <p className="mt-3 break-all text-2xl font-black tracking-[0.13em] text-amber-300 sm:text-3xl">
                  {referralCode}
                </p>
              </div>

              <button
                type="button"
                onClick={() => copyText(referralCode, "code")}
                className="flex shrink-0 items-center gap-2 rounded-xl border border-amber-200/30 bg-gradient-to-br from-yellow-300 to-amber-500 px-4 py-3 text-xs font-black text-black shadow-[0_5px_20px_rgba(245,190,75,0.18)] transition hover:scale-105 active:scale-95"
              >
                {copied === "code" ? (
                  <CheckCircle2 size={16} />
                ) : (
                  <Copy size={16} />
                )}
                {copied === "code" ? "Copied" : "Copy"}
              </button>
            </div>

            {!isCodeConfigured && (
              <p className="mt-3 text-[11px] leading-5 text-amber-200/70">
                Your personal referral code has not been configured yet.
                This placeholder is not a valid referral code.
              </p>
            )}

            <div className="absolute -bottom-12 -right-8 h-24 w-24 rounded-full bg-amber-300/10 blur-2xl" />
          </div>

          {/* ACTION BUTTONS */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={shareReferral}
              disabled={!isCodeConfigured}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 px-5 py-4 text-sm font-black text-black shadow-[0_8px_25px_rgba(245,190,75,0.15)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Share2 size={18} />
              Invite Friends
              <ArrowUpRight size={16} />
            </button>

            <button
              type="button"
              onClick={() => copyText(referralLink, "link")}
              disabled={!isCodeConfigured}
              className="referral-glass flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-4 text-sm font-bold text-white transition hover:border-amber-300/40 hover:bg-white/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {copied === "link" ? (
                <CheckCircle2 size={17} className="text-emerald-300" />
              ) : (
                <Link2 size={17} className="text-amber-300" />
              )}
              {copied === "link" ? "Link Copied" : "Copy Referral Link"}
            </button>
          </div>

          {copied === "share" && (
            <p className="mt-3 text-center text-xs text-emerald-300">
              <CheckCircle2 size={14} className="mr-1 inline" />
              Invitation message copied!
            </p>
          )}
        </div>
      </GlassCard>

      {/* STATS */}
      <div>
        <div className="mb-4 flex items-center gap-2">
          <Sparkles size={16} className="text-amber-300" />
          <h2 className="text-sm font-bold text-white">
            Your Referral Overview
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard
            title="Total Invited"
            value="0"
            subtitle="Friends registered"
            icon={Users}
          />

          <StatCard
            title="Completed"
            value="0"
            subtitle="Eligible referrals"
            icon={CheckCircle2}
          />

          <div className="col-span-2 sm:col-span-1">
            <StatCard
              title="Referral Rewards"
              value="₹0"
              subtitle="Approved rewards"
              icon={IndianRupee}
            />
          </div>
        </div>
      </div>

      {/* REWARD ROADMAP */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-300/20 bg-amber-300/10">
            <Trophy size={22} className="text-amber-300" />
          </div>

          <div>
            <h2 className="font-black text-white">
              Your ₹50 Reward Journey
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Four simple steps to qualify
            </p>
          </div>
        </div>

        <div className="relative mt-7 space-y-6">
          <div className="absolute bottom-8 left-[21px] top-8 w-px bg-gradient-to-b from-amber-300/60 via-amber-300/25 to-transparent" />

          {referralSteps.map((step, index) => {
            const Icon = step.icon;

            return (
              <div key={step.title} className="relative flex gap-4">
                <div className="relative z-10 flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-gradient-to-br from-[#3a2c16] to-[#17130d] shadow-[0_0_18px_rgba(245,190,75,0.08)]">
                  <Icon size={19} className="text-amber-300" />
                </div>

                <div className="min-w-0 flex-1 pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-white">
                      {step.title}
                    </p>
                    <span className="rounded-full border border-amber-300/15 bg-amber-300/5 px-2 py-0.5 text-[9px] font-bold text-amber-300">
                      STEP {index + 1}
                    </span>
                  </div>

                  <p className="mt-1 text-xs leading-5 text-gray-400">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      {/* REFERRAL HISTORY */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-white">
              Referral History
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Track your invited friends and rewards
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/15 bg-amber-300/10">
            <Users size={19} className="text-amber-300" />
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-10 text-center">
          <div className="referral-float mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/15 bg-amber-300/10">
            <UserPlus size={25} className="text-amber-300" />
          </div>

          <h3 className="mt-4 font-bold text-white">
            No referral records yet
          </h3>

          <p className="mx-auto mt-2 max-w-xs text-xs leading-5 text-gray-500">
            Your actual invited friends and reward history will appear
            here when referral tracking is connected to the database.
          </p>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-300/10 bg-amber-300/[0.04] p-3">
          <Info size={15} className="mt-0.5 shrink-0 text-amber-300" />
          <p className="text-[11px] leading-5 text-gray-400">
            Only genuine referrals are eligible. Rewards are credited
            after the required task completion and admin approval.
          </p>
        </div>
      </GlassCard>

      {/* POLICY */}
      <div className="rounded-2xl border border-amber-300/15 bg-gradient-to-br from-[#211b11] to-[#101010] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/15 bg-amber-300/10">
            <ShieldCheck size={20} className="text-amber-300" />
          </div>

          <div>
            <h3 className="font-bold text-white">
              Referral Reward Policy
            </h3>
            <p className="mt-1 text-[10px] text-amber-200/60">
              Fair rewards. Genuine connections.
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs leading-6 text-gray-400">
          Referral rewards are subject to eligibility checks, genuine
          account activity and administrator approval. Duplicate,
          fraudulent or self-referrals may be rejected. Reward credit
          is not automatic until the referral has been approved.
        </p>
      </div>

      <div className="flex items-center justify-center gap-2 pb-2 text-[10px] font-bold tracking-[0.2em] text-gray-600">
        <Droplets size={13} className="text-amber-500/50" />
        SPL LEADX · EARN. CONNECT. GROW.
      </div>
    </div>
  );
}
