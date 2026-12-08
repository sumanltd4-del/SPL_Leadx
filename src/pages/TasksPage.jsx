
import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  BriefcaseBusiness,
  Landmark,
  Gift,
  Star,
  Clock,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  User,
  Phone,
  Mail,
  Share2,
  Copy,
  MessageCircle,
} from "lucide-react";

import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

const DEFAULT_STEPS = [
  "Read the campaign terms and eligibility requirements.",
  "Open the official partner link.",
  "Complete the required activity using accurate details.",
  "Wait for partner verification and approval.",
];

const listContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const cardItem = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
};

function mapCampaign(row) {
  const rawSteps = Array.isArray(row.steps) ? row.steps : [];

  const steps = rawSteps
    .map((step) => {
      if (typeof step === "string") return step;
      if (step && typeof step === "object") {
        return step.title || step.label || step.description || "";
      }
      return "";
    })
    .filter(Boolean);

  return {
    databaseId: row.id,
    id: row.campaign_code || row.id,
    title: row.title || "Untitled Campaign",
    provider: row.provider || "SPL LEADX Partner",
    category: row.category || "Other",
    reward: Number(row.reward_amount) || 0,
    description:
      row.full_description ||
      row.short_description ||
      "Complete this campaign through the official partner process.",
    eligibility:
      row.eligibility ||
      "Please check the partner eligibility requirements before applying.",
    steps: steps.length ? steps : DEFAULT_STEPS,
    terms:
      row.terms_conditions ||
      "Reward is subject to successful partner verification and approval.",
    rejection:
      row.rejection_rules ||
      "Duplicate, incorrect or incomplete applications may be rejected.",
    isLive: row.status === "live",
    isFeatured: Boolean(row.featured),
    isTopOffer: Boolean(row.top_offer),
    isNew: Boolean(row.is_new),
    bannerUrl: row.banner_url || "",
    logoUrl: row.logo_url || "",
    applyUrl: row.external_link || "",
    duration: row.duration || "Varies",
  };
}

/* PREMIUM RED LIVE BADGE */
function LiveBadge({ isLive }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10px] font-black tracking-[0.16em] backdrop-blur-md transition-all duration-300 ${
        isLive
          ? "border border-red-400/50 bg-red-950/85 text-red-300 shadow-[0_0_15px_rgba(239,68,68,0.25)]"
          : "border border-white/15 bg-black/60 text-slate-300"
      }`}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {isLive ? (
          <>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-50" />
            <span className="relative inline-flex h-2 w-2 animate-pulse rounded-full bg-red-500 shadow-[0_0_9px_#ef4444]" />
          </>
        ) : (
          <span className="h-2 w-2 rounded-full bg-slate-400" />
        )}
      </span>
      {isLive ? "LIVE" : "PREVIEW"}
    </span>
  );
}

function CampaignCard({ campaign, onSelect }) {
  return (
    <motion.article
      variants={cardItem}
      whileTap={{ scale: 0.99 }}
      className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-sky-300/20 bg-gradient-to-b from-[#0b1c31] via-[#071324] to-[#050c18] shadow-[0_14px_36px_rgba(0,0,0,0.42)] transition duration-300 hover:-translate-y-0.5 hover:border-emerald-300/40"
    >
      <div>
        <div className="relative h-28 overflow-hidden bg-gradient-to-br from-[#0e2e3d] via-[#091a2e] to-[#050c17] sm:h-32">
          {campaign.bannerUrl ? (
            <img
              src={campaign.bannerUrl}
              alt={campaign.title}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,197,94,0.16),transparent_65%)]">
              <Sparkles className="h-10 w-10 text-emerald-300/35" />
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071324] via-transparent to-black/25" />

          <div className="absolute left-2.5 top-2.5">
            <LiveBadge isLive={campaign.isLive} />
          </div>

          {campaign.isTopOffer && (
            <span className="absolute right-2.5 top-2.5 rounded-full border border-amber-200/70 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.25)]">
              ★ TOP OFFER
            </span>
          )}

          {campaign.isFeatured && (
            <span className="absolute bottom-2 left-2.5 rounded-full border border-sky-300/40 bg-gradient-to-r from-sky-500/25 to-blue-500/20 px-2.5 py-0.5 text-[9px] font-extrabold tracking-wider text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.12)] backdrop-blur-sm">
              ★ FEATURED
            </span>
          )}

          {campaign.isNew && (
            <span className="absolute bottom-2 right-2.5 rounded-full border border-emerald-300/40 bg-[#03251c]/90 px-2.5 py-0.5 text-[9px] font-extrabold tracking-wider text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.15)] backdrop-blur-sm">
              ✦ NEW
            </span>
          )}
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="mb-2.5 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-emerald-300/25 bg-emerald-400/10">
              {campaign.logoUrl ? (
                <img
                  src={campaign.logoUrl}
                  alt={campaign.provider}
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
              ) : (
                <Landmark className="h-5 w-5 text-emerald-300" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-extrabold text-white sm:text-base">
                {campaign.title}
              </h3>
              <p className="truncate text-[11px] text-slate-400">
                {campaign.provider}
              </p>
            </div>
          </div>

          {/* CATEGORY: FIXED ORIGINAL POSITION */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex max-w-[70%] shrink-0 items-center gap-1.5 truncate rounded-full border border-cyan-300/30 bg-gradient-to-r from-cyan-500/20 via-blue-500/15 to-indigo-500/20 px-3 py-1.5 text-[11px] font-extrabold tracking-wide text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.10)] backdrop-blur-md">
              <BriefcaseBusiness className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
              <span className="truncate">{campaign.category}</span>
            </span>

            <span className="shrink-0 text-[11px] text-slate-400">
              <Clock className="mr-1 inline h-3 w-3 text-emerald-300/80" />
              {campaign.duration}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-sky-300/15 bg-black/20 px-3.5 py-3 sm:px-4">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Your reward
          </p>
          <p className="truncate text-xl font-black tracking-tight text-emerald-300 sm:text-2xl">
            ₹{campaign.reward}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelect(campaign)}
          className="spl-cta-emerald inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs sm:px-4 sm:text-sm"
        >
          View Details
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </motion.article>
  );
}

function CampaignDetails({ campaign, onClose, onApply }) {
  if (!campaign) return null;

  const canApply =
    campaign.isLive &&
    campaign.databaseId &&
    typeof campaign.applyUrl === "string" &&
    campaign.applyUrl.trim() !== "";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%", opacity: 0.9 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0.9 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-sky-300/20 bg-gradient-to-b from-[#0b1b30] to-[#050c17] p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-white shadow-2xl sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15 sm:hidden" />

        <div className="mb-4 flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-300">
            Campaign Details
          </span>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 bg-white/10 p-2 text-slate-200 transition hover:bg-white/15"
            aria-label="Close details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-[#0b2e2a] via-[#081d33] to-[#050d1a] p-4 sm:p-5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <LiveBadge isLive={campaign.isLive} />
            <span className="truncate text-[11px] text-slate-400">
              {campaign.id}
            </span>
          </div>

          <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl">
            {campaign.title}
          </h2>

          <p className="mt-0.5 text-xs text-slate-300/80 sm:text-sm">
            {campaign.provider}
          </p>

          <p className="mt-3.5 text-3xl font-black text-emerald-300">
            ₹{campaign.reward}
          </p>

          <p className="text-[11px] text-slate-400">Potential reward</p>
        </div>

        <section className="mb-4 rounded-2xl border border-sky-300/15 bg-white/[0.025] p-3.5">
          <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-200">
            About this offer
          </h3>
          <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
            {campaign.description}
          </p>
        </section>

        <section className="mb-4 rounded-2xl border border-sky-300/15 bg-white/[0.025] p-3.5">
          <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            Eligibility
          </h3>
          <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
            {campaign.eligibility}
          </p>
        </section>

        <section className="mb-4 rounded-2xl border border-sky-300/15 bg-white/[0.025] p-3.5">
          <h3 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
            How to complete
          </h3>

          <div className="space-y-2.5">
            {campaign.steps.map((step, index) => (
              <div key={index} className="flex items-start gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-emerald-300/30 bg-emerald-400/15 text-xs font-black text-emerald-300">
                  {index + 1}
                </span>
                <p className="pt-0.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                  {step}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-5 rounded-2xl border border-sky-300/15 bg-black/25 p-3.5">
          <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-white">
            Terms & Conditions
          </h3>
          <p className="text-xs leading-relaxed text-slate-400">
            {campaign.terms}
          </p>

          <h4 className="mb-1 mt-3 text-xs font-bold text-red-400">
            Rejection rules
          </h4>
          <p className="text-xs leading-relaxed text-slate-400">
            {campaign.rejection}
          </p>
        </section>

        {canApply ? (
          <button
            type="button"
            onClick={() => onApply(campaign)}
            className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black"
          >
            <Zap className="h-4 w-4" />
            Apply Now
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="w-full cursor-not-allowed rounded-2xl border border-white/10 bg-white/5 py-3.5 text-sm font-bold text-slate-500"
          >
            Campaign Not Available
          </button>
        )}

        <p className="mt-2.5 text-center text-[11px] text-slate-400">
          Reward is subject to successful partner verification.
        </p>
      </motion.div>
    </motion.div>
  );
}

function LeadFormModal({ campaign, onClose, onSubmit, saving, error }) {
  const [form, setForm] = useState({
    name: "",
    mobile: "",
    email: "",
  });

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!form.name.trim()) return;

    const digits = form.mobile.replace(/\D/g, "");

    if (digits.length < 10 || digits.length > 15) return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return;
    }

    onSubmit({
      name: form.name.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim().toLowerCase(),
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: "100%", opacity: 0.9 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0.9 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-sky-300/20 bg-gradient-to-b from-[#0b1b30] to-[#050c17] p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-white shadow-2xl sm:rounded-3xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-300">
              Apply for campaign
            </p>
            <h2 className="mt-0.5 text-lg font-black text-white sm:text-xl">
              Customer Details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-full border border-white/10 bg-white/10 p-2 text-slate-200"
            aria-label="Close form"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 rounded-2xl border border-emerald-400/25 bg-emerald-400/10 p-3.5">
          <p className="text-[11px] text-slate-300">Selected campaign</p>
          <p className="mt-0.5 text-sm font-extrabold text-white">
            {campaign.title}
          </p>
          <p className="mt-1 text-xs font-extrabold text-emerald-300">
            Potential reward: ₹{campaign.reward}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-200">
              Customer Full Name
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-sky-300/15 bg-black/35 px-3.5 focus-within:border-emerald-300/45">
              <User className="h-4 w-4 shrink-0 text-emerald-300" />
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="Enter customer name"
                className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-200">
              Customer Mobile Number
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-sky-300/15 bg-black/35 px-3.5 focus-within:border-emerald-300/45">
              <Phone className="h-4 w-4 shrink-0 text-emerald-300" />
              <input
                required
                type="tel"
                value={form.mobile}
                onChange={(e) => updateField("mobile", e.target.value)}
                placeholder="Enter mobile number"
                className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-200">
              Customer Email Address
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-sky-300/15 bg-black/35 px-3.5 focus-within:border-emerald-300/45">
              <Mail className="h-4 w-4 shrink-0 text-emerald-300" />
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="Enter email address"
                className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/15 p-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-slate-400">
            Please enter the customer's correct details with their
            permission. The lead will be submitted for admin review.
          </p>

          <button
            type="submit"
            disabled={saving}
            className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black"
          >
            {saving ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Submitting Lead...
              </>
            ) : (
              <>
                Submit Lead
                <ChevronRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}

function ShareSuccessModal({ campaign, onClose }) {
  const [copyMessage, setCopyMessage] = useState("");

  const shareMessage = `Hello! You can continue your ${campaign.title} application using this official partner link:\n${campaign.applyUrl}\n\nPlease read the eligibility and terms before applying.`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(campaign.applyUrl);
      setCopyMessage("Link copied successfully!");
    } catch {
      setCopyMessage(
        "Unable to copy automatically. Please copy the link manually."
      );
    }
  }

  function shareWhatsApp() {
    const url = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function shareLink() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: campaign.title,
          text: `Continue your ${campaign.title} application:`,
          url: campaign.applyUrl,
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          setCopyMessage(
            "Sharing was not completed. You can copy the link instead."
          );
        }
      }
    } else {
      await copyLink();
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/85 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: "100%", opacity: 0.9 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0.9 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="w-full max-w-lg rounded-t-3xl border border-emerald-400/25 bg-gradient-to-b from-[#0b252a] to-[#050c17] p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-white shadow-2xl sm:rounded-3xl sm:p-6"
      >
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-300/35 bg-emerald-400/15">
          <CheckCircle2 className="h-8 w-8 text-emerald-300" />
        </div>

        <h2 className="text-center text-xl font-black text-white sm:text-2xl">
          Lead Submitted!
        </h2>

        <p className="mt-1.5 text-center text-xs leading-relaxed text-slate-300 sm:text-sm">
          Your lead has been saved. Now share the campaign link with your
          customer. Admin verification is still pending.
        </p>

        <div className="my-4 rounded-2xl border border-sky-300/15 bg-black/35 p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">
            Campaign
          </p>
          <p className="mt-0.5 text-sm font-extrabold text-white">
            {campaign.title}
          </p>
          <p className="mt-2 break-all text-xs font-semibold text-emerald-300">
            {campaign.applyUrl}
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={shareWhatsApp}
            className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-black"
          >
            <MessageCircle className="h-4 w-4" />
            Share on WhatsApp
          </button>

          <button
            type="button"
            onClick={copyLink}
            className="spl-cta-ghost flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold"
          >
            <Copy className="h-4 w-4" />
            Copy Partner Link
          </button>

          <button
            type="button"
            onClick={shareLink}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 py-3 text-sm font-bold text-amber-200 transition hover:bg-amber-400/15"
          >
            <Share2 className="h-4 w-4" />
            More Share Options
          </button>
        </div>

        {copyMessage && (
          <p className="mt-2.5 text-center text-xs font-semibold text-emerald-300">
            {copyMessage}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-xl py-2.5 text-xs font-bold text-slate-400 transition hover:text-white"
        >
          Done
        </button>
      </motion.div>
    </motion.div>
  );
}

export default function TasksPage() {
  const { user, session, loading: authLoading, refreshSession } = useAuth();

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  const [leadCampaign, setLeadCampaign] = useState(null);
  const [leadSaving, setLeadSaving] = useState(false);
  const [leadError, setLeadError] = useState("");
  const [submittedCampaign, setSubmittedCampaign] = useState(null);

  async function fetchCampaigns() {
    if (!isSupabaseConfigured || !supabase) {
      setError(
        "Supabase is not configured. Please check your environment variables."
      );
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    const { data, error: fetchError } = await supabase
      .from("campaigns")
      .select("*")
      .eq("status", "live")
      .order("created_at", { ascending: false });

    if (fetchError) {
      console.error("Tasks campaign fetch error:", fetchError);
      setError(fetchError.message || "Unable to load campaigns.");
      setCampaigns([]);
      setLoading(false);
      return;
    }

    setCampaigns((data || []).map(mapCampaign));
    setLoading(false);
  }

  useEffect(() => {
    let active = true;

    async function loadCampaigns() {
      if (!isSupabaseConfigured || !supabase) {
        if (active) {
          setError(
            "Supabase is not configured. Please check your environment variables."
          );
          setLoading(false);
        }
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("campaigns")
        .select("*")
        .eq("status", "live")
        .order("created_at", { ascending: false });

      if (!active) return;

      if (fetchError) {
        console.error("Tasks campaign fetch error:", fetchError);
        setError(fetchError.message || "Unable to load campaigns.");
        setCampaigns([]);
      } else {
        setCampaigns((data || []).map(mapCampaign));
        setError("");
      }

      setLoading(false);
    }

    loadCampaigns();

    return () => {
      active = false;
    };
  }, []);

  async function submitLead(customer) {
    if (!supabase || !isSupabaseConfigured) {
      setLeadError("Supabase is not configured.");
      return;
    }

    if (!leadCampaign?.databaseId) {
      setLeadError("Campaign information is missing. Please try again.");
      return;
    }

    if (authLoading) {
      setLeadError("Please wait while we verify your login session.");
      return;
    }

    setLeadSaving(true);
    setLeadError("");

    try {
      let currentUser = user || session?.user || null;

      if (!currentUser?.id) {
        const { data, error: refreshError } = await refreshSession();

        if (refreshError) {
          console.error("Session refresh error:", refreshError);
        }

        currentUser = data?.user || data?.session?.user || null;
      }

      if (!currentUser?.id) {
        setLeadError(
          "Your login session is not active. Please log in again and try submitting."
        );
        return;
      }

      const { error: insertError } = await supabase
        .from("lead_submissions")
        .insert({
          campaign_id: leadCampaign.databaseId,
          customer_name: customer.name,
          customer_mobile: customer.mobile,
          customer_email: customer.email,
        });

      if (insertError) {
        console.error("Lead submission error:", insertError);
        setLeadError(insertError.message || "Unable to submit your lead.");
        return;
      }

      setSubmittedCampaign(leadCampaign);
      setLeadCampaign(null);
      setSelectedCampaign(null);
    } catch (err) {
      console.error("Lead submission failed:", err);
      setLeadError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLeadSaving(false);
    }
  }

  const categories = useMemo(() => {
    const available = campaigns
      .map((campaign) => campaign.category)
      .filter(Boolean);

    return ["All", ...new Set(available)];
  }, [campaigns]);

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((campaign) => {
      const matchesCategory =
        activeCategory === "All" || campaign.category === activeCategory;

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        campaign.title.toLowerCase().includes(searchText) ||
        campaign.provider.toLowerCase().includes(searchText) ||
        campaign.category.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [campaigns, search, activeCategory]);

  const featuredCount = campaigns.filter((item) => item.isFeatured).length;
  const liveCount = campaigns.filter((item) => item.isLive).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto w-full max-w-5xl pb-20 text-white"
    >
      {/* Header */}
      <div className="mb-5">
        <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5">
          <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
            SPL LEADX Marketplace
          </span>
        </div>

        <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
          Explore <span className="text-green-400">Tasks</span>
        </h1>

        <p className="mt-1 text-xs text-slate-400 sm:text-sm">
          Discover campaigns and earn rewards by completing eligible tasks.
        </p>
      </div>

      {/* Stats */}
      <div className="mb-5 grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <div className="spl-panel rounded-2xl p-3 sm:p-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-300/25 bg-emerald-400/15 text-emerald-300">
            <BriefcaseBusiness className="h-4 w-4" />
          </div>
          <p className="mt-2.5 text-xl font-black text-white sm:text-2xl">
            {campaigns.length}
          </p>
          <p className="text-[10px] font-semibold text-slate-400">
            Campaigns
          </p>
        </div>

        <div className="spl-panel rounded-2xl p-3 sm:p-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/15 text-amber-300">
            <Star className="h-4 w-4" />
          </div>
          <p className="mt-2.5 text-xl font-black text-white sm:text-2xl">
            {featuredCount}
          </p>
          <p className="text-[10px] font-semibold text-slate-400">
            Featured
          </p>
        </div>

        <div className="spl-panel rounded-2xl p-3 sm:p-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-400/15 text-sky-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          </div>
          <p className="mt-2.5 text-xl font-black text-white sm:text-2xl">
            {liveCount}
          </p>
          <p className="text-[10px] font-semibold text-slate-400">
            Live Now
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="spl-panel mb-4 flex items-center gap-3 rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />

        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search campaigns..."
          className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500 sm:text-sm"
        />

        <Filter className="h-4 w-4 shrink-0 text-emerald-300" />
      </div>

      {/* Category Filters */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {categories.map((category) => (
          <button
            type="button"
            key={category}
            onClick={() => setActiveCategory(category)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              activeCategory === category
                ? "bg-gradient-to-r from-green-400 to-emerald-500 text-slate-950 shadow-[0_0_16px_rgba(34,197,94,0.3)]"
                : "border border-sky-300/15 bg-[#081526] text-slate-300 hover:border-emerald-300/30 hover:text-white"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Campaign Heading */}
      <div className="mb-3.5 flex items-center justify-between">
        <h2 className="text-sm font-extrabold text-white sm:text-base">
          Available Campaigns
        </h2>

        <span className="text-xs font-semibold text-slate-400">
          {filteredCampaigns.length} results
        </span>
      </div>

      {/* Campaign States */}
      {loading ? (
        <div className="spl-panel rounded-3xl px-5 py-12 text-center">
          <RefreshCw className="mx-auto mb-3 h-7 w-7 animate-spin text-emerald-300" />
          <h3 className="text-sm font-bold text-white">
            Loading campaigns...
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Please wait while we fetch live offers.
          </p>
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-red-500/25 bg-[#0a1322] px-5 py-10 text-center">
          <AlertCircle className="mx-auto mb-3 h-8 w-8 text-red-400" />
          <h3 className="text-sm font-bold text-white">
            Unable to load campaigns
          </h3>
          <p className="mt-1.5 break-words text-xs text-slate-400">
            {error}
          </p>
          <button
            type="button"
            onClick={fetchCampaigns}
            className="spl-cta-emerald mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </button>
        </div>
      ) : filteredCampaigns.length > 0 ? (
        <motion.div
          variants={listContainer}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {filteredCampaigns.map((campaign) => (
            <CampaignCard
              key={campaign.databaseId}
              campaign={campaign}
              onSelect={setSelectedCampaign}
            />
          ))}
        </motion.div>
      ) : (
        <div className="spl-panel rounded-3xl px-5 py-11 text-center">
          <Gift className="mx-auto mb-3 h-9 w-9 text-slate-500" />
          <h3 className="text-sm font-bold text-white">
            No campaigns found
          </h3>
          <p className="mt-1.5 text-xs text-slate-400">
            {campaigns.length === 0
              ? "New live campaigns will appear here when available."
              : "Try another search or category."}
          </p>
        </div>
      )}

      <p className="mt-7 text-center text-[11px] text-slate-500">
        SPL LEADX · Earn. Connect. Grow.
      </p>

      {/* Modals */}
      <AnimatePresence>
        {selectedCampaign && (
          <CampaignDetails
            key="campaign-details-modal"
            campaign={selectedCampaign}
            onClose={() => setSelectedCampaign(null)}
            onApply={(campaign) => {
              setLeadError("");
              setSelectedCampaign(null);
              setLeadCampaign(campaign);
            }}
          />
        )}

        {leadCampaign && (
          <LeadFormModal
            key="lead-form-modal"
            campaign={leadCampaign}
            onClose={() => {
              if (!leadSaving) {
                setLeadCampaign(null);
                setLeadError("");
              }
            }}
            onSubmit={submitLead}
            saving={leadSaving}
            error={leadError}
          />
        )}

        {submittedCampaign && (
          <ShareSuccessModal
            key="share-success-modal"
            campaign={submittedCampaign}
            onClose={() => setSubmittedCampaign(null)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
