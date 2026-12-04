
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
  Zap,
  CheckCircle2,
} from "lucide-react";

const campaigns = [
  {
    id: "SLX001",
    title: "Savings Account Opening",
    provider: "Banking Partner",
    category: "Banking",
    reward: 250,
    description:
      "Open a savings account through the official partner process and complete the required verification.",
    eligibility: "New customers only. Valid mobile number and email required.",
    steps: [
      "Read the campaign terms.",
      "Open the official partner link.",
      "Complete the application using your details.",
      "Finish the required verification.",
    ],
    terms:
      "Reward is subject to partner verification and successful lead approval.",
    rejection:
      "Duplicate applications, incorrect details, incomplete verification or previously registered customers may be rejected.",
    isLive: false,
    isFeatured: true,
    isTopOffer: true,
    bannerUrl: "",
    logoUrl: "",
    applyUrl: "",
    duration: "10-15 minutes",
  },
  {
    id: "SLX002",
    title: "Credit Card Application",
    provider: "Financial Partner",
    category: "Credit Card",
    reward: 400,
    description:
      "Submit a credit card application through the official partner process.",
    eligibility: "Eligibility depends on the partner's rules.",
    steps: [
      "Check the eligibility requirements.",
      "Open the partner application page.",
      "Submit accurate information.",
      "Complete verification if required.",
    ],
    terms:
      "Reward is subject to successful application validation by the partner.",
    rejection:
      "Duplicate, incomplete or incorrect applications may be rejected.",
    isLive: false,
    isFeatured: false,
    isTopOffer: false,
    bannerUrl: "",
    logoUrl: "",
    applyUrl: "",
    duration: "10-20 minutes",
  },
  {
    id: "SLX003",
    title: "Digital Payment Account",
    provider: "Payment Partner",
    category: "Finance",
    reward: 150,
    description:
      "Complete the digital account registration process through the partner.",
    eligibility: "New users only. Partner eligibility rules apply.",
    steps: [
      "Read the offer details.",
      "Visit the partner website.",
      "Complete registration.",
      "Wait for partner verification.",
    ],
    terms: "Reward is subject to successful verification.",
    rejection: "Duplicate or invalid registrations may be rejected.",
    isLive: false,
    isFeatured: false,
    isTopOffer: false,
    bannerUrl: "",
    logoUrl: "",
    applyUrl: "",
    duration: "5-10 minutes",
  },
  {
    id: "SLX004",
    title: "Mobile Application Registration",
    provider: "Digital Partner",
    category: "Apps",
    reward: 100,
    description:
      "Register through the official partner link and complete the required activity.",
    eligibility: "Only eligible new users can participate.",
    steps: [
      "Review the campaign requirements.",
      "Open the official link.",
      "Complete registration.",
      "Follow the verification instructions.",
    ],
    terms: "Reward is subject to campaign approval.",
    rejection: "Invalid or duplicate registrations may be rejected.",
    isLive: false,
    isFeatured: false,
    isTopOffer: false,
    bannerUrl: "",
    logoUrl: "",
    applyUrl: "",
    duration: "5 minutes",
  },
];

const categories = [
  "All",
  "Banking",
  "Credit Card",
  "Finance",
  "Apps",
];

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

        <div className="mb-4 flex items-center justify-between">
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
          <h3 className="mb-2 font-bold text-white">About this offer</h3>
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
          <h3 className="mb-3 font-bold text-white">How to complete</h3>
          <div className="space-y-3">
            {campaign.steps.map((step, index) => (
              <div key={index} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-yellow-500/15 text-xs font-bold text-yellow-400">
                  {index + 1}
                </span>
                <p className="pt-1 text-sm text-gray-300">{step}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <h3 className="mb-2 font-bold text-white">Terms & Conditions</h3>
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
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedCampaign, setSelectedCampaign] = useState(null);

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
  }, [search, activeCategory]);

  const liveCount = campaigns.filter((item) => item.isLive).length;
  const featuredCount = campaigns.filter(
    (item) => item.isFeatured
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
          <h2 className="font-bold text-white">Available Campaigns</h2>
          <span className="text-xs text-gray-500">
            {filteredCampaigns.length} results
          </span>
        </div>

        {filteredCampaigns.length > 0 ? (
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
            <h3 className="font-bold text-white">No campaigns found</h3>
            <p className="mt-2 text-sm text-gray-500">
              Try another search or category.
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
