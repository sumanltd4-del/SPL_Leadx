
import React, { useCallback, useEffect, useMemo, useState, useRef } from "react";
import {
  Search,
  RefreshCw,
  ClipboardList,
  CheckCircle2,
  XCircle,
  Clock3,
  Eye,
  X,
  User,
  Mail,
  Phone,
  CalendarDays,
  MessageSquare,
  LoaderCircle,
  AlertCircle,
  Copy,
  Hash,
  Fingerprint,
  ShieldCheck,
  FileText,
  Building2,
  CreditCard,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { readLeadPages, leadDate, formatLeadAmount } from "../../lib/leadTracking.js";

const statusConfig = {
  pending: {
    label: "Pending",
    className: "border-amber-400/20 bg-amber-400/10 text-amber-300",
  },
  in_progress: {
    label: "In Progress",
    className: "border-blue-400/20 bg-blue-400/10 text-blue-300",
  },
  approved: {
    label: "Approved",
    className: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  },
  rejected: {
    label: "Rejected",
    className: "border-red-400/20 bg-red-400/10 text-red-300",
  },
};

function StatusBadge({ status }) {
  const config = statusConfig[status] || {label:"Unknown",className:"border-white/15 bg-white/5 text-slate-400"};

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function InfoRow({ icon: Icon, label, value, copyable = false }) {
  const copyValue = async () => {
    if (!value || value === "—") return;

    try {
      await navigator.clipboard.writeText(String(value));
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="mt-0.5 rounded-lg bg-white/5 p-2 text-yellow-300">
        <Icon size={15} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold text-slate-500">{label}</p>

        <div className="mt-1 flex items-start gap-2">
          <p className="min-w-0 flex-1 break-all text-sm font-semibold text-slate-200">
            {value || "—"}
          </p>

          {copyable && value && value !== "—" && (
            <button
              type="button"
              onClick={copyValue}
              title={`Copy ${label}`}
              className="shrink-0 rounded-lg p-1.5 text-slate-500 transition hover:bg-white/10 hover:text-yellow-300"
            >
              <Copy size={13} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border p-4 text-left transition ${
        active
          ? "border-yellow-400/30 bg-yellow-400/[0.07]"
          : "border-white/10 bg-white/[0.03] hover:border-white/20"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-400">{label}</p>
        <Icon size={17} className="text-yellow-300" />
      </div>

      <p className="mt-4 text-2xl font-black text-white">{value}</p>
    </button>
  );
}

export default function LeadManagementPage() {
  const [leads, setLeads] = useState([]);
  const [partnerUids, setPartnerUids] = useState({});

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [selectedLead, setSelectedLead] = useState(null);
  const [adminNote, setAdminNote] = useState("");

  const [saving, setSaving] = useState(false);
  const [actionError,setActionError]=useState("");
  const [page,setPage]=useState(1);
  const [checkedAt,setCheckedAt]=useState(null);
  const request=useRef(null);
  const actionLock=useRef(false);

  const loadLeads = useCallback(async (isRefresh = false) => {
    request.current?.abort();const controller=new AbortController();request.current=controller;
    if (!supabase) {
      setError("Supabase is not configured.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");setLeads([]);setPartnerUids({});
    try {
      const leadRows = await readLeadPages((start,end)=>supabase
        .from("lead_submissions")
        .select(`
          id,partner_user_id,campaign_id,lead_code,task_code,lead_type,customer_name,customer_mobile,customer_email,pan_number,reward_amount,reward_basis,fixed_reward_snapshot,partner_level_snapshot,base_fixed_reward_snapshot,level_bonus_percent,level_bonus_amount,status,admin_note,rejection_reason,reviewed_by,reviewed_at,created_at,updated_at,
          campaigns (
            title,
            campaign_code,
            task_code,
            provider,
            reward_amount
          )
        `)
        .order("created_at",{ascending:false}).order("id",{ascending:false}).range(start,end).abortSignal(controller.signal),controller.signal);
      if(controller.signal.aborted)return;
      setLeads(leadRows);setCheckedAt(new Date().toISOString());

      // Fetch public SPL UIDs separately.
      // This avoids depending on a foreign-key relationship
      // between lead_submissions and profiles.
      const partnerIds = [
        ...new Set(
          leadRows
            .map((lead) => lead.partner_user_id)
            .filter(Boolean)
        ),
      ];

      if (partnerIds.length > 0) {
        const uidMap={};
        for(let offset=0;offset<partnerIds.length;offset+=100){
          const {data:profileRows,error:profileError}=await supabase.from("profiles").select("id,public_uid").in("id",partnerIds.slice(offset,offset+100)).abortSignal(controller.signal);
          if(controller.signal.aborted)return;
          if(profileError){console.warn("Partner UIDs unavailable");continue;}
          for(const profile of profileRows||[])uidMap[profile.id]=profile.public_uid||"";
        }
        setPartnerUids(uidMap);
      }
    } catch (err) {
      if(controller.signal.aborted)return;
      setLeads([]);setCheckedAt(null);setError(err.message || "Unable to load leads.");
    } finally {
      if(!controller.signal.aborted){setLoading(false);setRefreshing(false);}
    }
  }, []);

  useEffect(() => {
    loadLeads();return ()=>request.current?.abort();
  }, [loadLeads]);
  useEffect(()=>setPage(1),[search,filter]);

  const counts = useMemo(
    () => ({
      all: leads.length,
      pending: leads.filter((lead) => lead.status === "pending").length,
      in_progress: leads.filter((lead) => lead.status === "in_progress")
        .length,
      approved: leads.filter((lead) => lead.status === "approved").length,
      rejected: leads.filter((lead) => lead.status === "rejected").length,
    }),
    [leads]
  );

  const filteredLeads = useMemo(() => {
    const searchValue = search.toLowerCase().trim();

    return leads.filter((lead) => {
      const campaign = lead.campaigns || {};
      const partnerUid = partnerUids[lead.partner_user_id] || "";

      const matchesFilter =
        filter === "all" || lead.status === filter;

      const searchText = [
        lead.lead_code,
        lead.task_code,
        lead.partner_user_id,
        partnerUid,
        lead.customer_name,
        lead.customer_mobile,
        lead.customer_email,
        lead.pan_number,
        lead.lead_type,
        campaign.title,
        campaign.campaign_code,
        campaign.task_code,
        campaign.provider,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(searchValue);
    });
  }, [leads, partnerUids, filter, search]);

  const pageCount=Math.max(1,Math.ceil(filteredLeads.length/15));const currentPage=Math.min(page,pageCount);const pageLeads=filteredLeads.slice((currentPage-1)*15,currentPage*15);
  const openLead = (lead) => {
    setSelectedLead(lead);
    setAdminNote(lead.admin_note || "");
    setActionError("");
  };

  const closeLead = () => {
    if (saving) return;

    setSelectedLead(null);
    setAdminNote("");
    setActionError("");
  };

  // Secure server-side review.
  // Never update lead status directly from the client.
  const updateLead = async (nextStatus) => {
    if (!selectedLead || saving || actionLock.current || !["pending","in_progress"].includes(selectedLead.status)) return;

    if (!["approved", "rejected", "in_progress"].includes(nextStatus)) {
      return;
    }

    const confirmed = window.confirm(
      nextStatus === "approved"
        ? (selectedLead.reward_basis === "fixed_snapshot" ? "Approve this lead using its locked submission reward?" : "Approve this lead using the campaign reward at review time?")
        : nextStatus === "rejected"
          ? "Reject this lead?"
          : "Move this lead to in progress?"
    );

    if (!confirmed) return;

    actionLock.current=true;setSaving(true);
    setActionError("");

    try {
      const { data, error: updateError } = await supabase.rpc(
        "admin_review_lead",
        {
          p_lead_id: selectedLead.id,
          p_next_status: nextStatus,
          p_admin_note: adminNote.trim() || null,
        }
      );

      if (updateError) throw updateError;

      const updatedLead = Array.isArray(data) ? data[0] : data;

      if (!updatedLead || updatedLead.id!==selectedLead.id || updatedLead.status!==nextStatus) {
        throw new Error("No updated lead was returned by the server.");
      }

      setLeads((previous) =>
        previous.map((lead) =>
          lead.id === selectedLead.id
            ? {
                ...lead,
                ...updatedLead,
              }
            : lead
        )
      );

      setSelectedLead((previous) =>
        previous
          ? {
              ...previous,
              ...updatedLead,
            }
          : null
      );

      setAdminNote(updatedLead.admin_note ?? adminNote.trim());
    } catch (err) {
      setActionError(err.message || "Unable to update this lead.");
    } finally {
      actionLock.current=false;setSaving(false);
    }
  };

  const copyText = async (value) => {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(String(value));
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  const selectedPartnerUid = selectedLead
    ? partnerUids[selectedLead.partner_user_id] || ""
    : "";

  const selectedTaskCode = selectedLead
    ? selectedLead.task_code || selectedLead.campaigns?.task_code || ""
    : "";

  const statCards = [
    {
      key: "all",
      label: "Total Leads",
      icon: ClipboardList,
    },
    {
      key: "pending",
      label: "Pending",
      icon: Clock3,
    },
    {key:"in_progress",label:"Under review",icon:Clock3},
    {
      key: "approved",
      label: "Approved",
      icon: CheckCircle2,
    },
    {
      key: "rejected",
      label: "Rejected",
      icon: XCircle,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl border border-yellow-400/15 bg-gradient-to-br from-[#1b243d] via-[#111a30] to-[#101827] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-yellow-400/10 blur-3xl" />

        <div className="relative z-10">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-yellow-300">
            <ShieldCheck size={13} />
            Lead Operations
          </div>

          <h2 className="text-2xl font-black text-white sm:text-3xl">
            Lead <span className="text-yellow-400">Management</span>
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Review customer submissions, verify partner information,
            track campaign IDs and manage lead approval decisions.
          </p>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        {statCards.map((item) => (
          <StatCard
            key={item.key}
            label={item.label}
            value={loading || refreshing || error ? "—":counts[item.key]}
            icon={item.icon}
            active={filter === item.key}
            onClick={() => setFilter(item.key)}
          />
        ))}
      </section>

      {/* Search and filters */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search Lead ID, Task ID, Partner UID, mobile..."
              className="w-full rounded-xl border border-white/10 bg-[#080d19] py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-yellow-400/40"
            />
          </div>

          <button
            type="button"
            onClick={() => loadLeads(true)}
            disabled={refreshing || loading || saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {[
            ["all", "All Leads"],
            ["pending", "Pending"],
            ["in_progress", "In Progress"],
            ["approved", "Approved"],
            ["rejected", "Rejected"],
          ].map(([value, label]) => (
            <button
              type="button"
              key={value}
              onClick={() => setFilter(value)}
              className={`shrink-0 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                filter === value
                  ? "border-yellow-400/30 bg-yellow-400/10 text-yellow-300"
                  : "border-white/10 text-slate-400 hover:bg-white/5"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Loading / Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-bold">Unable to load leads</p>
            <p className="mt-1 break-words text-xs">{error}</p>
          </div>
        </div>
      )}

      {/* Lead list */}
      <section className="space-y-3">
        {loading || refreshing ? (
          <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-slate-400">
            <LoaderCircle size={20} className="animate-spin" />
            Loading lead submissions...
          </div>
        ) : error ? null : filteredLeads.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-5 text-center">
            <ClipboardList size={30} className="text-slate-500" />

            <p className="mt-3 font-bold text-slate-300">No leads found</p>

            <p className="mt-1 text-xs text-slate-500">
              Submitted leads will appear here.
            </p>
          </div>
        ) : (
          pageLeads.map((lead) => {
            const campaign = lead.campaigns || {};
            const partnerUid = partnerUids[lead.partner_user_id] || "";
            const taskCode = lead.task_code || campaign.task_code || "";

            return (
              <article
                key={lead.id}
                className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 transition hover:border-yellow-400/20 sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-white">
                        {lead.customer_name}
                      </h3>

                      <StatusBadge status={lead.status} />

                      <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-slate-400">
                        {lead.lead_type === "self" ? "Self Lead" : "Customer Lead"}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-400">
                      {campaign.title || "Campaign unavailable"}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Hash size={13} />
                        {lead.lead_code || "Lead ID unavailable"}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <FileText size={13} />
                        {taskCode || "Task ID unavailable"}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <Phone size={13} />
                        {lead.customer_mobile}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={13} />
                        {leadDate(lead.created_at)}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {partnerUid ? (
                        <span className="rounded-lg border border-purple-400/20 bg-purple-400/10 px-2.5 py-1 text-[10px] font-semibold text-purple-300">
                          Partner UID: {partnerUid}
                        </span>
                      ) : (
                        <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-slate-500">
                          Partner UID unavailable
                        </span>
                      )}

                      <span className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
                        Reward: {formatLeadAmount(lead.reward_amount)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openLead(lead)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-yellow-400/20 bg-yellow-400/10 px-4 py-3 text-xs font-bold text-yellow-300 transition hover:bg-yellow-400/15"
                  >
                    <Eye size={16} />
                    Review Lead
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Lead review panel */}
      {!loading && !refreshing && !error && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3 text-xs text-slate-400"><span>{filteredLeads.length} matching · {checkedAt?leadDate(checkedAt):"Not refreshed"}</span><div className="flex gap-3 items-center"><button type="button" disabled={currentPage===1} onClick={()=>setPage(currentPage-1)} className="text-yellow-300 disabled:opacity-40">Previous</button><span>{currentPage} / {pageCount}</span><button type="button" disabled={currentPage===pageCount} onClick={()=>setPage(currentPage+1)} className="text-yellow-300 disabled:opacity-40">Next</button></div></div>}
      {selectedLead && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeLead();
            }
          }}
        >
          <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/10 bg-[#101827] p-5 shadow-2xl sm:rounded-3xl sm:p-6">
            {/* Modal header */}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-yellow-300">
                  Lead Review
                </p>

                <h3 className="mt-1 break-words text-xl font-black text-white">
                  {selectedLead.customer_name}
                </h3>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedLead.status} />

                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-slate-400">
                    {selectedLead.lead_type === "self" ? "Self Lead" : "Customer Lead"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={closeLead}
                disabled={saving}
                className="shrink-0 rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/5 disabled:opacity-40"
                aria-label="Close lead details"
              >
                <X size={19} />
              </button>
            </div>

            {/* System IDs */}
            <div className="mt-6 rounded-2xl border border-yellow-400/15 bg-yellow-400/[0.035] p-4">
              <div className="mb-4 flex items-center gap-2">
                <Fingerprint size={16} className="text-yellow-300" />
                <p className="text-xs font-bold uppercase tracking-wider text-yellow-300">
                  Generated System IDs
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <InfoRow
                  icon={Hash}
                  label="Lead ID"
                  value={selectedLead.lead_code || "Not generated"}
                  copyable
                />

                <InfoRow
                  icon={FileText}
                  label="Task ID"
                  value={selectedTaskCode || "Not available"}
                  copyable
                />

                <InfoRow
                  icon={ShieldCheck}
                  label="Partner SPL UID"
                  value={selectedPartnerUid || "UID unavailable"}
                  copyable
                />

                <InfoRow
                  icon={Fingerprint}
                  label="Partner User ID"
                  value={selectedLead.partner_user_id || "—"}
                  copyable
                />
              </div>
            </div>

            {/* Customer details */}
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
              <div className="mb-4 flex items-center gap-2">
                <User size={15} className="text-yellow-300" />
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Customer Information
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <InfoRow
                  icon={User}
                  label="Customer Name"
                  value={selectedLead.customer_name}
                />

                <InfoRow
                  icon={Phone}
                  label="Mobile Number"
                  value={selectedLead.customer_mobile}
                  copyable
                />

                <InfoRow
                  icon={Mail}
                  label="Email Address"
                  value={selectedLead.customer_email}
                  copyable
                />

                <InfoRow
                  icon={CreditCard}
                  label="PAN Number"
                  value={selectedLead.pan_number || "Not provided"}
                  copyable
                />
              </div>
            </div>

            {/* Campaign details */}
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
              <div className="mb-4 flex items-center gap-2">
                <Building2 size={15} className="text-yellow-300" />
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Campaign Information
                </p>
              </div>

              <p className="break-words font-bold text-white">
                {selectedLead.campaigns?.title || "Campaign unavailable"}
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <InfoRow
                  icon={Building2}
                  label="Provider"
                  value={selectedLead.campaigns?.provider}
                />

                <InfoRow
                  icon={Hash}
                  label="Campaign Code"
                  value={selectedLead.campaigns?.campaign_code}
                  copyable
                />

                <InfoRow
                  icon={FileText}
                  label="Task ID"
                  value={selectedTaskCode || "—"}
                  copyable
                />

                <InfoRow
                  icon={CheckCircle2}
                  label={selectedLead.reward_basis === "fixed_snapshot" ? "Locked submission reward" : "Recorded / estimated reward"}
                  value={formatLeadAmount(selectedLead.reward_basis === "fixed_snapshot" ? selectedLead.fixed_reward_snapshot : selectedLead.reward_amount)}
                />
                {selectedLead.partner_level_snapshot && selectedLead.reward_basis==="fixed_snapshot" && <InfoRow icon={CheckCircle2} label="Level bonus at submission" value={selectedLead.partner_level_snapshot+" · "+selectedLead.level_bonus_percent+"% · "+formatLeadAmount(selectedLead.level_bonus_amount)+" (base "+formatLeadAmount(selectedLead.base_fixed_reward_snapshot)+")"} />}
              </div>
            </div>

            {/* Submission and review dates */}
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-400">
                Submission & Review
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <InfoRow
                  icon={CalendarDays}
                  label="Submitted On"
                  value={leadDate(selectedLead.created_at)}
                />

                <InfoRow
                  icon={CalendarDays}
                  label="Last Updated"
                  value={leadDate(selectedLead.updated_at)}
                />

                <InfoRow
                  icon={ShieldCheck}
                  label="Reviewed On"
                  value={leadDate(selectedLead.reviewed_at)}
                />

                <InfoRow
                  icon={User}
                  label="Reviewed By"
                  value={selectedLead.reviewed_by || "Not reviewed yet"}
                  copyable
                />
              </div>
            </div>

            {/* Existing review note */}
            {selectedLead.admin_note && (
              <div className="mt-4 rounded-2xl border border-blue-400/20 bg-blue-400/[0.06] p-4">
                <p className="text-xs font-bold text-blue-300">
                  Existing Admin Note / Review Reason
                </p>

                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-300">
                  {selectedLead.admin_note}
                </p>
              </div>
            )}

            {/* Admin note editor */}
            <div className="mt-4">
              <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-300">
                <MessageSquare size={15} />
                Admin Note / Rejection Reason
              </label>

              <textarea
                value={adminNote}
                onChange={(event) => setAdminNote(event.target.value)}
                rows={3}
                disabled={saving}
                placeholder="Add verification note or rejection reason..."
                className="w-full resize-y rounded-xl border border-white/10 bg-[#080d19] p-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-yellow-400/40 disabled:opacity-50"
              />

              <p className="mt-2 text-[10px] leading-5 text-slate-500">
                This note is sent to the secure admin review function when
                you update the lead status.
              </p>
            </div>

            {/* Action error */}
            {actionError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span className="break-words">{actionError}</span>
              </div>
            )}

            {/* Admin actions */}
            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => updateLead("in_progress")}
                disabled={
                  saving ||
                  selectedLead.status === "in_progress" ||
                  selectedLead.status === "approved" ||
                  selectedLead.status === "rejected"
                }
                className="rounded-xl border border-blue-400/20 bg-blue-400/10 px-3 py-3 text-xs font-bold text-blue-300 transition hover:bg-blue-400/15 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Mark In Progress
              </button>

              <button
                type="button"
                onClick={() => updateLead("rejected")}
                disabled={
                  saving ||
                  selectedLead.status === "rejected" ||
                  selectedLead.status === "approved"
                }
                className="rounded-xl border border-red-400/20 bg-red-400/10 px-3 py-3 text-xs font-bold text-red-300 transition hover:bg-red-400/15 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Reject Lead
              </button>

              <button
                type="button"
                onClick={() => updateLead("approved")}
                disabled={
                  saving ||
                  selectedLead.status === "approved" ||
                  selectedLead.status === "rejected"
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-3 py-3 text-xs font-black text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {saving ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Approve Lead"
                )}
              </button>
            </div>

            <p className="mt-4 text-center text-[10px] leading-5 text-slate-500">
              Lead status changes are processed through the secure
              admin_review_lead database function. Approval does not
              automatically mean wallet reward has been credited.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
