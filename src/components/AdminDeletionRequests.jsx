import { useEffect, useState } from "react";
import {
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock3,
  AlertTriangle,
  ShieldAlert,
} from "lucide-react";
import { supabase } from "../lib/supabase";

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "submitted", label: "Submitted" },
  { key: "verification_completed", label: "Verified" },
  { key: "processing", label: "Processing" },
  { key: "completed", label: "Completed" },
  { key: "rejected", label: "Rejected" },
  { key: "cancelled", label: "Cancelled" },
];

export default function AdminDeletionRequests() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("all");
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  async function loadRequests() {
    setLoading(true);
    setErrorMsg("");
    try {
      let query = supabase
        .from("account_deletion_requests")
        .select("*")
        .order("requested_at", { ascending: false });

      if (filter !== "all") {
        query = query.eq("request_status", filter);
      }

      const { data, error } = await query;
      if (error) throw error;
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(err?.message || "Could not load account deletion requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function handleReview(requestId, decision) {
    setErrorMsg("");
    setSuccessMsg("");
    const adminNote = (notes[requestId] || "").trim();

    if (decision === "rejected" && !adminNote) {
      setErrorMsg("Please enter a reason in the Admin Note box before rejecting.");
      return;
    }

    setActionLoadingId(requestId);
    try {
      const { data, error } = await supabase.rpc(
        "admin_review_account_deletion_request",
        {
          p_request_id: requestId,
          p_decision: decision,
          p_admin_note: adminNote || null,
        }
      );

      if (error) throw error;

      setSuccessMsg(
        `Request ${data?.request_reference || ""} updated to "${decision}".`
      );
      await loadRequests();
    } catch (err) {
      setErrorMsg(err?.message || "Failed to update deletion request.");
    } finally {
      setActionLoadingId(null);
    }
  }

  function badgeStyle(status) {
    switch (status) {
      case "completed":
        return "border-emerald-400/30 bg-emerald-500/15 text-emerald-300";
      case "rejected":
      case "cancelled":
        return "border-rose-400/30 bg-rose-500/15 text-rose-300";
      case "processing":
        return "border-amber-400/30 bg-amber-500/15 text-amber-300";
      default:
        return "border-sky-400/30 bg-sky-500/15 text-sky-300";
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-rose-400/20 bg-white/[0.02] p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/10 text-rose-300">
            <Trash2 size={21} />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">
              Account Deletion Requests
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Review user account closure requests, verify pending payouts/obligations, and process or reject deletion.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadRequests}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:border-yellow-400/40 hover:text-yellow-300"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              filter === tab.key
                ? "bg-yellow-400 text-black"
                : "border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 p-3.5 text-xs font-semibold text-rose-200">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-3.5 text-xs font-bold text-emerald-200">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-300" />
          <span>{successMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-10 text-center text-xs text-slate-400">
          Loading account deletion requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-10 text-center">
          <ShieldAlert size={28} className="mx-auto text-slate-500" />
          <p className="mt-3 text-sm font-bold text-slate-300">
            No deletion requests found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Submitted user account deletion requests will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const isClosed = ["completed", "rejected", "cancelled"].includes(
              req.request_status
            );
            const busy = actionLoadingId === req.id;

            return (
              <div
                key={req.id}
                className="rounded-3xl border border-white/10 bg-[#0b1224] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-extrabold text-rose-300">
                      {req.request_reference || req.id}
                    </span>
                    <p className="mt-0.5 text-xs text-slate-400">
                      User ID: <span className="font-mono text-slate-200">{req.user_id}</span>
                    </p>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold uppercase ${badgeStyle(
                      req.request_status
                    )}`}
                  >
                    {req.request_status}
                  </span>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#070d1b] p-4 text-xs space-y-1.5">
                  <p className="text-slate-300">
                    <span className="font-bold text-slate-400">Reason:</span>{" "}
                    {req.reason || "Not specified"}
                  </p>
                  {req.additional_feedback && (
                    <p className="text-slate-300">
                      <span className="font-bold text-slate-400">Feedback:</span>{" "}
                      {req.additional_feedback}
                    </p>
                  )}
                  <p className="text-slate-400">
                    <span className="font-bold">Submitted:</span>{" "}
                    {req.requested_at
                      ? new Date(req.requested_at).toLocaleString()
                      : "—"}
                  </p>
                  {req.admin_note && (
                    <p className="text-amber-300">
                      <span className="font-bold">Admin Note:</span>{" "}
                      {req.admin_note}
                    </p>
                  )}
                </div>

                {!isClosed && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={notes[req.id] || ""}
                      onChange={(e) =>
                        setNotes((prev) => ({
                          ...prev,
                          [req.id]: e.target.value,
                        }))
                      }
                      placeholder="Admin note / payout check note (required if rejecting)..."
                      className="w-full rounded-xl border border-white/15 bg-[#060b17] px-3.5 py-2.5 text-xs text-white outline-none focus:border-yellow-400"
                    />

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReview(req.id, "processing")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/20 disabled:opacity-50"
                      >
                        <Clock3 size={14} />
                        Mark Processing
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReview(req.id, "completed")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black text-slate-950 hover:brightness-110 disabled:opacity-50"
                      >
                        <CheckCircle2 size={14} />
                        Approve &amp; Close Account
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReview(req.id, "rejected")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-black text-white hover:bg-rose-400 disabled:opacity-50"
                      >
                        <XCircle size={14} />
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
