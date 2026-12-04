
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
} from "lucide-react";

const campaigns = [
  {
    id: "SLX001",
    title: "Savings Account Opening",
    provider: "Banking Partner",
    category: "Banking",
    reward: 150,
    description: "Complete an eligible savings account opening process.",
    status: "Available",
    featured: true,
    topOffer: true,
    icon: Landmark,
    color: "from-blue-500/20 to-cyan-500/5",
  },
  {
    id: "SLX002",
    title: "Credit Card Application",
    provider: "Financial Partner",
    category: "Credit Card",
    reward: 250,
    description: "Submit an eligible credit card application.",
    status: "Available",
    featured: true,
    topOffer: false,
    icon: CreditCard,
    color: "from-purple-500/20 to-blue-500/5",
  },
  {
    id: "SLX003",
    title: "Digital Banking Registration",
    provider: "Banking Partner",
    category: "Banking",
    reward: 100,
    description: "Complete the partner's eligible digital registration.",
    status: "Available",
    featured: false,
    topOffer: false,
    icon: Smartphone,
    color: "from-emerald-500/20 to-teal-500/5",
  },
  {
    id: "SLX004",
    title: "Financial Product Enquiry",
    provider: "Finance Partner",
    category: "Finance",
    reward: 120,
    description: "Submit a valid enquiry through the campaign process.",
    status: "Available",
    featured: false,
    topOffer: false,
    icon: BriefcaseBusiness,
    color: "from-amber-500/20 to-orange-500/5",
  },
];

const categories = [
  "All",
  "Banking",
  "Credit Card",
  "Finance",
];

function CampaignCard({ campaign, onDetails }) {
  const Icon = campaign.icon;

  return (
    <article className="group overflow-hidden rounded-3xl border border-white/10 bg-[#111a2b] transition duration-300 hover:-translate-y-1 hover:border-amber-400/30">
      <div className={`relative bg-gradient-to-br ${campaign.color} p-5`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/10">
            <Icon size={25} className="text-white" />
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {campaign.topOffer && (
              <span className="rounded-full border border-amber-300/30 bg-amber-300/15 px-3 py-1 text-[10px] font-bold text-amber-200">
                TOP OFFER
              </span>
            )}

            {campaign.featured && (
              <span className="rounded-full border border-blue-300/30 bg-blue-300/15 px-3 py-1 text-[10px] font-bold text-blue-200">
                FEATURED
              </span>
            )}
          </div>
        </div>

        <p className="mt-5 text-xs text-slate-300">
          {campaign.provider}
        </p>

        <h3 className="mt-1 text-lg font-bold text-white">
          {campaign.title}
        </h3>

        <p className="mt-2 min-h-10 text-xs leading-5 text-slate-300">
          {campaign.description}
        </p>
      </div>

      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-slate-500">
              Potential Reward
            </p>
            <p className="mt-1 text-2xl font-black text-amber-300">
              ₹{campaign.reward}
            </p>
          </div>

          <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-semibold text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {campaign.status}
          </span>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
          <span className="text-xs text-slate-500">
            {campaign.category}
          </span>

          <button
            type="button"
            onClick={() => onDetails(campaign)}
            className="flex items-center gap-1 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-yellow-300"
          >
            View Details
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </article>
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

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-10 text-white">
      <div className="relative overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-[#192e4c] via-[#172238] to-[#101323] p-6 sm:p-8">
        <div className="absolute -right-10 -top-10 h-52 w-52 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 text-blue-200">
            <BriefcaseBusiness size={19} />
            <span className="text-sm">Campaign Marketplace</span>
          </div>

          <h1 className="mt-3 text-3xl font-black sm:text-4xl">
            Explore Opportunities
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
            Discover available campaigns, check eligibility and
            explore potential rewards.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-300/10 px-3 py-2 text-xs text-blue-200">
            <ShieldCheck size={15} />
            Check campaign terms before applying
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5">
          <div className="flex items-center gap-2 text-slate-400">
            <BriefcaseBusiness size={18} />
            <span className="text-sm">Campaigns shown</span>
          </div>
          <p className="mt-3 text-3xl font-bold">
            {filteredCampaigns.length}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5">
          <div className="flex items-center gap-2 text-slate-400">
            <Gift size={18} />
            <span className="text-sm">Featured campaigns</span>
          </div>
          <p className="mt-3 text-3xl font-bold">
            {campaigns.filter((item) => item.featured).length}
          </p>
        </div>
      </div>

      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">
              Available Campaigns
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Find an opportunity that matches your eligibility
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Sparkles size={16} className="text-amber-300" />
            Latest opportunities
          </div>
        </div>

        <div className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search campaigns..."
            className="w-full rounded-xl border border-white/10 bg-white/[0.035] py-3 pl-11 pr-4 text-sm text-white outline-none transition focus:border-amber-400/40"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                category === item
                  ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                  : "border-white/10 text-slate-400 hover:bg-white/5"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {filteredCampaigns.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredCampaigns.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                onDetails={setSelectedCampaign}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
            <Filter className="mx-auto h-8 w-8 text-slate-500" />
            <p className="mt-3 font-semibold">No campaigns found</p>
            <p className="mt-1 text-sm text-slate-500">
              Try another search or category.
            </p>
          </div>
        )}
      </section>

      {selectedCampaign && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedCampaign(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="campaign-title"
            className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#111a2b] p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-amber-300">
                  CAMPAIGN DETAILS
                </p>

                <h2
                  id="campaign-title"
                  className="mt-2 text-xl font-bold"
                >
                  {selectedCampaign.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCampaign(null)}
                aria-label="Close details"
                className="rounded-xl border border-white/10 p-2 text-slate-400 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-5 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4">
              <p className="text-xs text-slate-400">
                Potential reward
              </p>
              <p className="mt-1 text-3xl font-black text-amber-300">
                ₹{selectedCampaign.reward}
              </p>
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <p className="text-slate-300">
                <span className="text-slate-500">Provider:</span>{" "}
                {selectedCampaign.provider}
              </p>

              <p className="text-slate-300">
                <span className="text-slate-500">Category:</span>{" "}
                {selectedCampaign.category}
              </p>

              <p className="leading-6 text-slate-300">
                {selectedCampaign.description}
              </p>
            </div>

            <div className="mt-5 flex items-start gap-2 rounded-xl border border-blue-400/15 bg-blue-400/[0.05] p-3 text-xs leading-5 text-slate-400">
              <Clock size={16} className="mt-0.5 shrink-0 text-blue-300" />
              Actual eligibility, terms, verification and reward
              will be provided by the live campaign configuration.
            </div>

            <button
              type="button"
              disabled
              className="mt-6 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-bold text-slate-950 opacity-60"
            >
              Apply Now — Coming Soon
              <Star size={17} />
            </button>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.04] p-5">
        <p className="text-sm font-semibold text-amber-200">
          Important Campaign Notice
        </p>

        <p className="mt-2 text-xs leading-6 text-slate-400">
          Campaign cards currently contain preview information only.
          Actual offers, eligibility, reward amounts and application
          links must be configured and verified by the administrator
          before users can apply.
        </p>
      </div>
    </div>
  );
}
