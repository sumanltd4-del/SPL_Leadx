
import React, { useMemo, useState } from "react";
import {
  Search,
  BriefcaseBusiness,
  Clock3,
  CheckCircle2,
  XCircle,
  FileText,
  CalendarDays,
  IndianRupee,
  Filter,
  RefreshCw,
} from "lucide-react";

const sampleLeads = [
  {
    id: "SPL-LEAD-001",
    campaign: "Bank Account Opening",
    provider: "Banking Partner",
    submitted: "Sample date",
    reward: 150,
    status: "In Progress",
    description: "Your submitted lead is awaiting verification.",
  },
  {
    id: "SPL-LEAD-002",
    campaign: "Credit Card Application",
    provider: "Financial Partner",
    submitted: "Sample date",
    reward: 250,
    status: "Successful",
    description: "Lead verification completed successfully.",
  },
  {
    id: "SPL-LEAD-003",
    campaign: "Demat Account",
    provider: "Investment Partner",
    submitted: "Sample date",
    reward: 100,
    status: "Rejected",
    description: "This sample lead was not approved.",
  },
];

const filters = ["All", "In Progress", "Successful", "Rejected"];

const statusStyles = {
  "In Progress": {
    icon: Clock3,
    text: "text-amber-300",
    bg: "bg-amber-400/10",
    border: "border-amber-400/20",
  },
  Successful: {
    icon: CheckCircle2,
    text: "text-emerald-300",
    bg: "bg-emerald-400/10",
    border: "border-emerald-400/20",
  },
  Rejected: {
    icon: XCircle,
    text: "text-red-300",
    bg: "bg-red-400/10",
    border: "border-red-400/20",
  },
};

function StatusBadge({ status }) {
  const style = statusStyles[status] || statusStyles["In Progress"];
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${style.text} ${style.bg} ${style.border}`}
    >
      <Icon size={13} />
      {status}
    </span>
  );
}

export default function MyLeadsPage() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedLead, setSelectedLead] = useState(null);

  const filteredLeads = useMemo(() => {
    return sampleLeads.filter((lead) => {
      const matchesFilter =
        activeFilter === "All" || lead.status === activeFilter;

      const query = search.toLowerCase();

      const matchesSearch =
        lead.campaign.toLowerCase().includes(query) ||
        lead.id.toLowerCase().includes(query) ||
        lead.provider.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [activeFilter, search]);

  const counts = {
    total: sampleLeads.length,
    progress: sampleLeads.filter((lead) => lead.status === "In Progress").length,
    successful: sampleLeads.filter((lead) => lead.status === "Successful").length,
    rejected: sampleLeads.filter((lead) => lead.status === "Rejected").length,
  };

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#17233d] to-[#101827] p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-400/10 text-blue-300">
            <BriefcaseBusiness size={22} />
          </div>

          <h1 className="text-2xl font-bold text-white">My Leads</h1>

          <p className="mt-2 max-w-lg text-sm leading-6 text-slate-400">
            Track your submitted leads and check their verification status
            from one place.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Total Leads",
            value: counts.total,
            icon: FileText,
            color: "text-blue-300",
          },
          {
            label: "In Progress",
            value: counts.progress,
            icon: Clock3,
            color: "text-amber-300",
          },
          {
            label: "Successful",
            value: counts.successful,
            icon: CheckCircle2,
            color: "text-emerald-300",
          },
          {
            label: "Rejected",
            value: counts.rejected,
            icon: XCircle,
            color: "text-red-300",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-white/10 bg-[#111c30] p-4"
            >
              <Icon size={20} className={item.color} />
              <p className="mt-3 text-2xl font-bold text-white">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{item.label}</p>
            </div>
          );
        })}
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search campaign or lead ID..."
              className="w-full rounded-xl border border-white/10 bg-[#111c30] py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400/40"
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Filter size={16} />
            Filter leads
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                activeFilter === filter
                  ? "border-amber-400/30 bg-amber-400/10 text-amber-300"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {filteredLeads.length > 0 ? (
            filteredLeads.map((lead) => (
              <article
                key={lead.id}
                className="rounded-2xl border border-white/10 bg-[#111c30] p-4 transition hover:border-white/20 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-400/10 text-blue-300">
                      <BriefcaseBusiness size={20} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-semibold text-white">
                        {lead.campaign}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {lead.provider}
                      </p>
                    </div>
                  </div>

                  <StatusBadge status={lead.status} />
                </div>

                <div className="my-4 grid grid-cols-2 gap-3 border-y border-white/5 py-3">
                  <div>
                    <p className="text-[11px] text-slate-500">Lead ID</p>
                    <p className="mt-1 text-xs font-semibold text-slate-300">
                      {lead.id}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-slate-500">Reward</p>
                    <p className="mt-1 flex items-center gap-1 text-sm font-bold text-emerald-300">
                      <IndianRupee size={14} />
                      {lead.reward}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-xs text-slate-500">
                    <CalendarDays size={14} />
                    {lead.submitted}
                  </span>

                  <button
                    onClick={() => setSelectedLead(lead)}
                    className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-amber-400/30 hover:text-amber-300"
                  >
                    View Details
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 bg-[#111c30] px-5 py-12 text-center">
              <FileText size={30} className="mx-auto text-slate-600" />
              <h3 className="mt-3 font-semibold text-white">No leads found</h3>
              <p className="mt-1 text-xs text-slate-500">
                Try another search or status filter.
              </p>
              <button
                onClick={() => {
                  setSearch("");
                  setActiveFilter("All");
                }}
                className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-amber-300"
              >
                <RefreshCw size={13} />
                Reset filters
              </button>
            </div>
          )}
        </div>
      </section>

      {selectedLead && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center"
          onClick={() => setSelectedLead(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111c30] p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Lead Details</h2>
              <button
                onClick={() => setSelectedLead(null)}
                className="rounded-lg px-3 py-1 text-slate-400 hover:bg-white/5"
              >
                Close
              </button>
            </div>

            <h3 className="font-semibold text-white">
              {selectedLead.campaign}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              {selectedLead.provider}
            </p>

            <div className="my-5 space-y-4 rounded-xl border border-white/5 bg-white/[0.03] p-4">
              <div className="flex justify-between gap-3">
                <span className="text-xs text-slate-500">Lead ID</span>
                <span className="text-xs font-semibold text-white">
                  {selectedLead.id}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-xs text-slate-500">Status</span>
                <StatusBadge status={selectedLead.status} />
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-xs text-slate-500">Reward</span>
                <span className="text-sm font-bold text-emerald-300">
                  ₹{selectedLead.reward}
                </span>
              </div>
            </div>

            <p className="text-sm leading-6 text-slate-400">
              {selectedLead.description}
            </p>

            <p className="mt-4 rounded-xl border border-amber-400/10 bg-amber-400/5 p-3 text-xs leading-5 text-amber-200/80">
              This is sample preview information. Actual lead details and
              verification updates will be connected to the secure backend.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
