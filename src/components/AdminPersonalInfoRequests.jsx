import { useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  FileCheck2,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import {
  fetchAdminChangeRequests,
  reviewChangeRequestAsAdmin,
} from "../services/personalIdentityService";

const STATUS_BADGE = {
  submitted: "bg-sky-400/15 text-sky-300 border-sky-400/30",
  under_review: "bg-amber-400/15 text-amber-200 border-amber-300/30",
  verification_required: "bg-orange-400/15 text-orange-200 border-orange-300/30",
  approved: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
  rejected: "bg-rose-500/15 text-rose-200 border-rose-400/30",
};

const STATUS_LABEL = {
  submitted: "Submitted",
  under_review: "Under Review",
  verification_required: "Verification Required",
  approved: "Approved",
  rejected: "Rejected",
};

export default function AdminPersonalInfoRequests() {
  const [requests, setRequests] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [notesById, setNotesById] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const latestLoad = useRef(0);
  const saving = useRef(false);
  const [loadFailed, setLoadFailed] = useState(false);

  async function loadRequests(success = "") {
    const sequence = ++latestLoad.current;
    setLoading(true);
    setLoadFailed(false);
    setFeedback({ type: "success", text: success });
    try {
      const { data, error } = await fetchAdminChangeRequests(filterStatus);
      if (sequence !== latestLoad.current) return;
      if (error) throw error;
      setRequests(data || []);
    } catch {
      if (sequence !== latestLoad.current) return;
      setRequests([]);
      setLoadFailed(true);
      setFeedback({
        type: "error",
        text: success
          ? success + " List refresh failed. Try Refresh."
          : "Could not load requests. Try Refresh.",
      });
    } finally {
      if (sequence === latestLoad.current) setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
    return () => { latestLoad.current += 1; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus]);

  async function handleOpenDocument(docPath) {
    if (!docPath || !isSupabaseConfigured || !supabase) return;
    setFeedback({ type: "", text: "" });

    const { data, error } = await supabase.storage
      .from("identity-documents")
      .createSignedUrl(docPath, 120);

    if (error || !data?.signedUrl) {
      setFeedback({
        type: "error",
        text: error?.message || "Could not generate document preview link.",
      });
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function handleDecision(requestId, decision) {
    if (saving.current || loading) return;
    const request = requests.find((row) => row.id === requestId);
    if (!request || ["approved", "rejected"].includes(request.status)) return;
    const note = (notesById[requestId] ?? request.admin_note ?? "").trim();
    if (decision === "reject" && !note) {
      setFeedback({
        type: "error",
        text: "Please enter a rejection reason before rejecting a request.",
      });
      return;
    }

    saving.current = true;
    setBusyId(requestId);
    setFeedback({ type: "", text: "" });
    try {
      const { data, error } = await reviewChangeRequestAsAdmin({
        requestId,
        decision,
        adminNote: note || null,
      });

      if (error) {
        if (error.code === "P0001" && /already closed/i.test(error.message || "")) {
          await loadRequests();
          setFeedback({
            type: "error",
            text: "Another review has already closed this request. The list has been refreshed if available; check its current status before continuing.",
          });
          return;
        }
        setFeedback({
          type: "error",
          text: error.message || "Could not update request decision.",
        });
        return;
      }

      if (data?.request_id !== requestId || !data.status) {
        throw new Error("Unexpected review response");
      }
      setNotesById((prev) => {
        const next = { ...prev };
        delete next[requestId];
        return next;
      });
      await loadRequests(
        `${data.request_code || "Request"} updated to ${STATUS_LABEL[data.status] || data.status}.`
      );
    } catch {
      setFeedback({ type: "error", text: "Decision unconfirmed. Refresh before retrying." });
    } finally {
      saving.current = false;
      setBusyId("");
    }
  }

  return (
    <section className="min-w-0 [overflow-wrap:anywhere] rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck size={20} className="text-emerald-300" />
          <div>
            <h2 className="text-lg font-black text-white sm:text-xl">
              Personal Information Change Requests
            </h2>
            <p className="text-xs text-slate-400">
              Review identity verification documents, OTP/email status, and approve or reject updates.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading || Boolean(busyId)}
          onClick={() => loadRequests()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-bold text-slate-200 hover:border-emerald-400/40"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: "All" },
          { key: "submitted", label: "Submitted" },
          { key: "under_review", label: "Under Review" },
          { key: "verification_required", label: "Verification Required" },
          { key: "approved", label: "Approved" },
          { key: "rejected", label: "Rejected" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={filterStatus === tab.key}
            disabled={Boolean(busyId)}
            onClick={() => {
              if (filterStatus === tab.key) return;
              latestLoad.current += 1;
              setLoading(true);
              setFilterStatus(tab.key);
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              filterStatus === tab.key
                ? "bg-emerald-400 text-slate-950"
                : "border border-white/10 bg-[#040d1d] text-slate-300 hover:border-sky-400/35"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback.text && (
        <div role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-2xl border p-3 text-xs font-bold ${
            feedback.type === "error"
              ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
              : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertTriangle size={15} className="mt-0.5 shrink-0 text-rose-400" />
          ) : (
            <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-300" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <div className="h-28 animate-pulse rounded-2xl bg-[#040d1d]" />
          <div className="h-28 animate-pulse rounded-2xl bg-[#040d1d]" />
        </div>
      ) : loadFailed ? null : requests.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-[#040d1d] p-5 text-xs text-slate-400">
          No change requests found for the selected filter.
        </p>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const isBusy = Boolean(busyId) || ["approved", "rejected"].includes(req.status);
            return (
              <div
                key={req.id}
                className="rounded-2xl border border-white/10 bg-[#040d1d] p-4 sm:p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-extrabold text-emerald-300">
                      {req.request_code}
                    </span>
                    <span className="rounded-lg border border-sky-400/25 bg-sky-400/10 px-2 py-0.5 font-bold text-sky-200">
                      {req.field_label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      User: {req.user_id}
                    </span>
                  </div>

                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                      STATUS_BADGE[req.status] || STATUS_BADGE.submitted
                    }`}
                  >
                    {STATUS_LABEL[req.status] || req.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3 sm:grid-cols-2">
                  <div>
                    <span className="text-[11px] text-slate-400">Current Value: </span>
                    <span className="font-semibold text-slate-200">
                      {req.current_value || "Not set"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400">Requested Value: </span>
                    <span className="font-bold text-white">{req.requested_value}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400">Verification Check: </span>
                    <span className="font-semibold text-teal-300">
                      {req.verification_status}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400">Submitted: </span>
                    <span className="text-slate-300">
                      {new Date(req.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>

                {req.supporting_doc_path && (
                  <div>
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => handleOpenDocument(req.supporting_doc_path)}
                      className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-400/10 px-3 py-1.5 text-[11px] font-bold text-sky-200 hover:bg-sky-400/20"
                    >
                      <FileCheck2 size={14} className="shrink-0" />
                      <span className="min-w-0 text-left [overflow-wrap:anywhere]">
                        View Document ({req.supporting_doc_name || "Attachment"})
                      </span>
                      <ExternalLink size={12} className="shrink-0" />
                    </button>
                  </div>
                )}

                <div>
                  <input
                    disabled={isBusy}
                    type="text"
                    value={notesById[req.id] ?? req.admin_note ?? ""}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    aria-label="Admin note or rejection reason"
                    placeholder="Admin note / reason (required if rejecting)..."
                    className="w-full rounded-xl border border-white/15 bg-[#07152c] px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDecision(req.id, "approve")}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-black text-slate-950 disabled:opacity-50"
                  >
                    <CheckCircle2 size={14} />
                    Approve
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDecision(req.id, "reject")}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-black text-white disabled:opacity-50"
                  >
                    <XCircle size={14} />
                    Reject
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDecision(req.id, "verification_required")}
                    className="inline-flex items-center gap-1 rounded-xl border border-orange-300/35 bg-orange-400/15 px-3.5 py-2 text-xs font-bold text-orange-200 disabled:opacity-50"
                  >
                    <AlertTriangle size={14} />
                    Verification Required
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDecision(req.id, "under_review")}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300/35 bg-amber-400/15 px-3.5 py-2 text-xs font-bold text-amber-200 disabled:opacity-50"
                  >
                    <Clock size={14} />
                    Under Review
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
