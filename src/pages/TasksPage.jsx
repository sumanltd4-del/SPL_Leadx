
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
} from "lucide-react";

import { supabase, isSupabaseConfigured } from "../lib/supabase";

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

function CampaignDetails({ campaign, onClose }) {
  if (!campaign) return null;

  const canApply =
    campaign.isLive === true &&
    typeof campaign.applyUrl === "string" &&
    campaign.applyUrl.trim() !== "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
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
          <a
            href={campaign.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-yellow-400 py-4 font-black text-black"
          >
            <Zap className="h-5 w-5" />
            Apply Now
          </a>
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

export default function TasksPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  async function fetchCampaigns() {
    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase is not configured. Please check your environment variables.");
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
          setError("Supabase is not configured. Please check your environment variables.");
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
                key={campaign.id}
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
        />
      )}
    </div>
  );
}
