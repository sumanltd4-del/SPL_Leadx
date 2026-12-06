
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Gift,
  Copy,
  Share2,
  IndianRupee,
  CheckCircle2,
  UserPlus,
  Trophy,
  Info,
  ArrowUpRight,
  Link2,
  Sparkles,
  ShieldCheck,
  Gem,
  Crown,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { supabase, isSupabaseConfigured } from "../lib/supabase.js";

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

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
};

function StatCard({ title, value, icon: Icon, subtitle, theme = "gold" }) {
  const styles = {
    gold: {
      card: "border-amber-400/25 bg-gradient-to-br from-[#2c1f09] via-[#171309] to-[#080c14]",
      badge: "border-amber-300/25 bg-amber-400/15 text-amber-300",
    },
    emerald: {
      card: "border-emerald-400/25 bg-gradient-to-br from-[#092b27] via-[#071929] to-[#050e1c]",
      badge: "border-emerald-300/25 bg-emerald-400/15 text-emerald-300",
    },
    cyan: {
      card: "border-sky-400/25 bg-gradient-to-br from-[#0c2342] via-[#071529] to-[#050c18]",
      badge: "border-sky-300/25 bg-sky-400/15 text-sky-300",
    },
  }[theme];

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border p-3.5 transition duration-200 hover:-translate-y-0.5 sm:p-4 ${styles.card}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[11px] font-bold text-slate-300 sm:text-xs">
          {title}
        </p>
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${styles.badge}`}
        >
          <Icon size={15} />
        </div>
      </div>

      <p className="mt-3 truncate text-xl font-black tracking-tight text-white sm:text-2xl">
        {value}
      </p>

      <p className="mt-0.5 truncate text-[10px] text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}

export default function ReferralPage() {
  const { user } = useAuth();

  const [copied, setCopied] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [loadingCode, setLoadingCode] = useState(true);
  const [codeError, setCodeError] = useState("");

  // Fetch the user's permanent personal referral code
  // Only profiles.referral_code is authoritative.
  useEffect(() => {
    let active = true;

    const loadReferralCode = async () => {
      setLoadingCode(true);
      setCodeError("");
      setReferralCode("");

      if (!user?.id) {
        if (active) {
          setLoadingCode(false);
          setCodeError("Please log in to view your referral code.");
        }
        return;
      }

      if (!isSupabaseConfigured || !supabase) {
        if (active) {
          setLoadingCode(false);
          setCodeError("Database connection is not configured.");
        }
        return;
      }

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("referral_code")
          .eq("id", user.id)
          .maybeSingle();

        if (error) throw error;

        if (!data?.referral_code) {
          throw new Error("Your personal referral code was not found.");
        }

        if (active) {
          setReferralCode(data.referral_code);
        }
      } catch (error) {
        console.error("Referral code loading failed:", error);

        if (active) {
          setCodeError(
            error.message || "Unable to load your referral code."
          );
        }
      } finally {
        if (active) {
          setLoadingCode(false);
        }
      }
    };

    loadReferralCode();

    return () => {
      active = false;
    };
  }, [user?.id]);

  const referralLink = referralCode
    ? `${window.location.origin}/register?ref=${encodeURIComponent(referralCode)}`
    : "";

  const isCodeConfigured = Boolean(referralCode);

  const copyText = async (value, type) => {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);

      window.setTimeout(() => {
        setCopied((current) => (current === type ? "" : current));
      }, 2200);
    } catch {
      alert("Copy was not available. Please copy the text manually.");
    }
  };

  const shareReferral = async () => {
    if (!isCodeConfigured) return;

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
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-6xl space-y-5 pb-20 text-white"
    >
      {/* HEADER */}
      <motion.div
        variants={itemFadeUp}
        className="flex items-center justify-between gap-3"
      >
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-0.5">
            <Gem size={12} className="text-amber-300" />
            <span className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-amber-200">
              SPL LEADX Rewards
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl">
            Refer & <span className="text-amber-300">Earn</span>
          </h1>

          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Share opportunities. Grow together.
          </p>
        </div>

        <div className="animate-float flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/30 bg-gradient-to-br from-amber-300/20 to-emerald-500/10 shadow-[0_0_24px_rgba(245,196,81,0.14)] sm:h-14 sm:w-14">
          <Crown size={24} className="text-amber-300" />
        </div>
      </motion.div>

      {/* HERO CARD */}
      <motion.div variants={itemFadeUp}>
        <div className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#092c27] via-[#081933] to-[#040b17] p-4 shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:p-7">
          <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-amber-400/15 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-12 h-48 w-48 rounded-full bg-emerald-400/15 blur-2xl" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-3 py-1">
              <Gift size={13} className="text-amber-300" />
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">
                Exclusive Referral Program
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-black leading-tight tracking-tight text-white sm:text-4xl">
              Invite Friends.
              <br />
              <span className="bg-gradient-to-r from-amber-200 via-yellow-300 to-emerald-300 bg-clip-text text-transparent">
                Earn ₹50 Rewards.
              </span>
            </h2>

            <p className="mt-2.5 max-w-lg text-xs leading-relaxed text-slate-300/85 sm:text-sm">
              Invite your friends to SPL LEADX. When they register and
              complete at least one eligible task, your referral can qualify
              for a ₹50 reward after admin approval.
            </p>

            {/* REFERRAL CODE BOX */}
            <div className="relative mt-5 overflow-hidden rounded-2xl border border-amber-300/25 bg-black/35 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-200/75">
                    Your Personal Referral Code
                  </p>

                  <p className="mt-1.5 truncate text-xl font-black tracking-[0.14em] text-amber-300 sm:text-3xl">
                    {loadingCode
                      ? "Loading..."
                      : referralCode || "Unavailable"}
                  </p>
                </div>

                <motion.button
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  disabled={!isCodeConfigured}
                  onClick={() => copyText(referralCode, "code")}
                  className="flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-200/40 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-3.5 py-2.5 text-xs font-black text-slate-950 shadow-[0_6px_20px_rgba(245,196,81,0.2)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {copied === "code" ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <Copy size={15} />
                  )}
                  {copied === "code" ? "Copied" : "Copy"}
                </motion.button>
              </div>

              {codeError && (
                <p className="mt-2.5 text-[11px] leading-relaxed text-amber-200/75">
                  {codeError}
                </p>
              )}
            </div>

            {/* ACTION BUTTONS */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={shareReferral}
                disabled={!isCodeConfigured}
                className="spl-cta-emerald flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs sm:text-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Share2 size={16} />
                Invite Friends
                <ArrowUpRight size={15} />
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => copyText(referralLink, "link")}
                disabled={!isCodeConfigured}
                className="spl-cta-ghost flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs sm:text-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                {copied === "link" ? (
                  <CheckCircle2 size={16} className="text-emerald-300" />
                ) : (
                  <Link2 size={16} className="text-sky-300" />
                )}
                {copied === "link" ? "Link Copied" : "Copy Referral Link"}
              </motion.button>
            </div>

            {copied === "share" && (
              <p className="mt-2.5 text-center text-xs font-semibold text-emerald-300">
                <CheckCircle2 size={14} className="mr-1 inline" />
                Invitation message copied!
              </p>
            )}
          </div>
        </div>
      </motion.div>

      {/* STATS - BACKEND INTEGRATION PENDING */}
      <motion.div variants={itemFadeUp}>
        <div className="mb-3 flex items-center gap-1.5">
          <Sparkles size={14} className="text-amber-300" />
          <h2 className="text-sm font-extrabold text-white sm:text-base">
            Your Referral Overview
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <StatCard
            title="Invited"
            value="0"
            subtitle="Registered"
            icon={Users}
            theme="cyan"
          />

          <StatCard
            title="Completed"
            value="0"
            subtitle="Eligible"
            icon={CheckCircle2}
            theme="emerald"
          />

          <StatCard
            title="Rewards"
            value="₹0"
            subtitle="Approved"
            icon={IndianRupee}
            theme="gold"
          />
        </div>
      </motion.div>

      {/* REWARD ROADMAP */}
      <motion.div
        variants={itemFadeUp}
        className="spl-panel rounded-3xl p-4 sm:p-6"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
            <Trophy size={20} />
          </div>

          <div>
            <h2 className="text-sm font-black text-white sm:text-base">
              Your ₹50 Reward Journey
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Four simple steps to qualify
            </p>
          </div>
        </div>

        <div className="relative mt-6 space-y-5">
          <div className="absolute bottom-7 left-[19px] top-7 w-px bg-gradient-to-b from-amber-300/60 via-emerald-300/30 to-transparent" />

          {referralSteps.map((step, index) => {
            const Icon = step.icon;

            return (
              <div key={step.title} className="relative flex gap-3.5">
                <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-gradient-to-br from-[#2d210b] to-[#081526] text-amber-300">
                  <Icon size={17} />
                </div>

                <div className="min-w-0 flex-1 pb-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-extrabold text-white sm:text-sm">
                      {step.title}
                    </p>
                    <span className="rounded-full border border-emerald-300/25 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-extrabold text-emerald-300">
                      STEP {index + 1}
                    </span>
                  </div>

                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* REFERRAL HISTORY */}
      <motion.div
        variants={itemFadeUp}
        className="spl-panel rounded-3xl p-4 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-white sm:text-lg">
              Referral History
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Track your invited friends and rewards
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-sky-300">
            <Users size={18} />
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-dashed border-sky-300/20 bg-black/25 px-4 py-9 text-center">
          <div className="animate-float mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-400/10 text-amber-300">
            <UserPlus size={22} />
          </div>

          <h3 className="mt-3 text-sm font-bold text-white">
            No referral records yet
          </h3>

          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
            Your actual invited friends and reward history will appear here when
            referral tracking is connected to the database.
          </p>
        </div>

        <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-sky-300/15 bg-sky-400/[0.05] p-3">
          <Info size={14} className="mt-0.5 shrink-0 text-sky-300" />
          <p className="text-[11px] leading-relaxed text-slate-300/80">
            Only genuine referrals are eligible. Rewards are credited after the
            required task completion and admin approval.
          </p>
        </div>
      </motion.div>

      {/* POLICY */}
      <motion.div
        variants={itemFadeUp}
        className="spl-panel rounded-2xl p-4 sm:p-5"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-300/25 bg-emerald-400/10 text-emerald-300">
            <ShieldCheck size={19} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-white sm:text-base">
              Referral Reward Policy
            </h3>
            <p className="text-[10px] font-semibold text-amber-200/75">
              Fair rewards. Genuine connections.
            </p>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          Referral rewards are subject to eligibility checks, genuine account
          activity and administrator approval. Duplicate, fraudulent or
          self-referrals may be rejected. Reward credit is not automatic until
          the referral has been approved.
        </p>
      </motion.div>

      <p className="pt-1 text-center text-[10px] font-bold tracking-[0.22em] text-slate-500">
        SPL LEADX · EARN. CONNECT. GROW.
      </p>
    </motion.div>
  );
}
