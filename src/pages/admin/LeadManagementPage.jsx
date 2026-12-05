
import React, { useCallback, useEffect, useState } from "react";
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
} from "lucide-react";

import { supabase } from "../../lib/supabase";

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

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function StatusBadge({ status }) {
  const config = statusConfig[status] || statusConfig.pending;

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold ${config.className}`}
    >
      {config.label}
    </span>
  );
}

export default function LeadManagementPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedLead, setSelectedLead] = useState(null);
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  const loadLeads = useCallback(async (isRefresh = false) => {
    if (!supabase) {
      setError("Supabase is not configured.");
      setLoading(false);
      return;
    }

    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const { data, error: queryError } = await supabase
        .from("lead_submissions")
        .select(`
          *,
          campaigns (
            title,
            campaign_code,
            provider,
            reward_amount
          )
        `)
        .order("created_at", { ascending: false });

      if (queryError) throw queryError;

      setLeads(data || []);
    } catch (err) {
      setError(err.message || "Unable to load leads.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const counts = {
    all: leads.length,
    pending: leads.filter((lead) => lead.status === "pending").length,
    in_progress: leads.filter((lead) => lead.status === "in_progress").length,
    approved: leads.filter((lead) => lead.status === "approved").length,
    rejected: leads.filter((lead) => lead.status === "rejected").length,
  };

  const filteredLeads = leads.filter((lead) => {
    const campaign = lead.campaigns || {};

    const matchesFilter =
      filter === "all" || lead.status === filter;

    const searchText = [
      lead.customer_name,
      lead.customer_mobile,
      lead.customer_email,
      campaign.title,
      campaign.campaign_code,
      campaign.provider,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return matchesFilter && searchText.includes(search.toLowerCase().trim());
  });

  const openLead = (lead) => {
    setSelectedLead(lead);
    setAdminNote(lead.admin_note || "");
    setActionError("");
  };

  const updateLead = async (nextStatus) => {
    if (!selectedLead || saving) return;

    if (!["approved", "rejected", "in_progress"].includes(nextStatus)) {
      return;
    }

    const confirmed = window.confirm(
      nextStatus === "approved"
        ? "Approve this lead?"
        : nextStatus === "rejected"
          ? "Reject this lead?"
          : "Move this lead to in progress?"
    );

    if (!confirmed) return;

    setSaving(true);
    setActionError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Admin session not found. Please sign in again.");

      const { data, error: updateError } = await supabase
        .from("lead_submissions")
        .update({
          status: nextStatus,
          admin_note: adminNote.trim() || null,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", selectedLead.id)
        .select()
        .single();

      if (updateError) throw updateError;

      setLeads((previous) =>
        previous.map((lead) =>
          lead.id === selectedLead.id
            ? { ...lead, ...data }
            : lead
        )
      );

      setSelectedLead((previous) =>
        previous ? { ...previous, ...data } : null
      );
    } catch (err) {
      setActionError(err.message || "Unable to update this lead.");
    } finally {
      setSaving(false);
    }
  };

  const statCards = [
    { key: "all", label: "Total Leads", icon: ClipboardList },
    { key: "pending", label: "Pending", icon: Clock3 },
    { key: "approved", label: "Approved", icon: CheckCircle2 },
    { key: "rejected", label: "Rejected", icon: XCircle },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-yellow-400/15 bg-gradient-to-br from-[#1b243d] via-[#111a30] to-[#101827] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-yellow-400/10 blur-3xl" />

        <div className="relative z-10">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-yellow-300">
            <ShieldCheckIcon />
            Lead Operations
          </div>

          <h2 className="text-2xl font-black text-white sm:text-3xl">
            Lead <span className="text-yellow-400">Management</span>
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Review customer submissions, verify lead details and manage
            approval decisions.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {statCards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.key}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-400">
                  {item.label}
                </p>
                <Icon size={17} className="text-yellow-300" />
              </div>
              <p className="mt-4 text-2xl font-black text-white">
                {counts[item.key]}
              </p>
            </div>
          );
        })}
      </section>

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
              placeholder="Search customer, mobile, email or campaign..."
              className="w-full rounded-xl border border-white/10 bg-[#080d19] py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-yellow-400/40"
            />
          </div>

          <button
            onClick={() => loadLeads(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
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

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Unable to load leads</p>
            <p className="mt-1 break-words text-xs">{error}</p>
          </div>
        </div>
      )}

      <section className="space-y-3">
        {loading ? (
          <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-slate-400">
            <LoaderCircle size={20} className="animate-spin" />
            Loading lead submissions...
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-5 text-center">
            <ClipboardList size={30} className="text-slate-500" />
            <p className="mt-3 font-bold text-slate-300">No leads found</p>
            <p className="mt-1 text-xs text-slate-500">
              Submitted leads will appear here.
            </p>
          </div>
        ) : (
          filteredLeads.map((lead) => (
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
                  </div>

                  <p className="mt-2 text-xs text-slate-400">
                    {lead.campaigns?.title || "Campaign unavailable"}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone size={13} />
                      {lead.customer_mobile}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={13} />
                      {formatDate(lead.created_at)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => openLead(lead)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-yellow-400/20 bg-yellow-400/10 px-4 py-3 text-xs font-bold text-yellow-300 transition hover:bg-yellow-400/15"
                >
                  <Eye size={16} />
                  Review Lead
                </button>
              </div>
            </article>
          ))
        )}
      </section>

      {selectedLead && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setSelectedLead(null);
            }
          }}
        >
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-white/10 bg-[#101827] p-5 shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-yellow-300">
                  Lead Review
                </p>
                <h3 className="mt-1 text-xl font-black text-white">
                  {selectedLead.customer_name}
                </h3>
                <div className="mt-2">
                  <StatusBadge status={selectedLead.status} />
                </div>
              </div>

              <button
                onClick={() => setSelectedLead(null)}
                disabled={saving}
                className="rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/5"
                aria-label="Close lead details"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                Customer Information
              </p>

              <div className="space-y-4">
                <InfoRow icon={User} label="Customer Name" value={selectedLead.customer_name} />
                <InfoRow icon={Phone} label="Mobile Number" value={selectedLead.customer_mobile} />
                <InfoRow icon={Mail} label="Email Address" value={selectedLead.customer_email} />
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Campaign Information
              </p>
              <p className="font-bold text-white">
                {selectedLead.campaigns?.title || "Campaign unavailable"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Provider: {selectedLead.campaigns?.provider || "—"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Campaign Code: {selectedLead.campaigns?.campaign_code || "—"}
              </p>
              <p className="mt-2 text-sm font-bold text-emerald-300">
                Reward: ₹{selectedLead.campaigns?.reward_amount ?? "—"}
              </p>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
              <InfoRow
                icon={CalendarDays}
                label="Submitted On"
                value={formatDate(selectedLead.created_at)}
              />
            </div>

            <div className="mt-4">
              <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-300">
                <MessageSquare size={15} />
                Admin Note
              </label>
              <textarea
                value={adminNote}
                onChange={(event) => setAdminNote(event.target.value)}
                rows={3}
                placeholder="Add review note (optional)..."
                className="w-full resize-y rounded-xl border border-white/10 bg-[#080d19] p-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-yellow-400/40"
              />
            </div>

            {actionError && (
              <p className="mt-3 break-words rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300">
                {actionError}
              </p>
            )}

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                onClick={() => updateLead("in_progress")}
                disabled={saving || selectedLead.status === "in_progress" || selectedLead.status === "approved" || selectedLead.status === "rejected"}
                className="rounded-xl border border-blue-400/20 bg-blue-400/10 px-3 py-3 text-xs font-bold text-blue-300 transition hover:bg-blue-400/15 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Mark In Progress
              </button>

              <button
                onClick={() => updateLead("rejected")}
                disabled={saving || selectedLead.status === "rejected" || selectedLead.status === "approved"}
                className="rounded-xl border border-red-400/20 bg-red-400/10 px-3 py-3 text-xs font-bold text-red-300 transition hover:bg-red-400/15 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Reject Lead
              </button>

              <button
                onClick={() => updateLead("approved")}
                disabled={saving || selectedLead.status === "approved" || selectedLead.status === "rejected"}
                className="rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-3 py-3 text-xs font-black text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {saving ? "Saving..." : "Approve Lead"}
              </button>
            </div>

            <p className="mt-4 text-center text-[10px] leading-5 text-slate-500">
              Approval here only updates the lead status. Wallet rewards will
              be connected through a secure backend process separately.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 rounded-lg bg-white/5 p-2 text-yellow-300">
        <Icon size={15} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold text-slate-500">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-slate-200">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function ShieldCheckIcon() {
  return <ClipboardList size={13} />;
}
