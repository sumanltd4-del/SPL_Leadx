
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Filter,
  BriefcaseBusiness,
  Landmark,
  Gift,
  Star,
  Clock,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
} from "lucide-react";

import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { isCampaignAvailable, formatCampaignReward, compareCampaigns } from "../lib/campaignAvailability.js";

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
    transition: {
      duration: 0.28,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

function mapCampaign(row) {
  return {
    databaseId: row.id,
    taskCode: row.task_code || "",
    campaignCode: row.campaign_code || "",
    title: row.title || "Untitled Campaign",
    provider: row.provider || "SPL LEADX Partner",
    category: row.category || "Other",
    reward: row.reward_amount,
    rewardType: row.reward_type,
    description:
      row.short_description ||
      row.full_description ||
      "Complete this campaign through the official partner process.",
    eligibility:
      row.eligibility ||
      "Please check the partner eligibility requirements before applying.",
    isLive: row.status === "live",
    status: row.status,
    visibility: row.visibility,
    start_date: row.start_date,
    end_date: row.end_date,
    isFeatured: Boolean(row.featured),
    isTopOffer: Boolean(row.top_offer),
    isNew: Boolean(row.is_new),
    bannerUrl: row.banner_url || "",
    logoUrl: row.logo_url || "",
    duration: row.duration || "Varies",
  };
}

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
              <h3 className="line-clamp-2 text-sm font-extrabold text-white sm:text-base">
                {campaign.title}
              </h3>
              <p className="truncate text-[11px] text-slate-400">
                {campaign.provider}
              </p>
            </div>
          </div>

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

          {campaign.visibility === "selected" && <p className="mt-2 text-xs font-semibold text-yellow-300">Selected partner access</p>}
          {campaign.description && (
            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-400">
              {campaign.description}
            </p>
          )}

          {campaign.taskCode && (
            <p className="mt-3 truncate rounded-lg border border-white/10 bg-black/20 px-2.5 py-1.5 font-mono text-[10px] text-slate-500">
              Task ID: {campaign.taskCode}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-sky-300/15 bg-black/20 px-3.5 py-3 sm:px-4">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Reward · subject to approval
          </p>
          <p className="break-words text-lg font-black tracking-tight text-emerald-300 sm:text-2xl">
            {formatCampaignReward(campaign.reward, campaign.rewardType)}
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

export default function TasksPage() {
  const navigate = useNavigate();

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [offerFilter, setOfferFilter] = useState("all");
  const [sort, setSort] = useState("latest");
  const [now, setNow] = useState(Date.now);
  const [checkedAt, setCheckedAt] = useState(null);
  const request = useRef(null);

  const fetchCampaigns = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    if (!isSupabaseConfigured || !supabase) {
      setError(
        "Supabase is not configured. Please check your environment variables."
      );
      setCampaigns([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .rpc("my_available_campaigns")
        .select(
          "id, task_code, campaign_code, title, provider, category, reward_amount, reward_type, short_description, full_description, eligibility, status, visibility, featured, top_offer, is_new, banner_url, logo_url, duration, start_date, end_date, created_at"
        )
        .eq("status", "live")
        .order("created_at", { ascending: false })
        .abortSignal(controller.signal);

      if (fetchError) throw fetchError;

      if (!Array.isArray(data)) throw new Error("Invalid campaign response.");
      if (controller.signal.aborted) return;
      setCampaigns(data.filter((row) => row?.id).map(mapCampaign));
      const checked = Date.now();
      setNow(checked);
      setCheckedAt(checked);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(
        err?.message || "Unable to load campaigns. Please try again."
      );
      setCampaigns([]);
      setCheckedAt(null);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    const refreshOnFocus=()=>fetchCampaigns();
    window.addEventListener("focus",refreshOnFocus);
    return () => { request.current?.abort(); window.clearInterval(timer); window.removeEventListener("focus",refreshOnFocus); };
  }, [fetchCampaigns]);

  const availableCampaigns = useMemo(() => campaigns.filter((campaign) => isCampaignAvailable(campaign, now)), [campaigns, now]);

  const categories = useMemo(() => {
    const available = availableCampaigns
      .map((campaign) => campaign.category)
      .filter(Boolean);

    return ["All", ...new Set(available)];
  }, [availableCampaigns]);

  useEffect(() => {
    if (!categories.includes(activeCategory)) setActiveCategory("All");
  }, [categories, activeCategory]);

  const filteredCampaigns = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return availableCampaigns.filter((campaign) => {
      const matchesCategory =
        activeCategory === "All" ||
        campaign.category === activeCategory;

      const matchesSearch =
        !searchText ||
        campaign.title.toLowerCase().includes(searchText) ||
        campaign.provider.toLowerCase().includes(searchText) ||
        campaign.category.toLowerCase().includes(searchText) ||
        campaign.taskCode.toLowerCase().includes(searchText) ||
        campaign.campaignCode.toLowerCase().includes(searchText);

      const matchesOffer = offerFilter === "all" || (offerFilter === "featured" && campaign.isFeatured)
        || (offerFilter === "top" && campaign.isTopOffer) || (offerFilter === "new" && campaign.isNew);
      return matchesCategory && matchesSearch && matchesOffer;
    }).sort((left, right) => compareCampaigns(left, right, sort));
  }, [availableCampaigns, search, activeCategory, offerFilter, sort]);

  const featuredCount = availableCampaigns.filter((item) => item.isFeatured).length;
  const topCount = availableCampaigns.filter((item) => item.isTopOffer).length;
  const resetFilters = () => { setSearch(""); setActiveCategory("All"); setOfferFilter("all"); setSort("latest"); };

  const openCampaign = useCallback(
    (campaign) => {
      if (!campaign?.databaseId) {
        setError("Campaign ID is missing. Please refresh and try again.");
        return;
      }

      if (!isCampaignAvailable(campaign)) { setNow(Date.now()); return; }
      navigate(`/app/tasks/${campaign.databaseId}`);
    },
    [navigate]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto w-full max-w-5xl pb-20 text-white"
    >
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

      <div className="mb-5 grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <div className="spl-panel rounded-2xl p-3 sm:p-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-300/25 bg-emerald-400/15 text-emerald-300">
            <BriefcaseBusiness className="h-4 w-4" />
          </div>
          <p className="mt-2.5 text-xl font-black text-white sm:text-2xl">
            {loading || error ? "—" : availableCampaigns.length}
          </p>
          <p className="text-[10px] font-semibold text-slate-400">
            Open campaigns
          </p>
        </div>

        <div className="spl-panel rounded-2xl p-3 sm:p-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/15 text-amber-300">
            <Star className="h-4 w-4" />
          </div>
          <p className="mt-2.5 text-xl font-black text-white sm:text-2xl">
            {loading || error ? "—" : featuredCount}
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
            {loading || error ? "—" : topCount}
          </p>
          <p className="text-[10px] font-semibold text-slate-400">
            Top offers
          </p>
        </div>
      </div>

      <div className="spl-panel mb-4 flex items-center gap-3 rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <input
          type="search"
          aria-label="Search campaigns"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search campaigns or Task ID..."
          className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500 sm:text-sm"
        />
        {search && <button aria-label="Clear search" type="button" onClick={() => setSearch("")} className="rounded-lg p-1 text-slate-300"><X size={17} /></button>}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <label className="min-w-0 text-xs font-semibold text-slate-400">
          <Filter size={13} className="mr-1 inline" /> Offer filter
          <select value={offerFilter} onChange={(event) => setOfferFilter(event.target.value)} className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#081526] px-3 py-3 text-sm text-white">
            <option value="all">All offers</option><option value="featured">Featured</option><option value="top">Top offers</option><option value="new">New</option>
          </select>
        </label>
        <label className="min-w-0 text-xs font-semibold text-slate-400">Sort by
          <select value={sort} onChange={(event) => setSort(event.target.value)} className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#081526] px-3 py-3 text-sm text-white">
            <option value="latest">Newest first</option><option value="featured">Featured first</option><option value="reward">Highest fixed reward</option>
          </select>
        </label>
        <button type="button" onClick={resetFilters} className="self-end rounded-xl border border-white/15 px-4 py-3 text-xs font-semibold text-slate-200">Reset filters</button>
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        {categories.map((category) => (
          <button
            type="button"
            key={category}
            onClick={() => setActiveCategory(category)}
            aria-pressed={activeCategory === category}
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

      <div className="mb-3.5 flex items-center justify-between">
        <h2 className="text-sm font-extrabold text-white sm:text-base">
          Available Campaigns
        </h2>
        <span className="text-xs font-semibold text-slate-400">
          {loading || error ? "—" : filteredCampaigns.length + " results"}
        </span>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <p role="status">{loading ? "Loading availability…" : error ? "Availability could not be verified." : checkedAt ? "Checked " + new Date(checkedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) + " IST" : ""}</p>
        <button type="button" onClick={fetchCampaigns} disabled={loading} className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-emerald-300 disabled:opacity-50"><RefreshCw size={14} /> Refresh</button>
      </div>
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
              onSelect={openCampaign}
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
            {availableCampaigns.length === 0
              ? "New live campaigns will appear here when available."
              : "Try another search or category."}
          </p>
          {availableCampaigns.length > 0 && <button type="button" onClick={resetFilters} className="spl-cta-emerald mt-4 rounded-xl px-4 py-2.5 text-xs">Clear filters</button>}
        </div>
      )}

      <p className="mt-7 text-center text-[11px] text-slate-500">
        SPL LEADX · Earn. Connect. Grow.
      </p>
    </motion.div>
  );
}
