
import React, { useEffect, useMemo, useState } from "react";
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

function LiveBadge({ isLive }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black tracking-wider ${
        isLive
          ? "border border-red-500/40 bg-red-500/15 text-red-400"
          : "border border-white/10 bg-white/5 text-gray-400"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          isLive ? "animate-pulse bg-red-500" : "bg-gray-500"
        }`}
      />
      {isLive ? "LIVE" : "PREVIEW"}
    </span>
  );
}

function CampaignCard({ campaign, onSelect }) {
  return (
    <article className="group overflow-hidden rounded-3xl border border-white/10 bg-[#111111] shadow-lg transition duration-300 hover:-translate-y-1 hover:border-yellow-500/40">
      <div className="relative h-32 overflow-hidden bg-gradient-to-br from-[#29200b] via-[#171717] to-black">
        {campaign.bannerUrl ? (
          <img
            src={campaign.bannerUrl}
            alt={campaign.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Sparkles className="h-12 w-12 text-yellow-500/30" />
          </div>
        )}

        <div className="absolute left-3 top-3">
          <LiveBadge isLive={campaign.isLive} />
        </div>

        {campaign.isTopOffer && (
          <span className="absolute right-3 top-3 rounded-full bg-yellow-400 px-3 py-1 text-[10px] font-black text-black">
            TOP OFFER
          </span>
        )}

        {campaign.isFeatured && (
          <span className="absolute bottom-3 left-3 rounded-full border border-yellow-500/30 bg-black/70 px-3 py-1 text-[10px] font-bold text-yellow-400">
            FEATURED
          </span>
        )}

        {campaign.isNew && (
          <span className="absolute bottom-3 right-3 rounded-full border border-green-500/30 bg-black/70 px-3 py-1 text-[10px] font-bold text-green-400">
            NEW
          </span>
        )}
      </div>

      <div className="p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-yellow-500/20 bg-yellow-500/10">
            {campaign.logoUrl ? (
              <img
                src={campaign.logoUrl}
                alt={campaign.provider}
                className="h-full w-full object-contain"
              />
            ) : (
              <Landmark className="h-5 w-5 text-yellow-400" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-white">
              {campaign.title}
            </h3>
            <p className="text-xs text-gray-500">
              {campaign.provider}
            </p>
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between gap-2">
          <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-gray-400">
            {campaign.category}
          </span>

          <span className="text-xs text-gray-500">
            <Clock className="mr-1 inline h-3 w-3" />
            {campaign.duration}
          </span>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-4">
          <div>
            <p className="text-xs text-gray-500">Your reward</p>
            <p className="text-2xl font-black text-yellow-400">
              ₹{campaign.reward}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelect(campaign)}
            className="flex items-center gap-2 rounded-xl bg-yellow-400 px-4 py-3 text-sm font-bold text-black transition hover:bg-yellow-300"
          >
            View Details
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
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
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#101010] p-5 sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-widest text-yellow-400">
            Campaign Details
          </span>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-2 text-white"
            aria-label="Close details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-5 rounded-2xl bg-gradient-to-br from-[#332609] to-[#171717] p-5">
          <div className="mb-3 flex items-center justify-between">
            <LiveBadge isLive={campaign.isLive} />
            <span className="text-xs text-gray-400">
              {campaign.id}
            </span>
          </div>

          <h2 className="text-2xl font-black text-white">
            {campaign.title}
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            {campaign.provider}
          </p>

          <p className="mt-4 text-3xl font-black text-yellow-400">
            ₹{campaign.reward}
          </p>

          <p className="text-xs text-gray-400">Potential reward</p>
        </div>

        <section className="mb-5">
          <h3 className="mb-2 font-bold text-white">
            About this offer
          </h3>
          <p className="text-sm leading-6 text-gray-400">
            {campaign.description}
          </p>
        </section>

        <section className="mb-5">
          <h3 className="mb-2 flex items-center gap-2 font-bold text-white">
            <ShieldCheck className="h-4 w-4 text-yellow-400" />
            Eligibility
          </h3>
          <p className="text-sm leading-6 text-gray-400">
            {campaign.eligibility}
          </p>
        </section>

        <section className="mb-5">
          <h3 className="mb-3 font-bold text-white">
            How to complete
          </h3>

          <div className="space-y-3">
            {campaign.steps.map((step, index) => (
              <div key={index} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-yellow-500/15 text-xs font-bold text-yellow-400">
                  {index + 1}
                </span>
                <p className="pt-1 text-sm text-gray-300">
                  {step}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <h3 className="mb-2 font-bold text-white">
            Terms & Conditions
          </h3>
          <p className="text-sm leading-6 text-gray-400">
            {campaign.terms}
          </p>

          <h4 className="mb-2 mt-4 text-sm font-bold text-red-400">
            Rejection rules
          </h4>
          <p className="text-sm leading-6 text-gray-400">
            {campaign.rejection}
          </p>
        </section>

        {canApply ? (
          <button
            type="button"
            onClick={() => onApply(campaign)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-yellow-400 py-4 font-black text-black"
          >
            <Zap className="h-5 w-5" />
            Apply Now
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="w-full cursor-not-allowed rounded-2xl border border-white/10 bg-white/5 py-4 font-bold text-gray-500"
          >
            Campaign Not Available
          </button>
        )}

        <p className="mt-3 text-center text-[11px] text-gray-500">
          Reward is subject to successful partner verification.
        </p>
      </div>
    </div>
  );
}

function LeadFormModal({
  campaign,
  onClose,
  onSubmit,
  saving,
  error,
}) {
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#101010] p-5 sm:rounded-3xl">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-yellow-400">
              Apply for campaign
            </p>
            <h2 className="mt-1 text-xl font-black text-white">
              Customer Details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-full bg-white/10 p-2 text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-5 rounded-2xl border border-yellow-500/20 bg-yellow-500/5 p-4">
          <p className="text-xs text-gray-400">Selected campaign</p>
          <p className="mt-1 font-bold text-white">
            {campaign.title}
          </p>
          <p className="mt-1 text-sm font-bold text-yellow-400">
            Potential reward: ₹{campaign.reward}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Customer Full Name
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#181818] px-4">
              <User className="h-5 w-5 text-yellow-400" />
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="Enter customer name"
                className="w-full bg-transparent py-4 text-sm text-white outline-none placeholder:text-gray-600"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Customer Mobile Number
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#181818] px-4">
              <Phone className="h-5 w-5 text-yellow-400" />
              <input
                required
                type="tel"
                value={form.mobile}
                onChange={(e) => updateField("mobile", e.target.value)}
                placeholder="Enter mobile number"
                className="w-full bg-transparent py-4 text-sm text-white outline-none placeholder:text-gray-600"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Customer Email Address
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#181818] px-4">
              <Mail className="h-5 w-5 text-yellow-400" />
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="Enter email address"
                className="w-full bg-transparent py-4 text-sm text-white outline-none placeholder:text-gray-600"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <p className="text-xs leading-5 text-gray-500">
            Please enter the customer's correct details with their permission.
            The lead will be submitted for admin review.
          </p>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-yellow-400 py-4 font-black text-black disabled:opacity-60"
          >
            {saving ? (
              <>
                <RefreshCw className="h-5 w-5 animate-spin" />
                Submitting Lead...
              </>
            ) : (
              <>
                Submit Lead
                <ChevronRight className="h-5 w-5" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

function ShareSuccessModal({ campaign, onClose }) {
  const [copyMessage, setCopyMessage] = useState("");

  const shareMessage =
    `Hello! You can continue your ${campaign.title} application using this official partner link:\n${campaign.applyUrl}\n\nPlease read the eligibility and terms before applying.`;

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
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/85 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-lg rounded-t-3xl border border-white/10 bg-[#101010] p-6 sm:rounded-3xl">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-green-500/30 bg-green-500/10">
          <CheckCircle2 className="h-9 w-9 text-green-400" />
        </div>

        <h2 className="text-center text-2xl font-black text-white">
          Lead Submitted!
        </h2>

        <p className="mt-2 text-center text-sm leading-6 text-gray-400">
          Your lead has been saved. Now share the campaign link with your customer.
          Admin verification is still pending.
        </p>

        <div className="my-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-xs text-gray-500">Campaign</p>
          <p className="mt-1 font-bold text-white">{campaign.title}</p>
          <p className="mt-3 break-all text-xs text-yellow-400">
            {campaign.applyUrl}
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={shareWhatsApp}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-4 font-bold text-white"
          >
            <MessageCircle className="h-5 w-5" />
            Share on WhatsApp
          </button>

          <button
            type="button"
            onClick={copyLink}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-4 font-bold text-white"
          >
            <Copy className="h-5 w-5" />
            Copy Partner Link
          </button>

          <button
            type="button"
            onClick={shareLink}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-yellow-500/30 bg-yellow-500/10 py-4 font-bold text-yellow-400"
          >
            <Share2 className="h-5 w-5" />
            More Share Options
          </button>
        </div>

        {copyMessage && (
          <p className="mt-3 text-center text-xs text-yellow-400">
            {copyMessage}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl py-3 text-sm font-semibold text-gray-400"
        >
          Done
        </button>
      </div>
    </div>
  );
}

export default function TasksPage() {
  const {
    user,
    session,
    loading: authLoading,
    refreshSession,
  } = useAuth();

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

        currentUser =
          data?.user ||
          data?.session?.user ||
          null;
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
        setLeadError(
          insertError.message || "Unable to submit your lead."
        );
        return;
      }

      setSubmittedCampaign(leadCampaign);
      setLeadCampaign(null);
      setSelectedCampaign(null);
    } catch (err) {
      console.error("Lead submission failed:", err);
      setLeadError(
        err.message || "Something went wrong. Please try again."
      );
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
        activeCategory === "All" ||
        campaign.category === activeCategory;

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        campaign.title.toLowerCase().includes(searchText) ||
        campaign.provider.toLowerCase().includes(searchText) ||
        campaign.category.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [campaigns, search, activeCategory]);

  const featuredCount = campaigns.filter(
    (item) => item.isFeatured
  ).length;

  const liveCount = campaigns.filter(
    (item) => item.isLive
  ).length;

  return (
    <div className="min-h-screen bg-[#080808] px-4 pb-28 pt-5 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6">
          <div className="mb-2 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-400" />
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-yellow-400">
              SPL LEADX Marketplace
            </span>
          </div>

          <h1 className="text-3xl font-black tracking-tight">
            Explore <span className="text-yellow-400">Tasks</span>
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Discover campaigns and earn rewards by completing eligible tasks.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/10 bg-[#141414] p-3">
            <BriefcaseBusiness className="mb-2 h-5 w-5 text-yellow-400" />
            <p className="text-xl font-black">{campaigns.length}</p>
            <p className="text-[10px] text-gray-500">Campaigns</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#141414] p-3">
            <Star className="mb-2 h-5 w-5 text-yellow-400" />
            <p className="text-xl font-black">{featuredCount}</p>
            <p className="text-[10px] text-gray-500">Featured</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#141414] p-3">
            <CheckCircle2 className="mb-2 h-5 w-5 text-green-400" />
            <p className="text-xl font-black">{liveCount}</p>
            <p className="text-[10px] text-gray-500">Live Now</p>
          </div>
        </div>

        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#141414] px-4 py-3">
          <Search className="h-5 w-5 text-gray-500" />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search campaigns..."
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-600"
          />

          <Filter className="h-5 w-5 text-yellow-400" />
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
          {categories.map((category) => (
            <button
              type="button"
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                activeCategory === category
                  ? "bg-yellow-400 text-black"
                  : "border border-white/10 bg-[#141414] text-gray-400"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold text-white">
            Available Campaigns
          </h2>

          <span className="text-xs text-gray-500">
            {filteredCampaigns.length} results
          </span>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-white/10 bg-[#141414] px-5 py-14 text-center">
            <RefreshCw className="mx-auto mb-3 h-8 w-8 animate-spin text-yellow-400" />
            <h3 className="font-bold text-white">
              Loading campaigns...
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Please wait while we fetch live offers.
            </p>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-red-500/20 bg-[#141414] px-5 py-10 text-center">
            <AlertCircle className="mx-auto mb-3 h-9 w-9 text-red-400" />
            <h3 className="font-bold text-white">
              Unable to load campaigns
            </h3>
            <p className="mt-2 break-words text-sm text-gray-500">
              {error}
            </p>
            <button
              type="button"
              onClick={fetchCampaigns}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 text-sm font-bold text-black"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>
          </div>
        ) : filteredCampaigns.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredCampaigns.map((campaign) => (
              <CampaignCard
                key={campaign.databaseId}
                campaign={campaign}
                onSelect={setSelectedCampaign}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-[#141414] px-5 py-12 text-center">
            <Gift className="mx-auto mb-3 h-10 w-10 text-gray-600" />
            <h3 className="font-bold text-white">
              No campaigns found
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              {campaigns.length === 0
                ? "New live campaigns will appear here when available."
                : "Try another search or category."}
            </p>
          </div>
        )}

        <p className="mt-8 text-center text-xs text-gray-600">
          SPL LEADX · Earn. Connect. Grow.
        </p>
      </div>

      {selectedCampaign && (
        <CampaignDetails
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
          campaign={submittedCampaign}
          onClose={() => setSubmittedCampaign(null)}
        />
      )}
    </div>
  );
}
