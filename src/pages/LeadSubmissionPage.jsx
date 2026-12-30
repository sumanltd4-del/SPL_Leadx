
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  CreditCard,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import { CampaignLevelQuote } from "../components/levels/LevelUI";
import { supabase } from "../lib/supabase.js";
import { readPlatformAccess, platformAccessMessage } from "../lib/platformAccess.js";
import { isCampaignAvailable, formatCampaignReward, safeCampaignUrl } from "../lib/campaignAvailability.js";

/* =========================================
   HELPERS
========================================= */

const normalizeMobile = (value = "") => {
  let digits = value.replace(/\D/g, "");

  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }

  return digits;
};

const getErrorMessage = (error) => {
  if (!error) return "Something went wrong. Please try again.";

  if (error.code === "23505") {
    return "This submission already exists. Please check My Leads.";
  }

  if (error.code === "42501") {
    return "You are not allowed to submit this lead. Please check your account.";
  }

  return error.message || "Unable to submit your lead. Please try again.";
};

/* =========================================
   REUSABLE FORM FIELD
========================================= */

function FormField({
  label,
  icon: Icon,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  maxLength,
  autoComplete,
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold text-slate-300">
        {label}
        {required && <span className="ml-1 text-red-400">*</span>}
      </label>

      <div className="relative">
        <Icon
          size={17}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
        />

        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          maxLength={maxLength}
          autoComplete={autoComplete}
          className="w-full rounded-xl border border-slate-700/80 bg-[#071321] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-green-400/60 focus:ring-2 focus:ring-green-400/10"
        />
      </div>
    </div>
  );
}

/* =========================================
   LEAD SUBMISSION PAGE
========================================= */

export default function LeadSubmissionPage() {
  const { campaignId, leadType } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const isSelf = leadType === "self";
  const isCustomer = leadType === "customer";
  const validLeadType = isSelf || isCustomer;

  const [campaign, setCampaign] = useState(null);

  const [form, setForm] = useState({
    customer_name: "",
    customer_mobile: "",
    customer_email: "",
    pan_number: "",
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const pageKey = [user?.id, campaignId, leadType].join(":");
  const [loadedKey, setLoadedKey] = useState(null);
  const scope = useRef(pageKey);
  scope.current = pageKey;
  const submissionLock = useRef(false);
  const [now, setNow] = useState(Date.now);

  /* =========================================
     FETCH CAMPAIGN + PROFILE
  ========================================= */

  useEffect(() => {
    let active = true;
    scope.current = pageKey;
    const controller = new AbortController();
    setCampaign(null);
    setLoadedKey(null);
    setForm({ customer_name: "", customer_mobile: "", customer_email: "", pan_number: "" });
    setConsent(false);
    setError("");
    setLoading(true);
    const timer = window.setInterval(() => setNow(Date.now()), 30000);

    const loadPage = async () => {
      if (!validLeadType) {
        if (active) {
          setError("Invalid submission type.");
          setLoading(false);
        }
        return;
      }

      if (!user?.id) {
        if (active) {
          setError("Please login before submitting a lead.");
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError("");

      try {
        const { data: campaignData, error: campaignError } =
          await supabase
            .rpc("my_available_campaigns")
            .select(`
              id,
              title,
              provider,
              task_code,
              reward_amount,
              reward_type,
              level_bonus_enabled,
              external_link,
              status,
              visibility,
              start_date,
              end_date,
              terms_conditions,
              eligibility
            `)
            .eq("id", campaignId)
            .eq("status", "live")
                .abortSignal(controller.signal)
            .maybeSingle();

        if (campaignError) throw campaignError;

        if (!isCampaignAvailable(campaignData)) {
          throw new Error(
            "This campaign is unavailable or is no longer active."
          );
        }

        if (!active) return;

        setCampaign(campaignData);

        /* Prefill own details only for Earn Now */

        if (isSelf) {
          const { data: profileData, error: profileError } =
            await supabase
              .from("profiles")
              .select(`
                full_legal_name,
                verified_legal_name,
                mobile_number,
                email
              `)
              .eq("id", user.id)
              .abortSignal(controller.signal)
              .maybeSingle();

          if (!active) return;

          if (profileError) {
            console.warn("Profile prefill unavailable:", profileError.message);
          }

          const metadata = user.user_metadata || {};

          setForm({
            customer_name:
              profileData?.verified_legal_name ||
              profileData?.full_legal_name ||
              metadata.full_name ||
              metadata.name ||
              "",
            customer_mobile: profileData?.mobile_number || "",
            customer_email:
              profileData?.email ||
              user.email ||
              "",
            pan_number: "",
          });
        }
        if (active) {
          setLoadedKey(pageKey);
          setNow(Date.now());
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadPage();

    return () => {
      active = false;
      if (scope.current === pageKey) scope.current = null;
      controller.abort();
      window.clearInterval(timer);
    };
  }, [campaignId, leadType, user?.id]);

  /* =========================================
     INPUT HANDLER
  ========================================= */

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  /* =========================================
     FORM VALIDATION
  ========================================= */

  const validateForm = () => {
    const name = form.customer_name.trim();
    const mobile = normalizeMobile(form.customer_mobile);
    const email = form.customer_email.trim().toLowerCase();
    const pan = form.pan_number.trim().toUpperCase();

    if (name.length < 2) {
      return "Please enter a valid full name.";
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return "Please enter a valid 10-digit Indian mobile number.";
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return "Please enter a valid email address.";
    }

    if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
      return "Please enter a valid PAN number or leave it blank.";
    }

    if (!consent) {
      return "Please confirm that the submitted information is accurate and authorized.";
    }

    return "";
  };

  /* =========================================
     SUBMIT LEAD
  ========================================= */

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submissionLock.current) return;

    setError("");

    if (!user?.id) {
      setError("Please login before submitting a lead.");
      return;
    }

    if (campaign?.id !== campaignId || loadedKey !== pageKey || !isCampaignAvailable(campaign)) {
      setError("This campaign is no longer available.");
      return;
    }

    if (!validLeadType) {
      setError("Invalid submission type.");
      return;
    }

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    submissionLock.current = true;
    setSubmitting(true);

    try {
      const blocked=platformAccessMessage(await readPlatformAccess(supabase),"lead");
      if(scope.current!==pageKey)return;
      if(blocked)throw new Error(blocked);
      const { data: currentCampaign, error: availabilityError } = await supabase
        .rpc("my_available_campaigns")
        .select("id,status,visibility,start_date,end_date")
        .eq("id", campaignId)
        .eq("status", "live")
        .maybeSingle();
      if (scope.current !== pageKey) return;
      if (availabilityError) throw availabilityError;
      if (!isCampaignAvailable(currentCampaign)) {
        setCampaign(null);
        throw new Error("This campaign is no longer available.");
      }
      const payload = {
        campaign_id: campaign.id,
        customer_name: form.customer_name.trim(),
        customer_mobile: normalizeMobile(form.customer_mobile),
        customer_email: form.customer_email.trim().toLowerCase(),
        pan_number: form.pan_number.trim()
          ? form.pan_number.trim().toUpperCase()
          : null,
        lead_type: leadType,
      };

      /*
        IMPORTANT:
        lead_code, task_code, reward_amount,
        partner_user_id and status are generated/
        protected by database functions and triggers.
        Do not manually set them here.
      */

      const { data: newLead, error: insertError } = await supabase
        .from("lead_submissions")
        .insert(payload)
        .select("id")
        .single();

      if (insertError) throw insertError;

      if (!newLead?.id) {
        throw new Error("Lead was submitted, but its details could not be loaded.");
      }

      if (scope.current !== pageKey) return;
      navigate(`/app/leads/${newLead.id}`, {
        replace: true,
        state: {
          justSubmitted: true,
        },
      });
    } catch (err) {
      if (scope.current === pageKey) setError(getErrorMessage(err));
    } finally {
      submissionLock.current = false;
      if (scope.current !== null) setSubmitting(false);
    }
  };

  /* =========================================
     LOADING SCREEN
  ========================================= */

  if (loading || (campaign && loadedKey !== pageKey && !error)) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-green-400/20 bg-green-400/10">
          <Loader2 size={27} className="animate-spin text-green-400" />
        </div>

        <p className="font-bold text-white">Preparing submission form</p>

        <p className="mt-2 text-xs text-slate-500">
          Please wait while we load campaign details.
        </p>
      </div>
    );
  }

  /* =========================================
     INVALID / ERROR SCREEN
  ========================================= */

  if (campaign?.id !== campaignId || loadedKey !== pageKey || !validLeadType || !user?.id || !isCampaignAvailable(campaign, now)) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <div className="rounded-3xl border border-red-400/20 bg-[#0a1422] p-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-400/10">
            <AlertCircle size={27} className="text-red-400" />
          </div>

          <h2 className="text-xl font-black text-white">
            Unable to open form
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-400">
            {error || "Campaign or submission information is unavailable."}
          </p>

          <button
            onClick={() => navigate("/app/tasks")}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-green-400 px-5 py-3 text-sm font-extrabold text-slate-950"
          >
            <ArrowLeft size={16} />
            Back to Tasks
          </button>
        </div>
      </div>
    );
  }

  /* =========================================
     MAIN PAGE
  ========================================= */

  return (
    <div className="mx-auto max-w-3xl pb-8">
      {/* BACK BUTTON */}

      <button
        type="button"
        onClick={() => navigate(`/app/tasks/${campaign.id}`)}
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-400 transition hover:text-white"
      >
        <ArrowLeft size={17} />
        Back to Campaign
      </button>

      {/* PAGE HEADING */}

      <div className="mb-6">
        <div className="mb-3 flex items-center gap-2">
          <span className="rounded-full border border-green-400/20 bg-green-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-green-300">
            {isSelf ? "Self Submission" : "Customer Submission"}
          </span>

          <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
            <ShieldCheck size={12} />
            Secure Submission
          </span>
        </div>

        <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
          {isSelf ? "Earn Now" : "Share Your Customer"}
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          {isSelf
            ? "Submit your own details to participate in this campaign."
            : "Enter your customer's details with their permission to submit this lead."}
        </p>
      </div>

      {/* CAMPAIGN SUMMARY */}

      <div className="mb-6 overflow-hidden rounded-2xl border border-sky-300/15 bg-gradient-to-br from-[#102238] to-[#07111f]">
        <div className="p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-300/15 bg-sky-300/10">
              <BriefcaseBusiness size={20} className="text-sky-300" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Selected Campaign
              </p>

              <h2 className="mt-1 text-base font-extrabold text-white">
                {campaign.title}
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                {campaign.provider || "SPL LEADX Partner Campaign"}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                <IndianRupee size={13} />
                Campaign Reward
              </div>

              <p className="mt-1 text-lg font-black text-green-300">
                {formatCampaignReward(campaign.reward_amount, campaign.reward_type)}
                <span className="block mt-1 text-xs text-slate-400">{campaign.reward_type === "fixed" ? "Locked at submission; paid only after approval." : "Final reward determined at review."}</span>
              </p>
              <CampaignLevelQuote campaignId={campaign.id} enabled={campaign.level_bonus_enabled}/>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                <ClipboardList size={13} />
                Task ID
              </div>

              <p className="mt-2 break-all text-xs font-bold text-sky-300">
                {campaign.task_code || "Generated after loading"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* SUBMISSION FORM */}

      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-2xl border border-sky-300/15 bg-[#091523]"
      >
        <div className="border-b border-white/[0.06] p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-white">
            {isSelf ? "Your Information" : "Customer Information"}
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Fields marked with * are required.
          </p>

          {isSelf && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-sky-300/15 bg-sky-300/[0.06] p-3">
              <ShieldCheck
                size={16}
                className="mt-0.5 shrink-0 text-sky-300"
              />

              <p className="text-xs leading-5 text-slate-400">
                We have tried to prefill your details from your profile.
                Please verify them before submitting.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <FormField
            label="Full Name"
            icon={UserRound}
            value={form.customer_name}
            onChange={(event) =>
              updateField("customer_name", event.target.value)
            }
            placeholder="Enter full name"
            required
            autoComplete="name"
          />

          <FormField
            label="Mobile Number"
            icon={Phone}
            value={form.customer_mobile}
            onChange={(event) =>
              updateField("customer_mobile", event.target.value)
            }
            placeholder="Enter 10-digit mobile number"
            type="tel"
            required
            maxLength={15}
            autoComplete="tel"
          />

          <FormField
            label="Email Address"
            icon={Mail}
            value={form.customer_email}
            onChange={(event) =>
              updateField("customer_email", event.target.value)
            }
            placeholder="Enter email address"
            type="email"
            required
            autoComplete="email"
          />

          <FormField
            label="PAN Number (Optional)"
            icon={CreditCard}
            value={form.pan_number}
            onChange={(event) =>
              updateField(
                "pan_number",
                event.target.value.toUpperCase().replace(/\s/g, "")
              )
            }
            placeholder="ABCDE1234F"
            maxLength={10}
          />

          <p className="text-[11px] leading-5 text-slate-500">
            PAN is optional unless the campaign's eligibility or verification
            process requires it. Enter only accurate information.
          </p>
        </div>

        {/* CONSENT */}

        <div className="border-t border-white/[0.06] px-5 py-5 sm:px-6">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 accent-green-400"
            />

            <span className="text-xs leading-5 text-slate-400">
              I confirm that the information provided is accurate and that
              I have the necessary permission to submit these details.
            </span>
          </label>
        </div>

        {/* ERROR */}

        {error && (
          <div className="mx-5 mb-4 flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/10 p-3 sm:mx-6">
            <AlertCircle
              size={17}
              className="mt-0.5 shrink-0 text-red-400"
            />

            <p className="text-xs leading-5 text-red-300">{error}</p>
          </div>
        )}

        {/* SUBMIT BUTTON */}

        <div className="border-t border-white/[0.06] bg-black/10 p-5 sm:px-6">
          <button
            type="submit"
            disabled={submitting || !consent}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-green-400 to-emerald-300 px-5 py-4 text-sm font-black text-slate-950 shadow-lg shadow-green-500/10 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Submitting Lead...
              </>
            ) : (
              <>
                Submit Lead
                <ArrowRight size={18} />
              </>
            )}
          </button>

          <p className="mt-3 text-center text-[10px] leading-5 text-slate-500">
            Your submission will be sent for admin verification.
          </p>
        </div>
      </form>

      {/* CAMPAIGN TERMS */}

      {campaign.terms_conditions && (
        <div className="mt-5 rounded-2xl border border-white/[0.07] bg-[#091523] p-5">
          <h3 className="text-sm font-bold text-white">
            Campaign Terms
          </h3>

          <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-400">
            {campaign.terms_conditions}
          </p>
        </div>
      )}

      {safeCampaignUrl(campaign.external_link) && (
        <a
          href={safeCampaignUrl(campaign.external_link)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-sky-300/15 bg-sky-300/[0.05] px-4 py-3 text-xs font-bold text-sky-300 transition hover:bg-sky-300/10"
        >
          View Campaign Website
          <ExternalLink size={14} />
        </a>
      )}
    </div>
  );
}
