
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
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const referralHistory = [
  {
    name: "Sample Partner 01",
    date: "Preview entry",
    status: "Completed",
    reward: "₹50",
  },
  {
    name: "Sample Partner 02",
    date: "Preview entry",
    status: "Pending",
    reward: "₹50",
  },
];

export default function ReferralPage() {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  const referralCode =
    user?.user_metadata?.referral_code ||
    "SPLXXXXXX";

  const referralLink =
    `${window.location.origin}/register?ref=${encodeURIComponent(referralCode)}`;

  const copyText = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert("Copy was not available. Please copy the text manually.");
    }
  };

  const shareReferral = async () => {
    const shareData = {
      title: "Join SPL LEADX",
      text: `Join SPL LEADX using my referral code ${referralCode}. Complete an eligible task to qualify for the referral reward.`,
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
      copyText(`${shareData.text}\n${referralLink}`);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-10 text-white">
      <div className="relative overflow-hidden rounded-3xl border border-amber-400/20 bg-gradient-to-br from-[#392b18] via-[#20243a] to-[#101323] p-6 sm:p-8">
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl" />

        <div className="relative z-10">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-400/10">
            <Gift size={28} className="text-amber-300" />
          </div>

          <p className="mt-5 text-sm font-medium text-amber-200">
            SPL LEADX Referral Program
          </p>

          <h1 className="mt-2 text-3xl font-black sm:text-4xl">
            Invite Friends.
            <br />
            Earn Rewards.
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
            Share your referral code with friends. When an invited
            friend joins and completes at least one eligible task,
            your referral may qualify for a ₹50 reward after admin review.
          </p>

          <div className="mt-7 max-w-md rounded-2xl border border-amber-300/20 bg-black/20 p-4">
            <p className="text-xs text-slate-400">
              YOUR REFERRAL CODE
            </p>

            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="break-all text-2xl font-black tracking-widest text-amber-300">
                {referralCode}
              </span>

              <button
                type="button"
                onClick={() => copyText(referralCode)}
                className="flex shrink-0 items-center gap-2 rounded-xl bg-amber-400 px-3 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-yellow-300"
              >
                <Copy size={15} />
                Copy
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={shareReferral}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-3 font-bold text-slate-950 transition hover:brightness-110"
            >
              <Share2 size={18} />
              Invite Friends
            </button>

            <button
              type="button"
              onClick={() => copyText(referralLink)}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <Link2 size={17} />
              Copy Referral Link
            </button>
          </div>

          {copied && (
            <p className="mt-3 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="mr-1 inline" size={14} />
              Copied successfully!
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          {
            title: "Total Invited",
            amount: "0",
            icon: Users,
            color: "text-blue-300 bg-blue-400/10",
          },
          {
            title: "Completed Referrals",
            amount: "0",
            icon: CheckCircle2,
            color: "text-emerald-300 bg-emerald-400/10",
          },
          {
            title: "Referral Rewards",
            amount: "₹0",
            icon: IndianRupee,
            color: "text-amber-300 bg-amber-400/10",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  {item.title}
                </p>

                <div className={`rounded-xl p-2 ${item.color}`}>
                  <Icon size={19} />
                </div>
              </div>

              <p className="mt-4 text-2xl font-bold">
                {item.amount}
              </p>
            </div>
          );
        })}
      </div>

      <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <Trophy className="text-amber-300" size={22} />
          <div>
            <h2 className="font-bold">How to Earn ₹50</h2>
            <p className="mt-1 text-xs text-slate-400">
              Complete these referral steps
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-5">
          {[
            {
              icon: Share2,
              title: "Share your referral code",
              description: "Invite a friend using your personal referral link.",
            },
            {
              icon: UserPlus,
              title: "Your friend registers",
              description: "Your friend creates an account using your referral code.",
            },
            {
              icon: CheckCircle2,
              title: "Friend completes one eligible task",
              description: "The referred user must complete at least one qualifying task.",
            },
            {
              icon: IndianRupee,
              title: "Admin reviews the referral",
              description: "After approval, the ₹50 reward can be credited to your wallet.",
            },
          ].map((step, index) => {
            const Icon = step.icon;

            return (
              <div key={step.title} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
                    <Icon size={20} />
                  </div>

                  {index !== 3 && (
                    <div className="mt-2 h-7 w-px bg-white/10" />
                  )}
                </div>

                <div className="pb-2">
                  <p className="font-semibold">{step.title}</p>
                  <p className="mt-1 text-sm leading-5 text-slate-400">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Referral History</h2>
            <p className="mt-1 text-xs text-slate-400">
              Track your invited friends and rewards
            </p>
          </div>

          <Users className="text-slate-400" size={21} />
        </div>

        <div className="mt-5 space-y-3">
          {referralHistory.map((item, index) => (
            <div
              key={index}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b1220] p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-400/10 text-blue-300">
                  <UserPlus size={20} />
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    {item.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {item.date}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-sm font-bold text-amber-300">
                  {item.reward}
                </p>

                <p className={`mt-1 text-xs ${
                  item.status === "Completed"
                    ? "text-emerald-300"
                    : "text-amber-300"
                }`}>
                  {item.status}
                </p>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500">
          <Info size={15} className="mt-0.5 shrink-0" />
          These are preview entries only, not actual referral records.
          Real referral history will be loaded from the database.
        </p>
      </section>

      <div className="rounded-2xl border border-blue-400/15 bg-blue-400/[0.05] p-5">
        <div className="flex items-center gap-2">
          <Clock size={18} className="text-blue-300" />
          <h3 className="font-semibold">Referral Reward Policy</h3>
        </div>

        <p className="mt-3 text-sm leading-6 text-slate-400">
          Referral rewards are subject to eligibility checks, genuine
          account activity and administrator approval. Duplicate,
          fraudulent or self-referrals may be rejected. Reward credit
          is not automatic until the referral has been approved.
        </p>
      </div>
    </div>
  );
}
