
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Gift,
  ShieldCheck,
  Clock3,
  ExternalLink,
  CheckCircle2,
  ChevronRight,
  Users,
  UserRound,
  FileText,
  RefreshCw,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  CalendarDays,
  Info,
} from "lucide-react";

import { CampaignLevelQuote } from "../components/levels/LevelUI";
import { supabase } from "../lib/supabase";

import { isCampaignAvailable, formatCampaignReward, safeCampaignUrl, formatCampaignDate } from "../lib/campaignAvailability.js";

const parseList = (value) => {
  if (Array.isArray(value)) return value;

  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\r?\n/)
      .map((item) => item.replace(/^[-•\d.)\s]+/, "").trim())
      .filter(Boolean);
  }

  return [];
};

function CampaignDetailsPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const request = useRef(null);
  const [now, setNow] = useState(Date.now);

  const fetchCampaign = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setCampaign(null);
    setCopied(false);
    if (!campaignId) {
      setError("Campaign ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .rpc("my_available_campaigns")
        .select(`
          id,
          title,
          campaign_code,
          task_code,
          provider,
          category,
          logo_url,
          banner_url,
          short_description,
          full_description,
          reward_amount,
          reward_type,
          level_bonus_enabled,
          external_link,
          terms_conditions,
          eligibility,
          rejection_rules,
          start_date,
          end_date,
          status,
          visibility,
          featured,
          top_offer,
          is_new,
          steps,
          duration,
          created_at
        `)
        .eq("id", campaignId)
        .eq("status", "live")
        .abortSignal(controller.signal)
        .maybeSingle();

      if (controller.signal.aborted) return;

      if (fetchError) throw fetchError;

      if (!isCampaignAvailable(data)) {
        setCampaign(null);
        setError("This campaign is unavailable or no longer active.");
        return;
      }

      setCampaign(data);
      setNow(Date.now());
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error("Campaign details error:", err);
      setError(err.message || "Unable to load campaign details.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    fetchCampaign();
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => {
      request.current?.abort();
      window.clearInterval(timer);
    };
  }, [fetchCampaign]);

  const handleCopyTaskCode = async () => {
    if (!campaign?.task_code) return;

    try {
      await navigator.clipboard.writeText(campaign.task_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      console.error("Task code copy failed:", err);
    }
  };

  const externalUrl = safeCampaignUrl(campaign?.external_link);
  const canAct = () => campaign?.id === campaignId && isCampaignAvailable(campaign);

  const handleOpenExternalLink = () => {
    if (canAct() && externalUrl) {
      window.open(externalUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleSubmission = (leadType) => {
    if (!canAct()) return;

    navigate(`/app/tasks/${campaign.id}/submit/${leadType}`);
  };

  const steps = parseList(campaign?.steps);
  const eligibility = parseList(campaign?.eligibility);
  const rejectionRules = parseList(campaign?.rejection_rules);

  if (loading || (campaign && campaign.id !== campaignId)) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-9 h-9 text-violet-400 animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-400">
            Loading campaign details...
          </p>
        </div>
      </div>
    );
  }

  if (error || !isCampaignAvailable(campaign, now)) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-400/20 flex items-center justify-center mx-auto mb-5">
          <AlertCircle size={30} className="text-red-400" />
        </div>

        <h2 className="text-xl font-bold text-white mb-2">
          Campaign Not Available
        </h2>

        <p className="text-sm text-slate-400 mb-6">
          {error || "This campaign is not currently available."}
        </p>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={fetchCampaign}
            className="px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold flex items-center gap-2"
          >
            <RefreshCw size={16} />
            Try Again
          </button>

          <button
            onClick={() => navigate("/app/tasks")}
            className="px-5 py-3 rounded-xl border border-white/10 bg-white/[0.05] text-slate-200 text-sm font-semibold"
          >
            Back to Tasks
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-10 text-white">
      {/* Back Navigation */}

      <button
        onClick={() => navigate("/app/tasks")}
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-5"
      >
        <ArrowLeft size={17} />
        Back to Explore Tasks
      </button>

      {/* Campaign Hero */}

      <section className="relative overflow-hidden rounded-3xl border border-sky-300/15 bg-gradient-to-br from-[#102a42] via-[#101a2d] to-[#101322]">
        {campaign.banner_url ? (
          <div className="absolute inset-0">
            <img
              src={campaign.banner_url}
              alt=""
              className="w-full h-full object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080d19] via-[#0b1424]/80 to-[#0b1424]/40" />
          </div>
        ) : null}

        <div className="relative p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {campaign.featured && (
              <span className="rounded-lg border border-amber-300/20 bg-amber-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Featured
              </span>
            )}

            {campaign.top_offer && (
              <span className="rounded-lg border border-green-300/20 bg-green-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-green-300">
                Top Offer
              </span>
            )}

            {campaign.is_new && (
              <span className="rounded-lg border border-sky-300/20 bg-sky-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                New
              </span>
            )}

            <span className="rounded-lg border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              Active Campaign
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-start gap-5">
            <div className="w-20 h-20 rounded-2xl border border-white/10 bg-white/[0.08] overflow-hidden flex items-center justify-center shrink-0">
              {campaign.logo_url ? (
                <img
                  src={campaign.logo_url}
                  alt={campaign.provider || campaign.title}
                  className="w-full h-full object-contain p-2"
                />
              ) : (
                <BriefcaseBusiness
                  size={34}
                  className="text-sky-300"
                />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-300 mb-2">
                {campaign.provider || "SPL LEADX Campaign"}
              </p>

              <h1 className="text-2xl sm:text-4xl font-black leading-tight">
                {campaign.title}
              </h1>

              {campaign.category && (
                <p className="mt-3 text-sm text-slate-400">
                  Category: {campaign.category}
                </p>
              )}

              {campaign.short_description && (
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-300 max-w-2xl">
                  {campaign.short_description}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8">
            <div className="rounded-2xl border border-emerald-300/15 bg-emerald-400/[0.07] p-4">
              <div className="flex items-center gap-2 text-xs text-emerald-300 mb-2">
                <Gift size={16} />
                Campaign Reward
              </div>

              <p className="text-3xl font-black text-emerald-300">
                {formatCampaignReward(campaign.reward_amount, campaign.reward_type)}
              </p>

              <p className="text-[11px] text-slate-400 mt-2">
                {campaign.reward_type === "variable"
                  ? "Variable reward; see campaign terms"
                  : "Reward subject to campaign terms and approval"}
              </p>
              <CampaignLevelQuote campaignId={campaign.id} enabled={campaign.level_bonus_enabled}/>
            </div>

            <div className="rounded-2xl border border-sky-300/15 bg-sky-400/[0.06] p-4">
              <div className="flex items-center gap-2 text-xs text-sky-300 mb-2">
                <Clock3 size={16} />
                Estimated Duration
              </div>

              <p className="text-2xl font-bold text-white">
                {campaign.duration || "Varies"}
              </p>

              <p className="text-[11px] text-slate-400 mt-2">
                Actual completion time may vary
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Task Reference */}

      <section className="mt-5 rounded-2xl border border-white/[0.08] bg-[#101927] p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">
              Automatic Campaign Reference
            </p>

            <h2 className="text-sm font-bold text-white">
              Task ID
            </h2>
          </div>

          <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
            <ShieldCheck size={19} className="text-violet-300" />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/20 px-4 py-3">
          <p className="text-sm sm:text-base font-bold tracking-wide text-violet-300 break-all">
            {campaign.task_code || "Task ID unavailable"}
          </p>

          {campaign.task_code && (
            <button
              onClick={handleCopyTaskCode}
              className="shrink-0 text-slate-400 hover:text-white transition"
              title="Copy Task ID"
            >
              {copied ? (
                <Check size={18} className="text-emerald-400" />
              ) : (
                <Copy size={18} />
              )}
            </button>
          )}
        </div>

        <p className="text-[11px] text-slate-500 mt-3">
          This Task ID is automatically generated by SPL LEADX.
        </p>
      </section>

      {/* Campaign Description */}

      {campaign.full_description && (
        <section className="mt-5 rounded-2xl border border-white/[0.08] bg-[#101927] p-5 sm:p-6">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
            <FileText size={19} className="text-sky-300" />
            About This Campaign
          </h2>

          <div className="text-sm leading-7 text-slate-300 whitespace-pre-line">
            {campaign.full_description}
          </div>
        </section>
      )}

      {/* Campaign Steps */}

      {steps.length > 0 && (
        <section className="mt-5 rounded-2xl border border-white/[0.08] bg-[#101927] p-5 sm:p-6">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-5">
            <CheckCircle2 size={19} className="text-emerald-400" />
            How to Complete
          </h2>

          <div className="space-y-4">
            {steps.map((step, index) => {
              const stepText =
                typeof step === "string"
                  ? step
                  : step?.title || step?.description || "";

              if (!stepText) return null;

              return (
                <div key={index} className="flex gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-400/10 border border-emerald-300/15 flex items-center justify-center text-xs font-bold text-emerald-300 shrink-0">
                    {index + 1}
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed pt-1">
                    {stepText}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Eligibility */}

      {eligibility.length > 0 && (
        <section className="mt-5 rounded-2xl border border-white/[0.08] bg-[#101927] p-5 sm:p-6">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
            <Users size={19} className="text-sky-300" />
            Eligibility
          </h2>

          <div className="space-y-3">
            {eligibility.map((item, index) => (
              <div key={index} className="flex items-start gap-3">
                <CheckCircle2
                  size={16}
                  className="text-emerald-400 shrink-0 mt-0.5"
                />
                <p className="text-sm text-slate-300 leading-relaxed">
                  {item}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Rejection Rules */}

      {rejectionRules.length > 0 && (
        <section className="mt-5 rounded-2xl border border-red-400/15 bg-red-400/[0.04] p-5 sm:p-6">
          <h2 className="text-base font-bold flex items-center gap-2 mb-4 text-red-300">
            <AlertCircle size={18} />
            Rejection Rules
          </h2>

          <div className="space-y-3">
            {rejectionRules.map((item, index) => (
              <div key={index} className="flex items-start gap-3">
                <span className="text-red-400 text-sm">•</span>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {item}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Terms and Conditions */}

      {campaign.terms_conditions && (
        <section className="mt-5 rounded-2xl border border-white/[0.08] bg-[#101927] p-5 sm:p-6">
          <h2 className="text-base font-bold flex items-center gap-2 mb-4">
            <FileText size={18} className="text-amber-300" />
            Terms & Conditions
          </h2>

          <p className="text-sm leading-7 text-slate-400 whitespace-pre-line">
            {campaign.terms_conditions}
          </p>
        </section>
      )}

      {/* Campaign Validity */}

      <section className="mt-5 rounded-2xl border border-white/[0.08] bg-[#101927] p-5">
        <h2 className="text-sm font-bold flex items-center gap-2 mb-4">
          <CalendarDays size={17} className="text-sky-300" />
          Campaign Validity
        </h2>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-slate-500 mb-1">Start Date</p>
            <p className="text-sm font-semibold text-slate-200">
              {formatCampaignDate(campaign.start_date)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-1">End Date</p>
            <p className="text-sm font-semibold text-slate-200">
              {formatCampaignDate(campaign.end_date)}
            </p>
          </div>
        </div>
      </section>

      {/* External Link */}

      {externalUrl && (
        <section className="mt-5 rounded-2xl border border-sky-300/15 bg-sky-400/[0.05] p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-400/10 flex items-center justify-center shrink-0">
              <ExternalLink size={19} className="text-sky-300" />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-white">
                Campaign Provider Link
              </h3>

              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Open the official campaign link when you are ready to
                continue the campaign process.
              </p>

              <button
                onClick={handleOpenExternalLink}
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-sky-300 hover:text-white transition"
              >
                Open External Link
                <ExternalLink size={15} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Important Notice */}

      <div className="mt-5 flex gap-3 rounded-2xl border border-amber-300/15 bg-amber-400/[0.04] p-4">
        <Info size={18} className="text-amber-300 shrink-0 mt-0.5" />

        <p className="text-xs leading-relaxed text-slate-400">
          Rewards are subject to campaign eligibility, successful
          verification and the provider's terms. Submitting a lead does
          not guarantee approval or reward credit.
        </p>
      </div>

      {/* Bottom Actions */}

      <section className="mt-7 rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#151c2c] to-[#0d1421] p-5 sm:p-6">
        <div className="text-center mb-5">
          <h2 className="text-lg font-bold text-white">
            Ready to Start?
          </h2>

          <p className="text-xs text-slate-400 mt-2">
            Choose how you want to submit this campaign.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => handleSubmission("self")}
            className="group flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 px-5 py-4 text-sm font-bold text-[#04130b] shadow-lg shadow-emerald-500/10 transition"
          >
            <UserRound size={19} />
            <span>Earn Now</span>
            <ChevronRight size={17} className="ml-auto" />
          </button>

          <button
            onClick={() => handleSubmission("customer")}
            className="group flex items-center justify-center gap-3 rounded-2xl border border-sky-300/20 bg-sky-400/10 hover:bg-sky-400/15 px-5 py-4 text-sm font-bold text-sky-200 transition"
          >
            <Users size={19} />
            <span>Share Your Customer</span>
            <ChevronRight size={17} className="ml-auto" />
          </button>
        </div>
      </section>
    </div>
  );
}

export default CampaignDetailsPage;
