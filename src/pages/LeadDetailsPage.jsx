
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Copy,
  Check,
  User,
  Phone,
  Mail,
  CreditCard,
  CalendarDays,
  Clock3,
  ShieldCheck,
  CheckCircle2,
  Circle,
  AlertCircle,
  ExternalLink,
  Share2,
  Gift,
  Hash,
  BriefcaseBusiness,
  RefreshCw,
  FileText,
  Wallet,
  Loader2,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

const STATUS_CONFIG = {
  pending: {
    label: "Pending Verification",
    description: "Your lead has been submitted and is waiting for verification.",
    color: "text-amber-400",
    bg: "bg-amber-400/10",
    border: "border-amber-400/20",
  },
  in_progress: {
    label: "Under Review",
    description: "Your lead is currently being reviewed.",
    color: "text-blue-400",
    bg: "bg-blue-400/10",
    border: "border-blue-400/20",
  },
  approved: {
    label: "Approved",
    description: "Your lead has been approved. Reward credit confirmation is separate.",
    color: "text-emerald-400",
    bg: "bg-emerald-400/10",
    border: "border-emerald-400/20",
  },
  rejected: {
    label: "Rejected",
    description: "This lead was not approved.",
    color: "text-red-400",
    bg: "bg-red-400/10",
    border: "border-red-400/20",
  },
};

const ROADMAP = [
  {
    title: "Lead Submitted",
    description: "Your lead details were received successfully.",
  },
  {
    title: "Admin Verification",
    description: "The submitted information is being checked.",
  },
  {
    title: "Partner Verification",
    description: "The campaign provider's verification stage.",
  },
  {
    title: "Reward Approved",
    description: "Your eligible reward is approved.",
  },
  {
    title: "Reward Credited",
    description: "The reward is credited to your wallet.",
  },
];

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatCurrency = (value) => {
  const amount = Number(value || 0);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
};

const DetailRow = ({ icon: Icon, label, value, copyable = false, onCopy }) => (
  <div className="flex items-start gap-3 py-3 border-b border-white/[0.06] last:border-0">
    <div className="w-9 h-9 rounded-xl bg-white/[0.05] flex items-center justify-center shrink-0">
      <Icon size={16} className="text-gray-400" />
    </div>

    <div className="min-w-0 flex-1">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <div className="flex items-center gap-2">
        <p className="text-sm text-gray-200 font-medium break-all">
          {value || "Not available"}
        </p>

        {copyable && value && (
          <button
            type="button"
            onClick={() => onCopy(value)}
            className="text-gray-500 hover:text-white transition shrink-0"
            title={`Copy ${label}`}
          >
            <Copy size={14} />
          </button>
        )}
      </div>
    </div>
  </div>
);

export default function LeadDetailsPage() {
  const { leadId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedValue, setCopiedValue] = useState("");

  const fetchLead = useCallback(async () => {
    if (!user?.id || !leadId) {
      setLead(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("lead_submissions")
        .select(`
          id,
          lead_code,
          task_code,
          campaign_id,
          partner_user_id,
          lead_type,
          customer_name,
          customer_mobile,
          customer_email,
          pan_number,
          reward_amount,
          status,
          admin_note,
          reviewed_at,
          created_at,
          updated_at,
          campaigns (
            id,
            title,
            provider,
            category,
            reward_amount,
            external_link,
            task_code,
            terms_conditions
          )
        `)
        .eq("id", leadId)
        .eq("partner_user_id", user.id)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (!data) {
        setLead(null);
        setError("Lead not found or you do not have permission to view it.");
        return;
      }

      setLead(data);
    } catch (err) {
      console.error("Lead details fetch error:", err);
      setError(err.message || "Unable to load lead details. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [leadId, user?.id]);

  useEffect(() => {
    fetchLead();
  }, [fetchLead]);

  const status = useMemo(() => {
    const key = lead?.status || "pending";
    return STATUS_CONFIG[key] || STATUS_CONFIG.pending;
  }, [lead?.status]);

  const roadmapState = useMemo(() => {
    const currentStatus = lead?.status || "pending";

    if (currentStatus === "rejected") {
      return {
        completed: 1,
        active: 1,
        rejected: true,
      };
    }

    if (currentStatus === "pending") {
      return {
        completed: 1,
        active: 1,
        rejected: false,
      };
    }

    if (currentStatus === "in_progress") {
      return {
        completed: 1,
        active: 2,
        rejected: false,
      };
    }

    if (currentStatus === "approved") {
      return {
        completed: 4,
        active: 4,
        rejected: false,
      };
    }

    return {
      completed: 1,
      active: 1,
      rejected: false,
    };
  }, [lead?.status]);

  const copyText = async (value) => {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedValue(String(value));
      window.setTimeout(() => setCopiedValue(""), 1800);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  const campaign = lead?.campaigns;
  const isSelfLead = lead?.lead_type === "self";
  const externalLink = campaign?.external_link;

  const handleCampaignAction = () => {
    if (!externalLink) return;

    window.open(externalLink, "_blank", "noopener,noreferrer");
  };

  const handleShare = async () => {
    const message = [
      `Campaign: ${campaign?.title || "SPL TradeX Campaign"}`,
      `Task ID: ${lead?.task_code || campaign?.task_code || "Not available"}`,
      externalLink ? `Link: ${externalLink}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    if (navigator.share) {
      try {
        await navigator.share({
          title: campaign?.title || "Campaign",
          text: message,
          url: externalLink || undefined,
        });
        return;
      } catch (err) {
        if (err.name === "AbortError") return;
      }
    }

    await copyText(message);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080b12] flex items-center justify-center px-5">
        <div className="text-center">
          <Loader2 className="w-9 h-9 text-violet-400 animate-spin mx-auto mb-4" />
          <p className="text-gray-400 text-sm">Loading lead details...</p>
        </div>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="min-h-screen bg-[#080b12] text-white px-5 py-8">
        <button
          onClick={() => navigate("/app/leads")}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-8"
        >
          <ArrowLeft size={18} />
          Back to My Leads
        </button>

        <div className="max-w-md mx-auto mt-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-5">
            <AlertCircle size={30} className="text-red-400" />
          </div>

          <h2 className="text-xl font-bold mb-2">Lead Not Available</h2>
          <p className="text-sm text-gray-400 mb-6">
            {error || "We couldn't find this lead."}
          </p>

          <button
            onClick={fetchLead}
            className="px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const taskCode = lead.task_code || campaign?.task_code;
  const leadCode = lead.lead_code || "Generating...";
  const reward = Number(lead.reward_amount || campaign?.reward_amount || 0);

  return (
    <div className="min-h-screen bg-[#080b12] text-white pb-28">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#080b12]/95 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            onClick={() => navigate("/app/leads")}
            className="flex items-center gap-2 text-gray-300 hover:text-white transition"
          >
            <ArrowLeft size={19} />
            <span className="text-sm font-medium">My Leads</span>
          </button>

          <button
            onClick={fetchLead}
            className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-gray-400"
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Lead ID Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#211747] via-[#15152c] to-[#10131f] p-5 sm:p-7">
          <div className="absolute -top-20 -right-16 w-56 h-56 bg-violet-500/10 blur-3xl rounded-full pointer-events-none" />

          <div className="relative">
            <div className="flex items-center gap-2 text-violet-300 text-xs font-semibold uppercase tracking-[0.16em] mb-4">
              <ShieldCheck size={15} />
              Lead Submission Details
            </div>

            <p className="text-gray-400 text-xs mb-2">Your Lead ID</p>

            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight break-all">
                {leadCode}
              </h1>

              <button
                onClick={() => copyText(leadCode)}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
                title="Copy Lead ID"
              >
                {copiedValue === leadCode ? (
                  <Check size={16} className="text-emerald-400" />
                ) : (
                  <Copy size={16} />
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mt-5">
              <span className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${status.bg} ${status.border} ${status.color}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                {status.label}
              </span>

              <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.07] border border-white/10 text-xs text-gray-300">
                {isSelfLead ? <User size={13} /> : <Share2 size={13} />}
                {isSelfLead ? "Self Submission" : "Customer Submission"}
              </span>
            </div>

            <p className="text-sm text-gray-400 mt-4 leading-relaxed">
              {status.description}
            </p>
          </div>
        </section>

        {/* Reward and Campaign */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/[0.07] bg-[#111722] p-5">
            <div className="flex items-center gap-2 text-gray-400 text-xs mb-3">
              <Gift size={15} />
              Campaign Reward
            </div>
            <p className="text-2xl font-bold text-emerald-400">
              {formatCurrency(reward)}
            </p>
            <p className="text-xs text-gray-500 mt-2">
              Subject to campaign eligibility and approval
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#111722] p-5">
            <div className="flex items-center gap-2 text-gray-400 text-xs mb-3">
              <BriefcaseBusiness size={15} />
              Campaign
            </div>
            <p className="text-base font-bold text-white line-clamp-2">
              {campaign?.title || "Campaign"}
            </p>
            <p className="text-xs text-gray-500 mt-2">
              {campaign?.provider || campaign?.category || "SPL TradeX"}
            </p>
          </div>
        </section>

        {/* Tracking IDs */}
        <section className="rounded-2xl border border-white/[0.07] bg-[#111722] p-5">
          <h2 className="font-bold text-base mb-4 flex items-center gap-2">
            <Hash size={17} className="text-violet-400" />
            Reference Information
          </h2>

          <DetailRow
            icon={Hash}
            label="Lead ID"
            value={leadCode}
            copyable
            onCopy={copyText}
          />

          <DetailRow
            icon={BriefcaseBusiness}
            label="Task / Campaign ID"
            value={taskCode || "Not available"}
            copyable
            onCopy={copyText}
          />

          <DetailRow
            icon={CalendarDays}
            label="Submitted On"
            value={formatDate(lead.created_at)}
          />

          <DetailRow
            icon={Clock3}
            label="Last Updated"
            value={formatDate(lead.updated_at)}
          />

          {lead.reviewed_at && (
            <DetailRow
              icon={ShieldCheck}
              label="Reviewed On"
              value={formatDate(lead.reviewed_at)}
            />
          )}
        </section>

        {/* Customer / Self Details */}
        <section className="rounded-2xl border border-white/[0.07] bg-[#111722] p-5">
          <h2 className="font-bold text-base mb-1 flex items-center gap-2">
            <User size={17} className="text-violet-400" />
            Submitted Details
          </h2>

          <p className="text-xs text-gray-500 mb-4">
            {isSelfLead
              ? "Your submitted personal information"
              : "Customer information submitted by you"}
          </p>

          <DetailRow
            icon={User}
            label="Full Name"
            value={lead.customer_name}
          />

          <DetailRow
            icon={Phone}
            label="Mobile Number"
            value={lead.customer_mobile}
          />

          <DetailRow
            icon={Mail}
            label="Email Address"
            value={lead.customer_email}
          />

          <DetailRow
            icon={CreditCard}
            label="PAN Number"
            value={lead.pan_number || "Not provided"}
          />
        </section>

        {/* Verification Roadmap */}
        <section className="rounded-2xl border border-white/[0.07] bg-[#111722] p-5">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-bold text-base flex items-center gap-2">
                <ShieldCheck size={17} className="text-violet-400" />
                Verification Progress
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Track your lead through the verification process
              </p>
            </div>
          </div>

          <div className="space-y-0">
            {ROADMAP.map((step, index) => {
              const stepNumber = index + 1;
              const completed = stepNumber <= roadmapState.completed;
              const active = stepNumber === roadmapState.active;
              const rejectedHere =
                roadmapState.rejected && index === 1;

              const isLast = index === ROADMAP.length - 1;

              return (
                <div key={step.title} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
                        rejectedHere
                          ? "bg-red-500/10 border-red-400/30 text-red-400"
                          : completed
                          ? "bg-emerald-500/10 border-emerald-400/30 text-emerald-400"
                          : active
                          ? "bg-violet-500/15 border-violet-400/40 text-violet-300"
                          : "bg-white/[0.04] border-white/10 text-gray-600"
                      }`}
                    >
                      {rejectedHere ? (
                        <AlertCircle size={17} />
                      ) : completed ? (
                        <CheckCircle2 size={18} />
                      ) : active ? (
                        <Clock3 size={17} />
                      ) : (
                        <Circle size={15} />
                      )}
                    </div>

                    {!isLast && (
                      <div
                        className={`w-px h-12 ${
                          completed
                            ? "bg-emerald-400/40"
                            : "bg-white/10"
                        }`}
                      />
                    )}
                  </div>

                  <div className="flex-1 pb-7">
                    <div className="flex items-center flex-wrap gap-2">
                      <p
                        className={`text-sm font-semibold ${
                          rejectedHere
                            ? "text-red-400"
                            : completed
                            ? "text-emerald-300"
                            : active
                            ? "text-violet-300"
                            : "text-gray-500"
                        }`}
                      >
                        {step.title}
                      </p>

                      {active && !roadmapState.rejected && (
                        <span className="text-[10px] px-2 py-1 rounded-md bg-violet-500/10 text-violet-300 border border-violet-400/20">
                          CURRENT STAGE
                        </span>
                      )}

                      {rejectedHere && (
                        <span className="text-[10px] px-2 py-1 rounded-md bg-red-500/10 text-red-300 border border-red-400/20">
                          REJECTED
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                      {rejectedHere
                        ? "Verification was not successful."
                        : step.description}
                    </p>

                    {index === 3 &&
                      lead.status === "approved" && (
                        <p className="text-[11px] text-emerald-400 mt-2">
                          Lead approval recorded.
                        </p>
                      )}

                    {index === 4 && lead.status === "approved" && (
                      <p className="text-[11px] text-gray-500 mt-2">
                        Wallet credit has not been confirmed on this page.
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {lead.status === "rejected" && (
            <div className="rounded-xl border border-red-400/20 bg-red-400/[0.06] p-4 mt-1">
              <div className="flex items-center gap-2 text-red-400 font-semibold text-sm mb-2">
                <AlertCircle size={16} />
                Rejection Information
              </div>

              <p className="text-sm text-gray-300 leading-relaxed">
                {lead.admin_note || "No rejection reason has been provided yet."}
              </p>
            </div>
          )}

          {lead.status !== "rejected" && lead.admin_note && (
            <div className="rounded-xl border border-blue-400/20 bg-blue-400/[0.06] p-4 mt-1">
              <div className="flex items-center gap-2 text-blue-400 font-semibold text-sm mb-2">
                <FileText size={16} />
                Admin Note
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">
                {lead.admin_note}
              </p>
            </div>
          )}
        </section>

        {/* Important Note */}
        <section className="rounded-2xl border border-white/[0.07] bg-[#111722] p-4 flex gap-3">
          <Wallet size={19} className="text-violet-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-gray-200">
              Reward Credit Information
            </p>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              The reward shown here is the campaign reward amount recorded
              for this lead. Approval does not by itself confirm that money
              has been credited to your wallet. Check your wallet transaction
              history for actual credit confirmation.
            </p>
          </div>
        </section>

        {/* Campaign CTA */}
        {externalLink && (
          <section className="rounded-2xl border border-violet-400/20 bg-violet-500/[0.06] p-5">
            <h3 className="font-bold text-sm mb-2">
              {isSelfLead ? "Continue Your Campaign" : "Share Campaign Link"}
            </h3>

            <p className="text-xs text-gray-400 mb-4 leading-relaxed">
              {isSelfLead
                ? "Open the campaign provider link to continue the required process."
                : "Share the campaign link with your customer so they can continue the process."}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={handleCampaignAction}
                className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white py-3 px-4 text-sm font-semibold transition"
              >
                <ExternalLink size={16} />
                {isSelfLead ? "Open Campaign Link" : "Open Link"}
              </button>

              <button
                onClick={handleShare}
                className="flex items-center justify-center gap-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-white py-3 px-4 text-sm font-semibold transition"
              >
                <Share2 size={16} />
                Share Link
              </button>
            </div>
          </section>
        )}

        <p className="text-center text-[11px] text-gray-600 pb-4">
          SPL TradeX · Lead Tracking
        </p>
      </main>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-20 bg-[#080b12]/95 backdrop-blur-xl border-t border-white/[0.07]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3">
          <button
            onClick={() => navigate("/app/leads")}
            className="w-full rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 py-3 text-sm font-semibold text-gray-200 transition flex items-center justify-center gap-2"
          >
            <ArrowLeft size={16} />
            Back to My Leads
          </button>
        </div>
      </div>
    </div>
  );
}
