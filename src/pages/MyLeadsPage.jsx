
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  Sparkles,
  X,
  AlertCircle,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

const filters = ["All", "In Progress", "Successful", "Rejected"];

const statusStyles = {
  "In Progress": {
    icon: Clock3,
    text: "text-amber-300",
    bg: "bg-amber-400/15",
    border: "border-amber-300/30",
  },
  Successful: {
    icon: CheckCircle2,
    text: "text-emerald-300",
    bg: "bg-emerald-400/15",
    border: "border-emerald-300/30",
  },
  Rejected: {
    icon: XCircle,
    text: "text-red-300",
    bg: "bg-red-400/15",
    border: "border-red-300/30",
  },
};

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
};

function mapLeadStatus(status) {
  switch ((status || "").toLowerCase()) {
    case "approved":
      return "Successful";

    case "rejected":
      return "Rejected";

    case "pending":
    case "in_progress":
    default:
      return "In Progress";
  }
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getLeadDescription(lead) {
  if (lead.admin_note?.trim()) {
    return lead.admin_note;
  }

  switch (lead.status) {
    case "Successful":
      return "Your lead has been approved successfully.";

    case "Rejected":
      return "Your lead was not approved. Contact support if you need clarification.";

    default:
      return "Your submitted lead is awaiting verification. Please check again later.";
  }
}

function StatusBadge({ status }) {
  const style = statusStyles[status] || statusStyles["In Progress"];
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${style.text} ${style.bg} ${style.border}`}
    >
      <Icon size={12} />
      {status}
    </span>
  );
}

export default function MyLeadsPage() {
  const { user } = useAuth();

  const [leads, setLeads] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedLead, setSelectedLead] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchLeads = useCallback(async (isRefresh = false) => {
    if (!user?.id) {
      setLeads([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("lead_submissions")
        .select(`
          id,
          campaign_id,
          status,
          admin_note,
          created_at,
          campaigns (
            title,
            provider,
            reward_amount
          )
        `)
        .eq("partner_user_id", user.id)
        .order("created_at", { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      const formattedLeads = (data || []).map((item) => {
        const campaign = Array.isArray(item.campaigns)
          ? item.campaigns[0]
          : item.campaigns;

        const mappedStatus = mapLeadStatus(item.status);

        return {
          id: item.id,
          displayId: item.id
            ? `SPL-${item.id.slice(0, 8).toUpperCase()}`
            : "Unavailable",
          campaign: campaign?.title || "Campaign unavailable",
          provider: campaign?.provider || "Partner unavailable",
          reward: Number(campaign?.reward_amount) || 0,
          status: mappedStatus,
          submitted: formatDate(item.created_at),
          admin_note: item.admin_note || "",
          description: getLeadDescription({
            status: mappedStatus,
            admin_note: item.admin_note,
          }),
        };
      });

      setLeads(formattedLeads);

      setSelectedLead((current) => {
        if (!current) return null;

        return (
          formattedLeads.find((lead) => lead.id === current.id) || null
        );
      });
    } catch (err) {
      console.error("My Leads fetch error:", err);
      setError(
        err?.message || "Unable to load your leads. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const filteredLeads = useMemo(() => {
    const query = search.toLowerCase().trim();

    return leads.filter((lead) => {
      const matchesFilter =
        activeFilter === "All" || lead.status === activeFilter;

      const matchesSearch =
        !query ||
        lead.campaign.toLowerCase().includes(query) ||
        lead.id.toLowerCase().includes(query) ||
        lead.displayId.toLowerCase().includes(query) ||
        lead.provider.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [leads, activeFilter, search]);

  const counts = useMemo(() => ({
    total: leads.length,
    progress: leads.filter((lead) => lead.status === "In Progress").length,
    successful: leads.filter((lead) => lead.status === "Successful").length,
    rejected: leads.filter((lead) => lead.status === "Rejected").length,
  }), [leads]);

  const statCards = [
    {
      label: "Total Leads",
      value: counts.total,
      icon: FileText,
      theme:
        "border-sky-400/25 bg-gradient-to-br from-[#0c2342] via-[#071529] to-[#050c18]",
      iconBox: "border-sky-300/25 bg-sky-400/15 text-sky-300",
    },
    {
      label: "In Progress",
      value: counts.progress,
      icon: Clock3,
      theme:
        "border-amber-400/25 bg-gradient-to-br from-[#2b1e09] via-[#171309] to-[#080c14]",
      iconBox: "border-amber-300/25 bg-amber-400/15 text-amber-300",
    },
    {
      label: "Successful",
      value: counts.successful,
      icon: CheckCircle2,
      theme:
        "border-emerald-400/25 bg-gradient-to-br from-[#092b27] via-[#071929] to-[#050e1c]",
      iconBox: "border-emerald-300/25 bg-emerald-400/15 text-emerald-300",
    },
    {
      label: "Rejected",
      value: counts.rejected,
      icon: XCircle,
      theme:
        "border-red-400/20 bg-gradient-to-br from-[#2b0d14] via-[#160b14] to-[#080a14]",
      iconBox: "border-red-300/25 bg-red-400/15 text-red-300",
    },
  ];

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-5xl space-y-5 pb-20 text-white"
    >
      {/* Hero Header */}
      <motion.section
        variants={itemFadeUp}
        className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#092b28] via-[#081933] to-[#040b17] p-4 shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:p-6"
      >
        <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-emerald-400/15 blur-2xl" />

        <div className="relative z-10 flex items-start justify-between gap-3">
          <div>
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-0.5">
              <Sparkles size={12} className="text-amber-300" />
              <span className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-amber-200">
                SPL LEADX TRACKER
              </span>
            </div>

            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              My <span className="text-green-400">Leads</span>
            </h1>

            <p className="mt-1 max-w-lg text-xs leading-relaxed text-slate-300/80 sm:text-sm">
              Track your submitted leads and check their verification status from one place.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchLeads(true)}
              disabled={refreshing || loading}
              aria-label="Refresh leads"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-400/10 text-sky-300 transition hover:bg-sky-400/20 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-300/30 bg-emerald-400/15 text-emerald-300">
              <BriefcaseBusiness size={20} />
            </div>
          </div>
        </div>
      </motion.section>

      {/* Stats Grid */}
      <motion.section
        variants={itemFadeUp}
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5"
      >
        {statCards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className={`rounded-2xl border p-3.5 transition duration-200 hover:-translate-y-0.5 sm:p-4 ${item.theme}`}
            >
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl border ${item.iconBox}`}
              >
                <Icon size={16} />
              </div>

              <p className="mt-3 text-xl font-black tracking-tight text-white sm:text-2xl">
                {loading ? "—" : item.value}
              </p>

              <p className="mt-0.5 text-[11px] font-semibold text-slate-300/80">
                {item.label}
              </p>
            </div>
          );
        })}
      </motion.section>

      {/* Search and Filters */}
      <motion.section variants={itemFadeUp} className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="spl-panel flex flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3">
            <Search size={16} className="shrink-0 text-slate-400" />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search campaign or lead ID..."
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500 sm:text-sm"
            />
          </div>

          <div className="hidden items-center gap-1.5 rounded-xl border border-sky-300/15 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-slate-300 sm:flex">
            <Filter size={15} className="text-emerald-300" />
            <span>Filter leads</span>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                activeFilter === filter
                  ? "border border-amber-300/50 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 shadow-[0_0_14px_rgba(245,196,81,0.28)]"
                  : "border border-sky-300/15 bg-[#081526] text-slate-300 hover:border-emerald-300/30 hover:text-white"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Error State */}
        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-red-400/25 bg-red-400/10 p-3.5">
            <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-300" />

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-red-200">
                Unable to load leads
              </p>
              <p className="mt-1 break-words text-[11px] text-red-200/75">
                {error}
              </p>

              <button
                type="button"
                onClick={() => fetchLeads()}
                className="mt-2 text-xs font-bold text-emerald-300"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="spl-panel rounded-3xl px-5 py-12 text-center">
            <RefreshCw size={25} className="mx-auto animate-spin text-emerald-300" />
            <p className="mt-3 text-xs font-semibold text-slate-300">
              Loading your leads...
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLeads.length > 0 ? (
              filteredLeads.map((lead) => (
                <motion.article
                  key={lead.id}
                  layout
                  whileTap={{ scale: 0.99 }}
                  className="spl-panel rounded-3xl p-4 transition duration-200 hover:border-emerald-300/35 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-sky-300/25 bg-sky-400/10 text-sky-300">
                        <BriefcaseBusiness size={18} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-extrabold text-white sm:text-base">
                          {lead.campaign}
                        </h3>

                        <p className="truncate text-xs text-slate-400">
                          {lead.provider}
                        </p>
                      </div>
                    </div>

                    <StatusBadge status={lead.status} />
                  </div>

                  <div className="my-3.5 grid grid-cols-2 gap-3 rounded-2xl border border-sky-300/10 bg-black/25 p-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Lead ID
                      </p>

                      <p
                        title={lead.id}
                        className="mt-1 truncate text-xs font-bold text-slate-200"
                      >
                        {lead.displayId}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Reward
                      </p>

                      <p className="mt-1 flex items-center gap-0.5 text-sm font-black text-emerald-300">
                        <IndianRupee size={13} />
                        {lead.reward.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 text-xs text-slate-400">
                      <CalendarDays size={13} className="text-sky-300" />
                      {lead.submitted}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedLead(lead)}
                      className="spl-cta-ghost rounded-xl px-3.5 py-2 text-xs"
                    >
                      View Details
                    </button>
                  </div>
                </motion.article>
              ))
            ) : (
              <div className="spl-panel rounded-3xl border-dashed px-5 py-11 text-center">
                <FileText size={28} className="mx-auto text-slate-500" />

                <h3 className="mt-3 text-sm font-bold text-white">
                  {leads.length === 0
                    ? "No leads submitted yet"
                    : "No leads found"}
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  {leads.length === 0
                    ? "Your submitted campaign leads will appear here."
                    : "Try another search or status filter."}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setActiveFilter("All");
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-300 hover:text-emerald-200"
                >
                  <RefreshCw size={13} />
                  Reset filters
                </button>
              </div>
            )}
          </div>
        )}
      </motion.section>

      {/* Lead Details Modal */}
      <AnimatePresence>
        {selectedLead && (
          <motion.div
            key="lead-details-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => setSelectedLead(null)}
          >
            <motion.div
              key="lead-details-sheet"
              initial={{ y: "100%", opacity: 0.9 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0.9 }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="w-full max-w-md rounded-t-3xl border border-sky-300/20 bg-gradient-to-b from-[#0b1b30] to-[#050c17] p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-white shadow-2xl sm:rounded-3xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15 sm:hidden" />

              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-black text-white">
                  Lead Details
                </h2>

                <button
                  type="button"
                  onClick={() => setSelectedLead(null)}
                  className="rounded-full border border-white/10 bg-white/10 p-2 text-slate-300 transition hover:bg-white/15"
                  aria-label="Close lead details"
                >
                  <X size={15} />
                </button>
              </div>

              <h3 className="text-base font-extrabold text-white">
                {selectedLead.campaign}
              </h3>

              <p className="mt-0.5 text-xs text-slate-400">
                {selectedLead.provider}
              </p>

              <div className="my-4 space-y-3 rounded-2xl border border-sky-300/15 bg-black/35 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">Lead ID</span>

                  <span
                    title={selectedLead.id}
                    className="max-w-[65%] break-all text-right text-xs font-bold text-white"
                  >
                    {selectedLead.id}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">Submitted</span>

                  <span className="text-xs font-bold text-white">
                    {selectedLead.submitted}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">Status</span>
                  <StatusBadge status={selectedLead.status} />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">Campaign Reward</span>

                  <span className="text-sm font-black text-emerald-300">
                    ₹{selectedLead.reward.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                {selectedLead.description}
              </p>

              <p className="mt-4 rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-[11px] leading-relaxed text-amber-200/85">
                Campaign reward is displayed as per the campaign details.
                Actual earnings are subject to lead verification and approval.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
