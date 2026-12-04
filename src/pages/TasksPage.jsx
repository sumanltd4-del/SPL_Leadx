
import React, { useMemo, useState } from "react";
import {
  Search,
  Filter,
  BriefcaseBusiness,
  CreditCard,
  Landmark,
  Smartphone,
  Gift,
  Star,
  Clock,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  X,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ArrowLeft,
  Zap,
} from "lucide-react";

// Campaign data structure.
// Replace preview data with admin-configured campaign data later.
const campaigns = [
  {
    id: "SLX001",
    title: "Savings Account Opening",
    provider: "Banking Partner",
    category: "Banking",
    reward: 150,
    description: "Complete an eligible savings account opening process.",
    status: "Available",
    isLive: false,
    featured: true,
    topOffer: true,
    logoUrl: "",
    bannerUrl: "",
    icon: Landmark,
    eligibility: [
      "Applicant must meet the partner bank's age requirements.",
      "Applicant must provide valid personal details.",
      "Only eligible and verified applications will qualify.",
    ],
    steps: [
      "Read the campaign terms carefully.",
      "Open the official partner application link.",
      "Complete the required account opening process.",
      "Submit your lead details through SPL LEADX.",
      "Wait for partner verification.",
    ],
    terms: [
      "Only genuine and eligible applications are accepted.",
      "Duplicate or incomplete applications may be rejected.",
      "Reward is subject to successful partner verification.",
    ],
    rejectionRules: [
      "Incorrect or fake customer information.",
      "Duplicate applications.",
      "Incomplete application process.",
      "Application rejected by the partner.",
    ],
    applyUrl: "",
  },
  {
    id: "SLX002",
    title: "Credit Card Application",
    provider: "Financial Partner",
    category: "Credit Card",
    reward: 250,
    description: "Submit an eligible credit card application.",
    status: "Available",
    isLive: false,
    featured: true,
    topOffer: false,
    logoUrl: "",
    bannerUrl: "",
    icon: CreditCard,
    eligibility: [
      "Applicant must meet the issuer's eligibility criteria.",
      "Valid mobile number and personal details are required.",
      "Final approval depends on the card issuer.",
    ],
    steps: [
      "Review all campaign terms.",
      "Visit the official application link.",
      "Complete the credit card application.",
      "Submit the required lead information.",
      "Wait for verification by the partner.",
    ],
    terms: [
      "Application submission does not guarantee card approval.",
      "Reward is subject to partner verification.",
      "Only eligible applications qualify.",
    ],
    rejectionRules: [
      "Duplicate applications.",
      "Incorrect applicant details.",
      "Incomplete application.",
      "Application rejected by the issuer.",
    ],
    applyUrl: "",
  },
  {
    id: "SLX003",
    title: "Digital Banking Registration",
    provider: "Banking Partner",
    category: "Banking",
    reward: 100,
    description: "Complete the partner's eligible digital registration.",
    status: "Available",
    isLive: false,
    featured: false,
    topOffer: false,
    logoUrl: "",
    bannerUrl: "",
    icon: Smartphone,
    eligibility: [
      "Applicant must use valid personal information.",
      "Registration must be completed through the official partner process.",
    ],
    steps: [
      "Read the offer conditions.",
      "Open the partner registration link.",
      "Complete the registration process.",
      "Submit the lead for verification.",
    ],
    terms: [
      "Only valid registrations are eligible.",
      "Duplicate registrations are not accepted.",
      "Reward depends on successful verification.",
    ],
    rejectionRules: [
      "Invalid personal information.",
      "Duplicate registration.",
      "Incomplete registration.",
    ],
    applyUrl: "",
  },
  {
    id: "SLX004",
    title: "Financial Product Enquiry",
    provider: "Finance Partner",
    category: "Finance",
    reward: 120,
    description: "Submit a valid enquiry through the campaign process.",
    status: "Available",
    isLive: false,
    featured: false,
    topOffer: false,
    logoUrl: "",
    bannerUrl: "",
    icon: BriefcaseBusiness,
    eligibility: [
      "Customer must provide genuine contact information.",
      "Enquiry must match the campaign requirements.",
    ],
    steps: [
      "Check the campaign conditions.",
      "Open the official partner enquiry page.",
      "Submit the required enquiry.",
      "Complete lead submission on SPL LEADX.",
    ],
    terms: [
      "Only genuine enquiries are eligible.",
      "Partner verification is required.",
      "Reward is not guaranteed for incomplete enquiries.",
    ],
    rejectionRules: [
      "Fake or unreachable contact details.",
      "Duplicate enquiries.",
      "Incomplete information.",
    ],
    applyUrl: "",
  },
];

const categories = ["All", "Banking", "Credit Card", "Finance"];

function LiveBadge({ isLive }) {
  return isLive ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-400/40 bg-red-500/15 px-3 py-1.5 text-[10px] font-black tracking-wider text-red-300 shadow-[0_0_18px_rgba(239,68,68,0.16)]">
      <span className="h-2 w-2 animate-pulse rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.9)]" />
      LIVE
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-amber-200">
      PREVIEW
    </span>
  );
}

function CampaignCard({ campaign, onDetails }) {
  const Icon = campaign.icon;

  return (
    <article className="group relative overflow-hidden rounded-[26px] border border-white/[0.09] bg-[#101010] shadow-[0_12px_40px_rgba(0,0,0,0.25)] transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/35 hover:shadow-[0_15px_45px_rgba(212,175,55,0.09)]">
      {/* Banner */}
      <div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#3a2b0c] via-[#17140c] to-[#080808]">
        {campaign.bannerUrl ? (
          <img
            src={campaign.bannerUrl}
            alt={`${campaign.title} banner`}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <>
            <div className="absolute -right-8 -top-16 h-48 w-48 rounded-full bg-amber-400/15 blur-3xl" />
            <div className="absolute -bottom-16 left-10 h-40 w-40 rounded-full bg-yellow-600/10 blur-3xl" />
            <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_20%,rgba(255,255,255,0.06)_50%,transparent_80%)]" />
            <div className="absolute bottom-4 left-5 flex items-center gap-2 text-amber-200/80">
              <Sparkles size={14} />
              <span className="text-[10px] font-bold tracking-[0.25em]">
                SPL LEADX CAMPAIGN
              </span>
            </div>
          </>
        )}

        <div className="absolute left-4 top-4">
          <LiveBadge isLive={campaign.isLive} />
        </div>

        <div className="absolute right-4 top-4 flex flex-wrap justify-end gap-2">
          {campaign.topOffer && (
            <span className="rounded-full border border-amber-300/40 bg-black/65 px-3 py-1.5 text-[9px] font-black tracking-wider text-amber-200 backdrop-blur-md">
              TOP OFFER
            </span>
          )}
          {campaign.featured && (
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[9px] font-black tracking-wider text-white backdrop-blur-md">
              FEATURED
            </span>
          )}
        </div>
      </div>

      <div className="relative px-5 pb-5">
        {/* Partner logo */}
        <div className="-mt-8 flex items-end justify-between">
          <div className="flex h-[62px] w-[62px] items-center justify-center overflow-hidden rounded-2xl border border-amber-300/30 bg-[#171717] shadow-xl">
            {campaign.logoUrl ? (
              <img
                src={campaign.logoUrl}
                alt={`${campaign.provider} logo`}
                className="h-full w-full object-contain p-2"
              />
            ) : (
              <Icon size={27} className="text-amber-300" />
            )}
          </div>
          <span className="mb-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-semibold text-slate-400">
            {campaign.category}
          </span>
        </div>

        <p className="mt-4 text-[11px] font-semibold tracking-wide text-amber-300/80">
          {campaign.provider}
        </p>

        <h3 className="mt-1 text-lg font-extrabold leading-snug text-white">
          {campaign.title}
        </h3>

        <p className="mt-2 min-h-[42px] text-xs leading-5 text-slate-400">
          {campaign.description}
        </p>

        <div className="mt-5 flex items-center justify-between rounded-2xl border border-amber-400/15 bg-gradient-to-r from-amber-400/[0.09] to-transparent p-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
              Potential Reward
            </p>
            <p className="mt-1 text-2xl font-black text-amber-300">
              ₹{campaign.reward}
            </p>
          </div>
          <Gift size={24} className="text-amber-300/70" />
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[10px] text-slate-500">
            <ShieldCheck size={13} className="text-emerald-400" />
            {campaign.isLive ? "Live campaign" : "Not activated"}
          </span>

          <button
            type="button"
            onClick={() => onDetails(campaign)}
            className="flex items-center gap-2 rounded-xl border border-amber-300/30 bg-gradient-to-r from-amber-300 to-yellow-500 px-4 py-2.5 text-xs font-extrabold text-black shadow-lg shadow-amber-500/10 transition hover:brightness-110"
          >
            View Details
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

function DetailRow({ title, items }) {
  return (
    <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
        <CheckCircle2 size={16} className="text-amber-300" />
        {title}
      </h3>
      <ul className="space-y-2.5">
        {items?.map((item, index) => (
          <li key={index} className="flex gap-2 text-xs leading-5 text-slate-400">
            <span className="mt-1 text-amber-300">•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CampaignDetails({ campaign, onClose }) {
  const Icon = campaign.icon;
  const canApply =
    campaign.isLive === true &&
    Boolean(campaign.applyUrl);

  const handleApply = () => {
    if (!canApply) return;
    window.open(campaign.applyUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      className="fixed inset-0 z-[100] overflow-y-auto bg-black/85 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <div className="flex min-h-full items-center justify-center py-5">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="campaign-detail-title"
          className="w-full max-w-2xl overflow-hidden rounded-[28px] border border-amber-300/20 bg-[#0d0d0d] shadow-[0_25px_100px_rgba(0,0,0,0.7)]"
          onClick={(event) => event.stopPropagation()}
        >
          {/* Detail banner */}
          <div className="relative h-44 overflow-hidden bg-gradient-to-br from-[#46340d] via-[#19150c] to-black">
            {campaign.bannerUrl ? (
              <img
                src={campaign.bannerUrl}
                alt={`${campaign.title} banner`}
                className="h-full w-full object-cover"
              />
            ) : (
              <>
                <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl" />
                <div className="absolute bottom-4 left-6 text-amber-200/70">
                  <Sparkles size={24} />
                </div>
              </>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d0d] via-black/15 to-black/20" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="absolute right-4 top-4 rounded-xl border border-white/15 bg-black/50 p-2 text-white backdrop-blur-md transition hover:bg-white/10"
            >
              <X size={19} />
            </button>

            <div className="absolute bottom-4 left-5 flex items-center gap-2">
              <LiveBadge isLive={campaign.isLive} />
              {campaign.topOffer && (
                <span className="rounded-full bg-amber-300 px-3 py-1.5 text-[9px] font-black text-black">
                  TOP OFFER
                </span>
              )}
            </div>
          </div>

          <div className="space-y-5 p-5 sm:p-7">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-300/25 bg-[#1a1a1a]">
                {campaign.logoUrl ? (
                  <img
                    src={campaign.logoUrl}
                    alt={`${campaign.provider} logo`}
                    className="h-full w-full object-contain p-2"
                  />
                ) : (
                  <Icon size={25} className="text-amber-300" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold text-amber-300">
                  {campaign.provider} · {campaign.category}
                </p>
                <h2
                  id="campaign-detail-title"
                  className="mt-1 text-xl font-black text-white sm:text-2xl"
                >
                  {campaign.title}
                </h2>
                <p className="mt-2 text-xs leading-5 text-slate-400">
                  {campaign.description}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-300/20 bg-gradient-to-r from-amber-300/10 to-transparent p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Potential Reward
              </p>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-3xl font-black text-amber-300">
                  ₹{campaign.reward}
                </p>
                <Gift size={27} className="text-amber-300" />
              </div>
            </div>

            <DetailRow title="Eligibility Requirements" items={campaign.eligibility} />
            <DetailRow title="How to Complete This Offer" items={campaign.steps} />
            <DetailRow title="Terms & Conditions" items={campaign.terms} />
            <DetailRow title="Rejection Rules" items={campaign.rejectionRules} />

            <div className="flex items-start gap-3 rounded-2xl border border-blue-400/15 bg-blue-400/[0.05] p-4">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-blue-300" />
              <div>
                <p className="text-xs font-bold text-blue-200">
                  Important Information
                </p>
                <p className="mt-1 text-[11px] leading-5 text-slate-400">
                  Never share your OTP, UPI PIN, ATM PIN or banking
                  password with anyone. Reward eligibility depends on
                  the official campaign terms and partner verification.
                </p>
              </div>
            </div>

            {!campaign.isLive && (
              <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3 text-center text-xs text-amber-200">
                This campaign is currently a preview and has not been
                activated by the administrator.
              </div>
            )}

            <button
              type="button"
              disabled={!canApply}
              onClick={handleApply}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-500 px-5 py-3.5 text-sm font-black text-black shadow-lg shadow-amber-500/10 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {canApply ? "Apply Now" : "Apply Now — Not Available"}
              {canApply ? <ExternalLink size={17} /> : <Clock size={17} />}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl border border-white/10 py-3 text-xs font-semibold text-slate-400 transition hover:bg-white/[0.04] hover:text-white"
            >
              <span className="inline-flex items-center gap-2">
                <ArrowLeft size={14} />
                Back to Campaigns
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TasksPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((campaign) => {
      const matchesCategory =
        category === "All" || campaign.category === category;

      const term = search.trim().toLowerCase();

      const matchesSearch =
        !term ||
        campaign.title.toLowerCase().includes(term) ||
        campaign.provider.toLowerCase().includes(term) ||
        campaign.category.toLowerCase().includes(term);

      return matchesCategory && matchesSearch;
    });
  }, [search, category]);

  const featuredCount = campaigns.filter(
    (campaign) => campaign.featured
  ).length;

  const liveCount = campaigns.filter(
    (campaign) => campaign.isLive
  ).length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-10 text-white">
      {/* Premium Hero */}
      <section className="relative overflow-hidden rounded-[28px] border border-amber-300/15 bg-gradient-to-br from-[#29200d] via-[#14120d] to-[#080808] p-6 shadow-[0_15px_50px_rgba(0,0,0,0.3)] sm:p-8">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="absolute -bottom-20 left-1/3 h-52 w-52 rounded-full bg-yellow-600/[0.07] blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 text-amber-300">
            <BriefcaseBusiness size={18} />
            <span className="text-xs font-bold uppercase tracking-[0.2em]">
              Campaign Marketplace
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">
            Explore <span className="text-amber-300">Opportunities</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
            Discover campaigns, review eligibility and explore
            potential rewards from our partner opportunities.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/[0.08] px-4 py-2.5 text-[11px] font-medium text-amber-100">
            <ShieldCheck size={15} />
            Check campaign terms before applying
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bord
