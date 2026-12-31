
import React, { useCallback, useEffect, useState } from "react";
import {
  Landmark, ShieldCheck, RefreshCw, Search, CheckCircle2,
  XCircle, Clock, History, AlertCircle, Loader2,
  ArrowRightLeft, Building2, Eye, X
} from "lucide-react";

import { supabase, isSupabaseConfigured } from "../../lib/supabase";
import {ExperienceAccess} from "./ExperienceAccess";
import {bankNameLabel} from "../../utils/bankIdentity";

const dateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const statusStyle = (action) => {
  const value = String(action || "").toLowerCase();

  if (value === "approved")
    return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400";

  if (value === "rejected")
    return "border-red-500/20 bg-red-500/10 text-red-400";

  if (value === "replaced")
    return "border-indigo-500/20 bg-indigo-500/10 text-indigo-300";

  return "border-white/10 bg-white/5 text-slate-400";
};

function BankManagementPage() {
  const [activeTab, setActiveTab] = useState("pending");
  const [requests, setRequests] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [auditLoading, setAuditLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");
  const [auditError, setAuditError] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const loadRequests = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase is not configured.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setRequests([]);setSelected(null);
    setError("");

    try {
      const { data, error } = await supabase.rpc(
        "spl_admin_bank_queue"
      );

      if (error) throw error;

      setRequests(data || []);
    } catch (err) {
      setError(err.message || "Could not load bank requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAuditLogs = useCallback(async () => {
    if (!supabase) return;

    setAuditLoading(true);
    setAuditError("");

    try {
      const { data, error } = await supabase
        .from("bank_account_audit_logs")
        .select(
          "id,user_id,admin_user_id,action,old_bank_account_id,new_bank_account_id,reason,details,created_at"
        )
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;

      setAuditLogs(data || []);
    } catch (err) {
      setAuditError(err.message || "Could not load audit history.");
    } finally {
      setAuditLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
    loadAuditLogs();
  }, [loadRequests, loadAuditLogs]);

  const refreshAll = async () => {
    await Promise.all([loadRequests(), loadAuditLogs()]);
  };

  const reviewRequest = async (request, decision) => {
    if (actionLoading || (decision==="approve" && !request.name_matches)) return;

    let note = null;

    if (decision === "reject") {
      note = window.prompt("Enter rejection reason (required):");

      if (!note || note.trim().length < 3) {
        window.alert("Please enter a valid rejection reason.");
        return;
      }

      note = note.trim();
    } else {
      const confirmed = window.confirm(
        "Are you sure you want to approve this bank request?"
      );

      if (!confirmed) return;
    }

    setActionLoading(request.request_id);

    try {
      let result;

      // NEW BANK APPROVAL
      if (request.request_type === "new_bank") {
        const sqlDecision =
          decision === "approve" ? "approved" : "rejected";

        result = await supabase.rpc("admin_review_bank_account", {
          p_bank_account_id: request.request_id,
          p_decision: sqlDecision,
          p_rejection_reason: note,
        });
      } else {
        // BANK CHANGE APPROVAL
        const sqlDecision =
          decision === "approve" ? "approved" : "rejected";

        result = await supabase.rpc(
          "admin_review_bank_change_request",
          {
            p_request_id: request.request_id,
            p_decision: sqlDecision,
            p_admin_note: note,
          }
        );
      }

      if (result.error) throw result.error;

      window.alert(
        decision === "approve"
          ? "Bank request approved successfully."
          : "Bank request rejected successfully."
      );

      setSelected(null);
      await refreshAll();
    } catch (err) {
      window.alert(err.message || "Bank review failed.");
    } finally {
      setActionLoading("");
    }
  };

  const filteredRequests = requests.filter((item) => {
    const term = search.trim().toLowerCase();

    if (!term) return true;

    return [
      item.account_holder_name,
      item.account_number,
      item.ifsc,
      item.bank_name,
      item.user_id,
      item.request_type,
    ].some((value) =>
      String(value || "").toLowerCase().includes(term)
    );
  });

  const newBankCount = requests.filter(
    (r) => r.request_type === "new_bank"
  ).length;

  const changeCount = requests.filter(
    (r) => r.request_type === "bank_change"
  ).length;

  const displayedRequests =
    activeTab === "new"
      ? filteredRequests.filter((r) => r.request_type === "new_bank")
      : activeTab === "changes"
      ? filteredRequests.filter((r) => r.request_type === "bank_change")
      : filteredRequests;

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-3 text-sm text-white outline-none focus:border-indigo-500";

  const BankDetails = ({ item }) => (
    <div className="space-y-3 rounded-xl border border-white/10 bg-[#0b1220] p-4">
      <div className="flex items-center gap-2 text-indigo-300">
        <Building2 size={17} />
        <span className="text-sm font-semibold">Bank Account Details</span>
      </div>

      {[
        ["Account Holder", item.account_holder_name],
        ["Current Profile Name", item.profile_name],
        ["Identity Source", bankNameLabel(item.name_source)],
        ["Name Match", item.name_matches ? "Matched" : "Mismatch — reject and request resubmission"],
        ["Account Number", item.account_number],
        ["IFSC", item.ifsc],
        ["Bank Name", item.bank_name],
        ["Branch", item.branch_name],
        ["User ID", item.user_id],
        ["Submitted", dateTime(item.created_at)],
      ].map(([label, value]) => (
        <div
          key={label}
          className="flex flex-col justify-between gap-1 border-b border-white/5 pb-2 last:border-0 sm:flex-row sm:gap-4"
        >
          <span className="text-xs text-slate-500">{label}</span>
          <span className="break-all text-sm text-slate-200 sm:text-right">
            {value || "—"}
          </span>
        </div>
      ))}

      {item.reason && (
        <div className="rounded-lg bg-white/[0.03] p-3">
          <p className="text-xs text-slate-500">Reason for bank change</p>
          <p className="mt-1 text-sm text-slate-300">{item.reason}</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen space-y-6 bg-[#080d18] p-4 text-white sm:p-6 lg:p-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Landmark size={27} className="text-indigo-400" />
            <h1 className="text-2xl font-bold sm:text-3xl">
              Bank Management
            </h1>
          </div>
          <p className="mt-2 text-sm text-slate-400">
            Secure bank verification, change requests and audit history.
          </p>
        </div>

        <button
          onClick={refreshAll}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm hover:bg-white/10"
        >
          <RefreshCw size={16} />
          Refresh All
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Pending Requests</p>
            <Clock className="text-amber-400" />
          </div>
          <h2 className="mt-3 text-3xl font-bold">{requests.length}</h2>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">New Bank Submissions</p>
            <Landmark className="text-indigo-400" />
          </div>
          <h2 className="mt-3 text-3xl font-bold">{newBankCount}</h2>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Bank Change Requests</p>
            <ArrowRightLeft className="text-emerald-400" />
          </div>
          <h2 className="mt-3 text-3xl font-bold">{changeCount}</h2>
        </div>
      </div>

      <nav className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          ["pending", "All Pending"],
          ["new", "New Banks"],
          ["changes", "Bank Changes"],
          ["audit", "Audit History"],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`rounded-xl px-4 py-3 text-sm font-medium ${
              activeTab === id
                ? "bg-indigo-500 text-white"
                : "bg-white/5 text-slate-400 hover:bg-white/10"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {activeTab !== "audit" && (
        <>
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search account holder, account number, IFSC or user ID..."
              className={`${inputClass} pl-10`}
            />
          </div>

          {error ? (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5 text-sm text-red-300">
              <AlertCircle className="mb-2" />
              {error}
              <button onClick={loadRequests} className="ml-3 underline">
                Try again
              </button>
            </div>
          ) : loading ? (
            <div className="flex justify-center gap-3 py-16 text-slate-400">
              <Loader2 className="animate-spin" />
              Loading bank requests...
            </div>
          ) : displayedRequests.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#111827] py-16 text-center">
              <ShieldCheck size={36} className="mx-auto mb-3 text-slate-600" />
              <p className="text-slate-400">No pending bank requests found.</p>
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {displayedRequests.map((item) => (
                <div
                  key={item.request_id}
                  className="rounded-2xl border border-white/10 bg-[#111827] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className={`rounded-full border px-3 py-1 text-xs ${
                        item.request_type === "new_bank"
                          ? "border-indigo-500/20 bg-indigo-500/10 text-indigo-300"
                          : "border-amber-500/20 bg-amber-500/10 text-amber-300"
                      }`}>
                        {item.request_type === "new_bank"
                          ? "New Bank Submission"
                          : "Bank Change Request"}
                      </span>

                      <h3 className="mt-3 text-lg font-semibold">
                        {item.account_holder_name}
                      </h3>
                      <p className={item.name_matches?"text-xs text-emerald-300":"text-xs text-amber-300"}>{item.name_matches?"Name matches profile":"Name mismatch — cannot approve"}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.bank_name || "Bank name unavailable"} · {item.ifsc}
                      </p>
                    </div>

                    <span className="text-xs text-slate-500">
                      {dateTime(item.created_at)}
                    </span>
                  </div>

                  <div className="mt-4 rounded-xl border border-white/5 bg-white/[0.025] p-3">
                    <p className="text-xs text-slate-500">Account Number</p>
                    <p className="mt-1 font-mono text-sm tracking-wider text-slate-200">
                      {item.account_number}
                    </p>
                    <p className="mt-3 break-all text-xs text-slate-500">
                      User ID: {item.user_id}
                    </p>
                  </div>

                  {item.reason && (
                    <p className="mt-3 text-sm text-slate-400">
                      Reason: {item.reason}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => setSelected(item)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-3 text-sm text-slate-300 hover:bg-white/5"
                    >
                      <Eye size={16} />
                      View Details
                    </button>

                    <button
                      disabled={!!actionLoading || !item.name_matches}
                      onClick={() => reviewRequest(item, "approve")}
                      title={item.name_matches?"Name matches current profile":"Name mismatch: reject and request resubmission"}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-3 text-sm font-semibold hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {actionLoading === item.request_id
                        ? <Loader2 size={16} className="animate-spin" />
                        : <CheckCircle2 size={16} />}
                      Approve
                    </button>

                    <button
                      disabled={!!actionLoading}
                      onClick={() => reviewRequest(item, "reject")}
                      className="flex items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-3 text-sm text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                    >
                      <XCircle size={16} />
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === "audit" && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Bank Audit History</h2>
            <p className="text-sm text-slate-400">
              Latest 100 recorded bank review actions.
            </p>
          </div>

          {auditError ? (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5 text-sm text-red-300">
              <AlertCircle className="mb-2" />
              {auditError}
              <button onClick={loadAuditLogs} className="ml-3 underline">
                Retry
              </button>
            </div>
          ) : auditLoading ? (
            <div className="flex justify-center gap-3 py-12 text-slate-400">
              <Loader2 className="animate-spin" />
              Loading audit history...
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#111827] py-14 text-center text-slate-400">
              <History className="mx-auto mb-3" />
              No audit records found.
            </div>
          ) : (
            <div className="space-y-3">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl border border-white/10 bg-[#111827] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className={`rounded-full border px-3 py-1 text-xs capitalize ${statusStyle(log.action)}`}>
                      {log.action}
                    </span>
                    <span className="text-xs text-slate-500">
                      {dateTime(log.created_at)}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                    <div>
                      <p className="text-slate-500">User ID</p>
                      <p className="mt-1 break-all text-slate-300">{log.user_id}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Admin ID</p>
                      <p className="mt-1 break-all text-slate-300">{log.admin_user_id}</p>
                    </div>
                  </div>

                  {log.reason && (
                    <p className="mt-3 text-sm text-slate-400">
                      Reason: {log.reason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-500">
        <span>SPL LeadX · Bank Management Center</span>
        <span className="flex items-center gap-1">
          <ShieldCheck size={14} className="text-emerald-400" />
          Secure admin review
        </span>
      </footer>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl border border-white/10 bg-[#111827] p-5 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">Bank Request Details</h2>
              <button
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>

            <BankDetails item={selected} />

            <div className="mt-5 flex gap-2">
              <button
                disabled={!!actionLoading || !selected.name_matches}
                onClick={() => reviewRequest(selected, "approve")}
                title={selected.name_matches?"Name matches current profile":"Name mismatch: reject and request resubmission"}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-3 text-sm font-semibold disabled:opacity-50"
              >
                <CheckCircle2 size={16} /> Approve
              </button>
              <button
                disabled={!!actionLoading}
                onClick={() => reviewRequest(selected, "reject")}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500/10 px-3 py-3 text-sm text-red-300 disabled:opacity-50"
              >
                <XCircle size={16} /> Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BankManagementAccess(){return <ExperienceAccess Page={BankManagementPage}/>;}
