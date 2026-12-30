
import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import {
  Search,
  BriefcaseBusiness,
  Clock3,
  CheckCircle2,
  XCircle,
  FileText,
  CalendarDays,
  Filter,
  RefreshCw,
  Sparkles,
  AlertCircle,
  ArrowRight,
  Copy,
  ClipboardCheck,
  Hash,
  User,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { leadLabel, isLeadOpen, formatLeadAmount, leadDate, istDay, readLeadPages, readLeadCampaignLabels } from "../lib/leadTracking.js";

const filters = ["All", "Pending", "Under review", "Approved", "Rejected"];

const statusStyles = {
  Pending: {
    icon: Clock3,
    text: "text-amber-300",
    bg: "bg-amber-400/15",
    border: "border-amber-300/30",
  },
  "Under review": { icon: Clock3, text: "text-sky-300", bg: "bg-sky-400/15", border: "border-sky-300/30" },
  Approved: {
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

function StatusBadge({ status }) {
  const style = statusStyles[status] || statusStyles.Pending;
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

function StatCard({ item, loading }) {
  const Icon = item.icon;

  return (
    <div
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
}

export default function MyLeadsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [leads, setLeads] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [copiedId,setCopiedId]=useState("");
  const [typeFilter,setTypeFilter]=useState("all");
  const [fromDate,setFromDate]=useState("");
  const [toDate,setToDate]=useState("");
  const [sort,setSort]=useState("newest");
  const [page,setPage]=useState(1);
  const [checkedAt,setCheckedAt]=useState(null);
  const [loadedOwner,setLoadedOwner]=useState(null);
  const request=useRef(null);
  const currentLeads=loadedOwner===user?.id ? leads : [];

  const fetchLeads = useCallback(
    async (isRefresh = false) => {
      request.current?.abort();
      const controller=new AbortController();
      request.current=controller;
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

      setError("");setLoadedOwner(null);setLeads([]);
      try {
        const data = await readLeadPages((start,end)=>supabase
          .from("lead_submissions")
          .select(`
            id,
            lead_code,
            task_code,
            campaign_id,
            lead_type,
            customer_name,
            reward_amount,
            reward_basis,
            fixed_reward_snapshot,
            status,
            admin_note,
            rejection_reason,
            reviewed_at,
            created_at,
            updated_at,
            campaigns (
              title,
              provider,
              task_code
            )
          `)
          .eq("partner_user_id", user.id)
          .order("created_at", { ascending: false }).order("id", {ascending:false}).range(start,end).abortSignal(controller.signal),controller.signal);
        if(controller.signal.aborted)return;

        const historic=data.some(item=>!item.campaigns)?await readLeadCampaignLabels(supabase,controller.signal):new Map();
        if(controller.signal.aborted)return;
        const formattedLeads = (data || []).map((item) => {
          const campaign = (Array.isArray(item.campaigns) ? item.campaigns[0] : item.campaigns) || historic.get(item.campaign_id);

          const mappedStatus = leadLabel(item.status);

          return {
            id: item.id,

            // Actual database-generated identifiers
            leadCode: item.lead_code || "",
            taskCode: item.task_code || campaign?.task_code || "",

            campaignId: item.campaign_id,
            leadType: item.lead_type || "customer",

            customerName: item.customer_name || "",

            campaign: campaign?.title || (item.task_code ? "Campaign · "+item.task_code : "Campaign unavailable"),
            provider: campaign?.provider || "Partner unavailable",
            reward: item.reward_basis === "fixed_snapshot" ? item.fixed_reward_snapshot : item.reward_amount,
            rewardBasis: item.reward_basis,

            status: mappedStatus,
            rawStatus: item.status,

            submitted: leadDate(item.created_at,true),
            createdAt: item.created_at,
            updatedAt: item.updated_at,
            reviewedAt: item.reviewed_at
              ? leadDate(item.reviewed_at)
              : "",

            adminNote: item.rejection_reason || item.admin_note || "",
          };
        });

        setLeads(formattedLeads);setLoadedOwner(user.id);setCheckedAt(new Date().toISOString());
      } catch (err) {
        if(controller.signal.aborted)return;
        setLeads([]);setCheckedAt(null);
        console.error("My Leads fetch error:", err);
        setError(
          err?.message || "Unable to load your leads. Please try again."
        );
      } finally {
        if(!controller.signal.aborted){setLoading(false);setRefreshing(false);}
      }
    },
    [user?.id]
  );

  useEffect(() => {
    fetchLeads();return ()=>request.current?.abort();
  }, [fetchLeads]);
  useEffect(()=>setPage(1),[activeFilter,search,typeFilter,fromDate,toDate,sort]);

  const filteredLeads = useMemo(() => {
    const query = search.toLowerCase().trim();

    return currentLeads.filter((lead) => {
      const matchesFilter =
        activeFilter === "All" || lead.status === activeFilter;

      const matchesSearch =
        !query ||
        lead.campaign.toLowerCase().includes(query) ||
        lead.leadCode.toLowerCase().includes(query) ||
        lead.taskCode.toLowerCase().includes(query) ||
        lead.provider.toLowerCase().includes(query) ||
        lead.customerName.toLowerCase().includes(query);

      const day=istDay(lead.createdAt);
      return matchesFilter && matchesSearch && (!fromDate || day>=fromDate) && (!toDate || day<=toDate) && (typeFilter==="all" || lead.leadType===typeFilter);
    }).sort((a,b)=>sort==="oldest" ? Date.parse(a.createdAt)-Date.parse(b.createdAt):Date.parse(b.createdAt)-Date.parse(a.createdAt));
  }, [currentLeads,activeFilter,search,typeFilter,fromDate,toDate,sort]);
  const pageCount=Math.max(1,Math.ceil(filteredLeads.length/12));const currentPage=Math.min(page,pageCount);const pageLeads=filteredLeads.slice((currentPage-1)*12,currentPage*12);

  const counts = useMemo(
    () => ({
      total: currentLeads.length,
      progress: currentLeads.filter(lead=>isLeadOpen(lead.rawStatus)).length,
      successful: currentLeads.filter(lead=>lead.rawStatus==="approved").length,
      rejected: currentLeads.filter(lead=>lead.rawStatus==="rejected").length,
    }),[currentLeads]
  );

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
      label: "Approved",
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

  const copyLeadCode = async (event, code) => {
    event.stopPropagation();

    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(code);

      window.setTimeout(() => {
        setCopiedId((current) => (current === code ? "" : current));
      }, 1800);
    } catch (err) {
      console.error("Copy Lead ID error:", err);
      setError("Unable to copy Lead ID. Please copy it manually.");
    }
  };

  const openLeadDetails = (lead) => {
    if (!lead?.id) return;
    navigate(`/app/leads/${lead.id}`);
  };

  const resetFilters = () => {
    setSearch("");
    setActiveFilter("All");setTypeFilter("all");setFromDate("");setToDate("");setSort("newest");setPage(1);
  };

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-5xl space-y-5 pb-20 text-white"
    >
      {/* HERO HEADER */}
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
              Track your submitted leads, Task IDs and verification status
              from one place.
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

      {/* STATISTICS */}
      <motion.section
        variants={itemFadeUp}
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5"
      >
        {statCards.map((item) => (
          <StatCard key={item.label} item={item} loading={loading || refreshing || !!error || loadedOwner!==user?.id} />
        ))}
      </motion.section>

      {/* SEARCH AND FILTERS */}
      <motion.section variants={itemFadeUp} className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="spl-panel flex flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3">
            <Search size={16} className="shrink-0 text-slate-400" />

            <input
              type="search" aria-label="Search your leads"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search campaign, Lead ID or Task ID..."
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500 sm:text-sm"
            />
          </div>

          <div className="hidden items-center gap-1.5 rounded-xl border border-sky-300/15 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-slate-300 sm:flex">
            <Filter size={15} className="text-emerald-300" />
            <span>Filter leads</span>
          </div>
        </div>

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

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="text-xs text-slate-400">Lead type<select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)} className="mt-1 block w-full rounded-xl border border-white/10 bg-[#081526] p-2.5 text-white"><option value="all">All types</option><option value="self">Self</option><option value="customer">Customer</option></select></label>
          <label className="text-xs text-slate-400">From (IST)<input type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)} className="mt-1 block w-full rounded-xl border border-white/10 bg-[#081526] p-2.5 text-white"/></label>
          <label className="text-xs text-slate-400">Through (IST)<input type="date" value={toDate} min={fromDate || undefined} onChange={e=>setToDate(e.target.value)} className="mt-1 block w-full rounded-xl border border-white/10 bg-[#081526] p-2.5 text-white"/></label>
          <label className="text-xs text-slate-400">Sort<select value={sort} onChange={e=>setSort(e.target.value)} className="mt-1 block w-full rounded-xl border border-white/10 bg-[#081526] p-2.5 text-white"><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
        </div>
        <div className="flex items-center justify-between gap-3 text-xs text-slate-400"><span role="status">{loading || refreshing ? "Checking leads…" : error ? "Lead data unavailable" : filteredLeads.length+" results · "+(checkedAt ? leadDate(checkedAt):"Not refreshed")}</span><button type="button" onClick={resetFilters} className="text-emerald-300">Reset filters</button></div>
        {/* ERROR */}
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

        {/* LEAD LIST */}
        {loading || refreshing ? (
          <div className="spl-panel rounded-3xl px-5 py-12 text-center">
            <RefreshCw
              size={25}
              className="mx-auto animate-spin text-emerald-300"
            />
            <p className="mt-3 text-xs font-semibold text-slate-300">
              Loading your leads...
            </p>
          </div>
        ) : error || loadedOwner!==user?.id ? null : (
          <div className="space-y-3">
            {filteredLeads.length > 0 ? (
              pageLeads.map((lead) => (
                <motion.article
                  key={lead.id}
                  layout
                  whileTap={{ scale: 0.99 }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open details for ${lead.campaign}`}
                  onClick={() => openLeadDetails(lead)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openLeadDetails(lead);
                    }
                  }}
                  className="spl-panel cursor-pointer rounded-3xl p-4 transition duration-200 hover:border-emerald-300/35 sm:p-5"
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

                  {/* REAL LEAD ID AND TASK ID */}
                  <div className="my-3.5 grid grid-cols-1 gap-3 rounded-2xl border border-sky-300/10 bg-black/25 p-3 sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        <Hash size={12} />
                        Lead ID
                      </p>

                      <div className="mt-1 flex items-center gap-2">
                        <p className="min-w-0 flex-1 break-all font-mono text-xs font-bold text-emerald-300">
                          {lead.leadCode || "Generating / unavailable"}
                        </p>

                        {lead.leadCode && (
                          <button
                            type="button"
                            onClick={(event) =>
                              copyLeadCode(event, lead.leadCode)
                            }
                            className="shrink-0 rounded-lg border border-white/10 p-1.5 text-slate-400 hover:text-white"
                            aria-label="Copy Lead ID"
                          >
                            {copiedId === lead.leadCode ? (
                              <ClipboardCheck size={14} />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        <BriefcaseBusiness size={12} />
                        Task ID
                      </p>

                      <p className="mt-1 break-all font-mono text-xs font-bold text-sky-300">
                        {lead.taskCode || "Not available"}
                      </p>
                    </div>
                  </div>

                  {/* SUBMISSION INFORMATION */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex items-center gap-1.5 text-xs text-slate-400">
                        <CalendarDays size={13} className="text-sky-300" />
                        {lead.submitted}
                      </span>

                      <span className="flex items-center gap-1.5 text-xs text-slate-400">
                        <User size={13} className="text-sky-300" />
                        {lead.leadType === "self"
                          ? "Self Lead"
                          : "Customer Lead"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-0.5 text-sm font-black text-emerald-300">
                        {formatLeadAmount(lead.reward)}
                        {lead.rewardBasis === "fixed_snapshot" ? <span className="ml-1 text-[10px] font-medium text-slate-400">Locked</span> : ["pending","in_progress"].includes(lead.rawStatus) ? <span className="ml-1 text-[10px] font-medium text-slate-400">Estimate</span> : null}
                      </span>

                      <ArrowRight size={16} className="text-emerald-300" />
                    </div>
                  </div>

                  {/* REJECTION NOTE */}
                  {lead.status === "Rejected" && lead.adminNote && (
                    <div className="mt-3 rounded-xl border border-red-400/20 bg-red-400/[0.07] p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-red-300">
                        Rejection Note
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-red-100/80">
                        {lead.adminNote}
                      </p>
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-end border-t border-white/5 pt-3">
                    <span className="text-[11px] font-bold text-emerald-300">
                      View Lead Details <ArrowRight className="ml-1 inline" size={13} />
                    </span>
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
                  onClick={resetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-300 hover:text-emerald-200"
                >
                  <RefreshCw size={13} />
                  Reset filters
                </button>
              </div>
            )}
          </div>
        )}
        {!loading && !refreshing && !error && pageCount>1 && <div className="flex items-center justify-between rounded-xl border border-white/10 p-3 text-xs"><button disabled={currentPage===1} onClick={()=>setPage(currentPage-1)} className="text-emerald-300 disabled:opacity-40">Previous</button><span>Page {currentPage} of {pageCount}</span><button disabled={currentPage===pageCount} onClick={()=>setPage(currentPage+1)} className="text-emerald-300 disabled:opacity-40">Next</button></div>}
      </motion.section>
    </motion.div>
  );
}
