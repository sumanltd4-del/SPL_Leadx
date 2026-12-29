
import { Link, useParams } from "react-router-dom";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { motion } from "framer-motion";
import {
  Wallet,
  RefreshCw,
  Search,
  Clock3,
  CheckCircle2,
  XCircle,
  AlertCircle,
  CreditCard,
  IndianRupee,
  User,
  CalendarDays,
  ShieldCheck,
  Copy,
  Eye,
  X,
  Loader2,
  ArrowRight,
  History,
  Building2,
  Landmark,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

function formatAmount(amount) {
  return Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getMethodName(method) {
  const methods = {
    upi: "UPI Transfer",
    bank_transfer: "Bank Transfer",
    google_play: "Google Play Redeem Code",
  };

  return (
    methods[String(method || "").toLowerCase()] ||
    method ||
    "Unknown"
  );
}

function getStatusStyle(status) {
  const styles = {
    pending:
      "border-amber-400/25 bg-amber-400/10 text-amber-300",
    processing:
      "border-sky-400/25 bg-sky-400/10 text-sky-300",
    paid:
      "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
    rejected:
      "border-rose-400/25 bg-rose-400/10 text-rose-300",
    failed:
      "border-red-400/25 bg-red-400/10 text-red-300",
  };

  return (
    styles[String(status || "").toLowerCase()] ||
    "border-white/10 bg-white/5 text-slate-300"
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${getStatusStyle(
        status
      )}`}
    >
      {status || "Unknown"}
    </span>
  );
}

function DetailRow({ label, value, copyable = false }) {
  const displayValue =
    value === null || value === undefined || value === ""
      ? "Not provided"
      : String(value);

  const copyValue = async () => {
    try {
      await navigator.clipboard.writeText(displayValue);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  return (
    <div className="flex items-start justify-between gap-3 border-b border-white/5 py-3 last:border-0">
      <span className="text-xs text-slate-500">
        {label}
      </span>

      <div className="flex max-w-[65%] items-center gap-2 text-right">
        <span className="break-all text-xs font-semibold text-slate-200">
          {displayValue}
        </span>

        {copyable && value && (
          <button
            type="button"
            onClick={copyValue}
            title={`Copy ${label}`}
            className="shrink-0 rounded-md border border-white/10 p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <Copy size={12} />
          </button>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {title}
        </p>

        <div className={`rounded-xl border p-2 ${color}`}>
          <Icon size={17} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-black text-white">
        {value}
      </p>
    </div>
  );
}

export default function WithdrawalsPage() {
  const { requestId } = useParams();
  return <WithdrawalList key={requestId || "all"} requestId={requestId} />;
}

function WithdrawalList({ requestId }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeTab, setActiveTab] = useState("new");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);

  const [payoutReference, setPayoutReference] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Secure bank payout details
  const [bankPayoutDetails, setBankPayoutDetails] =
    useState(null);
  const [bankDetailsLoading, setBankDetailsLoading] =
    useState(false);
  const [bankDetailsError, setBankDetailsError] =
    useState("");

  const fetchRequests = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const query = supabase
          .from("withdrawal_requests")
          .select(
            "id, user_id, amount, payout_method, payout_details, status, payout_reference, admin_note, created_at, updated_at, paid_at, refunded_at"
          )
          .order("created_at", { ascending: false });

        if (requestId) query.eq("id", requestId);
        const { data, error: fetchError } = await query;
        if (fetchError) throw fetchError;
        if (requestId && data?.length) {
          setActiveTab(["pending","processing"].includes(data[0].status) ? "new" : "processed");
        }

        setRequests(data || []);
      } catch (err) {
        console.error(
          "Withdrawal requests loading error:",
          err
        );

        setError(
          err.message || "Unable to load withdrawal requests."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [requestId]
  );

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const newRequests = useMemo(
    () =>
      requests.filter((item) =>
        ["pending", "processing"].includes(
          String(item.status || "").toLowerCase()
        )
      ),
    [requests]
  );

  const processedRequests = useMemo(
    () =>
      requests.filter((item) =>
        ["paid", "rejected", "failed"].includes(
          String(item.status || "").toLowerCase()
        )
      ),
    [requests]
  );

  const visibleRequests = useMemo(() => {
    const source =
      activeTab === "new"
        ? newRequests
        : processedRequests;

    const query = searchTerm.trim().toLowerCase();

    if (!query) return source;

    return source.filter((item) => {
      const searchable = [
        item.id,
        item.user_id,
        item.amount,
        item.payout_method,
        item.status,
        item.payout_reference,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [
    activeTab,
    newRequests,
    processedRequests,
    searchTerm,
  ]);

  const counts = useMemo(
    () => ({
      pending: requests.filter(
        (item) => item.status === "pending"
      ).length,
      processing: requests.filter(
        (item) => item.status === "processing"
      ).length,
      paid: requests.filter(
        (item) => item.status === "paid"
      ).length,
      rejected: requests.filter(
        (item) => item.status === "rejected"
      ).length,
      failed: requests.filter(
        (item) => item.status === "failed"
      ).length,
    }),
    [requests]
  );

  const detailSequence = useRef(0);
  useEffect(() => () => { detailSequence.current += 1; }, []);

  // Open request and securely fetch full bank details
  const openRequest = async (request) => {
    const sequence = ++detailSequence.current;
    setSelectedRequest(request);
    setPayoutReference(request.payout_reference || "");
    setAdminNote(request.admin_note || "");

    setBankPayoutDetails(null);
    setBankDetailsError("");
    setBankDetailsLoading(false);

    setError("");
    setSuccess("");

    if (
      !["pending", "processing"].includes(request.status) ||
      String(request.payout_method).toLowerCase() !== "bank_transfer"
    ) {
      return;
    }

    setBankDetailsLoading(true);

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "admin_get_withdrawal_bank_details",
        {
          p_request_id: request.id,
        }
      );

      if (sequence !== detailSequence.current) return;
      if (rpcError) throw rpcError;

      const bankDetails = Array.isArray(data)
        ? data[0]
        : data;

      if (!bankDetails) {
        throw new Error(
          "No approved bank account details were returned."
        );
      }

      setBankPayoutDetails(bankDetails);
    } catch (err) {
      if (sequence !== detailSequence.current) return;

      setBankDetailsError(
        err.message ||
          "Unable to load verified bank details."
      );
    } finally {
      if (sequence === detailSequence.current) setBankDetailsLoading(false);
    }
  };

  const closeRequest = () => {
    if (actionLoading) return;

    detailSequence.current += 1;
    setSelectedRequest(null);
    setPayoutReference("");
    setAdminNote("");

    setBankPayoutDetails(null);
    setBankDetailsError("");
    setBankDetailsLoading(false);
  };

  const updateRequest = async (newStatus) => {
    if (!selectedRequest || actionLoading) return;

    if (
      ![
        "processing",
        "paid",
        "rejected",
        "failed",
      ].includes(newStatus)
    ) {
      return;
    }

    if (
      newStatus === "paid" &&
      !payoutReference.trim()
    ) {
      setError(
        "Please enter the payout reference before marking as Paid."
      );
      return;
    }

    if (
      String(selectedRequest.payout_method).toLowerCase() ===
        "bank_transfer" &&
      ["processing", "paid"].includes(newStatus) &&
      !bankPayoutDetails
    ) {
      setError(
        "Verified bank details must load successfully before processing this bank withdrawal."
      );
      return;
    }

    const actionLabels = {
      processing: "move this request to Processing",
      paid: "mark this request as Paid",
      rejected:
        "reject this request and refund the wallet",
      failed:
        "mark this request as Failed and refund the wallet",
    };

    if (
      ["paid", "rejected", "failed"].includes(newStatus) &&
      !window.confirm(
        `Request ${selectedRequest.id} · ₹${formatAmount(selectedRequest.amount)}\nDo you want to ${actionLabels[newStatus]}?${newStatus === "paid" ? "\nOnly confirm after the transfer succeeds. This does not send money." : ""}`
      )
    ) {
      return;
    }

    setActionLoading(true);
    setError("");
    setSuccess("");

    try {
      const { error: rpcError } = await supabase.rpc(
        "admin_update_withdrawal",
        {
          p_request_id: selectedRequest.id,
          p_status: newStatus,
          p_admin_note: adminNote.trim() || null,
          p_payout_reference:
            newStatus === "paid"
              ? payoutReference.trim()
              : null,
        }
      );

      if (rpcError) throw rpcError;

      const messages = {
        processing:
          "Request moved to Processing.",
        paid:
          "Withdrawal marked as Paid successfully.",
        rejected:
          "Request rejected. Refund has been processed by the backend.",
        failed:
          "Request marked as Failed. Refund has been processed by the backend.",
      };

      setSuccess(messages[newStatus]);

      detailSequence.current += 1;
      setSelectedRequest(null);
      setPayoutReference("");
      setAdminNote("");

      setBankPayoutDetails(null);
      setBankDetailsError("");

      await fetchRequests(true);
    } catch (err) {
      if (err.code === "23505") {
        setError("Duplicate record. Check the payment reference and refresh the request before retrying.");
        return;
      }

      setError(
        err.message ||
          "Unable to update withdrawal request."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const details = selectedRequest?.payout_details || {};

  const isBankTransfer =
    String(selectedRequest?.payout_method || "").toLowerCase() ===
    "bank_transfer";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 pb-10"
    >
      {requestId && (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-yellow-300/20 bg-yellow-400/5 p-4 text-sm">
          <Link to="/admin/monitor" className="font-bold text-yellow-300">← Fraud Monitor</Link>
          <span>Showing one request only</span>
          <Link to="/admin/withdrawals" className="text-sky-300 underline">All withdrawals</Link>
        </div>
      )}
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-yellow-300">
            <ShieldCheck size={13} />
            Finance Control
          </div>

          <h1 className="text-2xl font-black text-white sm:text-3xl">
            Withdrawal{" "}
            <span className="text-yellow-400">
              Management
            </span>
          </h1>

          <p className="mt-1 max-w-xl text-xs leading-5 text-slate-400 sm:text-sm">
            Review payout requests, verify payment details and manage withdrawal status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchRequests(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:border-yellow-400/30 hover:bg-white/[0.08] disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertCircle
            size={16}
            className="mt-0.5 shrink-0"
          />
          <span className="flex-1">{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            className="text-rose-200 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          <CheckCircle2
            size={16}
            className="mt-0.5 shrink-0"
          />
          <span className="flex-1">{success}</span>

          <button
            type="button"
            onClick={() => setSuccess("")}
            className="text-emerald-200 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <SummaryCard
          title="Pending"
          value={counts.pending}
          icon={Clock3}
          color="border-amber-400/20 bg-amber-400/10 text-amber-300"
        />

        <SummaryCard
          title="Processing"
          value={counts.processing}
          icon={RefreshCw}
          color="border-sky-400/20 bg-sky-400/10 text-sky-300"
        />

        <SummaryCard
          title="Paid"
          value={counts.paid}
          icon={CheckCircle2}
          color="border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
        />

        <SummaryCard
          title="Rejected"
          value={counts.rejected}
          icon={XCircle}
          color="border-rose-400/20 bg-rose-400/10 text-rose-300"
        />

        <SummaryCard
          title="Failed"
          value={counts.failed}
          icon={AlertCircle}
          color="border-red-400/20 bg-red-400/10 text-red-300"
        />
      </div>

      {/* Main panel */}
      <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#0c1425]">
        <div className="border-b border-white/10 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-white">
                Withdrawal Requests
              </h2>

              <p className="mt-1 text-[11px] text-slate-500">
                Active requests and completed request history
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                value={searchTerm}
                onChange={(event) =>
                  setSearchTerm(event.target.value)
                }
                placeholder="Search user ID or request ID..."
                className="w-full rounded-xl border border-white/10 bg-black/20 py-2.5 pl-9 pr-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-yellow-400/40"
              />
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("new")}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                activeTab === "new"
                  ? "border-yellow-400/30 bg-yellow-400/10 text-yellow-300"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
              }`}
            >
              <Clock3 size={14} />
              New Requests

              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
                {newRequests.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("processed")}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                activeTab === "processed"
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
              }`}
            >
              <History size={14} />
              Processed Requests

              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
                {processedRequests.length}
              </span>
            </button>
          </div>
        </div>

        {/* Request list */}
        <div className="space-y-3 p-4 sm:p-5">
          {loading ? (
            <div className="flex min-h-48 items-center justify-center text-slate-400">
              <Loader2
                size={20}
                className="animate-spin text-yellow-300"
              />

              <span className="ml-2 text-xs">
                Loading withdrawal requests...
              </span>
            </div>
          ) : visibleRequests.length === 0 ? (
            <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-black/10 px-5 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-yellow-400/15 bg-yellow-400/10 text-yellow-300">
                {activeTab === "new" ? (
                  <Wallet size={24} />
                ) : (
                  <History size={24} />
                )}
              </div>

              <h3 className="mt-4 text-sm font-bold text-white">
                {activeTab === "new"
                  ? "No new withdrawal requests"
                  : "No processed requests yet"}
              </h3>

              <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
                {activeTab === "new"
                  ? "New pending and processing requests will appear here automatically after refreshing."
                  : "Paid, rejected and failed withdrawal requests will appear here."}
              </p>
            </div>
          ) : (
            visibleRequests.map((request) => (
              <div
                key={request.id}
                className="rounded-2xl border border-white/10 bg-black/20 p-4 transition hover:border-yellow-400/20 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-yellow-400/15 bg-yellow-400/10 text-yellow-300">
                      <Wallet size={20} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-extrabold text-white">
                          ₹{formatAmount(request.amount)}
                        </p>

                        <StatusBadge status={request.status} />
                      </div>

                      <p className="mt-1 break-all text-[10px] text-slate-500">
                        Request ID: {request.id}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openRequest(request)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-yellow-400/20 bg-yellow-400/10 px-3.5 py-2.5 text-xs font-bold text-yellow-300 transition hover:bg-yellow-400/15"
                  >
                    <Eye size={14} />
                    View Details
                    <ArrowRight size={13} />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/5 pt-4 sm:grid-cols-3">
                  <div className="flex items-center gap-2">
                    <User
                      size={14}
                      className="shrink-0 text-slate-500"
                    />

                    <div className="min-w-0">
                      <p className="text-[9px] uppercase tracking-wider text-slate-600">
                        User ID
                      </p>

                      <p className="truncate text-[11px] font-semibold text-slate-300">
                        {request.user_id}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <CreditCard
                      size={14}
                      className="shrink-0 text-slate-500"
                    />

                    <div>
                      <p className="text-[9px] uppercase tracking-wider text-slate-600">
                        Payment Method
                      </p>

                      <p className="text-[11px] font-semibold text-slate-300">
                        {getMethodName(request.payout_method)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <CalendarDays
                      size={14}
                      className="shrink-0 text-slate-500"
                    />

                    <div>
                      <p className="text-[9px] uppercase tracking-wider text-slate-600">
                        Request Date
                      </p>

                      <p className="text-[11px] font-semibold text-slate-300">
                        {formatDate(request.created_at)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Request details modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <motion.div
            initial={{
              opacity: 0,
              y: 20,
              scale: 0.98,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0d1729] shadow-2xl sm:rounded-3xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#0d1729]/95 p-4 backdrop-blur-xl sm:p-5">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Withdrawal Details
                </h3>

                <p className="mt-1 text-[10px] text-slate-500">
                  Verify payment information before taking action
                </p>
              </div>

              <button
                type="button"
                onClick={closeRequest}
                disabled={actionLoading}
                className="rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-5 p-4 sm:p-5">
              {/* Amount */}
              <div className="rounded-2xl border border-yellow-400/20 bg-gradient-to-br from-yellow-400/10 to-transparent p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-yellow-300">
                  Withdrawal Amount
                </p>

                <div className="mt-2 flex items-center gap-1">
                  <IndianRupee
                    size={25}
                    className="text-yellow-300"
                  />

                  <span className="text-3xl font-black text-white">
                    {formatAmount(selectedRequest.amount)}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge
                    status={selectedRequest.status}
                  />

                  <span className="text-[10px] text-slate-500">
                    {formatDate(selectedRequest.created_at)}
                  </span>
                </div>
              </div>

              {/* Request information */}
              <section>
                <h4 className="mb-1 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Request Information
                </h4>

                <div className="rounded-xl border border-white/10 bg-black/20 px-3">
                  <DetailRow
                    label="Request ID"
                    value={selectedRequest.id}
                    copyable
                  />

                  <DetailRow
                    label="User ID"
                    value={selectedRequest.user_id}
                    copyable
                  />

                  <DetailRow
                    label="Payment Method"
                    value={getMethodName(
                      selectedRequest.payout_method
                    )}
                  />

                  <DetailRow
                    label="Request Date"
                    value={formatDate(
                      selectedRequest.created_at
                    )}
                  />
                </div>
              </section>

              {/* Payout details */}
              <section>
                <h4 className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  <ShieldCheck size={14} />
                  Private Payout Details
                </h4>

                <div className="rounded-xl border border-sky-400/15 bg-sky-400/[0.04] px-3">
                  {isBankTransfer ? (
                    <>
                      {!["pending", "processing"].includes(selectedRequest.status) ? (
                        <p className="py-4 text-xs text-slate-300">Full bank details are hidden for closed requests.</p>
                      ) : bankDetailsLoading ? (
                        <div className="flex items-center justify-center gap-2 py-8 text-xs text-sky-300">
                          <Loader2
                            size={17}
                            className="animate-spin"
                          />
                          Loading verified bank details...
                        </div>
                      ) : bankDetailsError ? (
                        <div className="flex items-start gap-2 py-4 text-xs leading-5 text-rose-300">
                          <AlertCircle
                            size={16}
                            className="mt-0.5 shrink-0"
                          />

                          <span>
                            {bankDetailsError}
                          </span>
                        </div>
                      ) : bankPayoutDetails ? (
                        <>
                          <div className="flex items-center gap-2 border-b border-white/5 py-3">
                            <Landmark
                              size={17}
                              className="text-emerald-300"
                            />

                            <div>
                              <p className="text-xs font-bold text-emerald-300">
                                Verified Bank Account
                              </p>

                              <p className="text-[10px] text-slate-500">
                                Retrieved securely from the approved bank record
                              </p>
                            </div>
                          </div>

                          <DetailRow
                            label="Account Holder"
                            value={
                              bankPayoutDetails.account_holder_name
                            }
                            copyable
                          />

                          <DetailRow
                            label="Account Number"
                            value={
                              bankPayoutDetails.account_number
                            }
                            copyable
                          />

                          <DetailRow
                            label="IFSC Code"
                            value={bankPayoutDetails.ifsc}
                            copyable
                          />

                          <DetailRow
                            label="Bank Name"
                            value={bankPayoutDetails.bank_name}
                          />

                          <DetailRow
                            label="Branch"
                            value={bankPayoutDetails.branch_name}
                          />
                        </>
                      ) : (
                        <div className="py-5 text-center text-xs text-slate-500">
                          Bank details are not available.
                        </div>
                      )}
                    </>
                  ) : String(
                      selectedRequest.payout_method
                    ).toLowerCase() === "upi" ? (
                    <DetailRow
                      label="UPI ID"
                      value={details.upi_id}
                      copyable
                    />
                  ) : (
                    <DetailRow
                      label="Recipient Email"
                      value={details.recipient_email}
                      copyable
                    />
                  )}
                </div>

                <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-4 text-amber-300/80">
                  <ShieldCheck
                    size={13}
                    className="mt-0.5 shrink-0"
                  />

                  Payout information is sensitive. Use it only to process this withdrawal.
                </p>
              </section>

              {/* Existing payout reference */}
              {selectedRequest.payout_reference && (
                <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.05] px-3">
                  <DetailRow
                    label="Payout Reference"
                    value={selectedRequest.payout_reference}
                    copyable
                  />
                </div>
              )}

              {/* Refund information */}
              {selectedRequest.refunded_at && (
                <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">
                  Refund recorded at{" "}
                  {formatDate(selectedRequest.refunded_at)}
                </div>
              )}

              {/* Admin actions */}
              {["pending", "processing"].includes(
                String(selectedRequest.status).toLowerCase()
              ) && (
                <section className="space-y-3 border-t border-white/10 pt-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-300">
                      Message to member (optional)
                    </label>

                    <textarea
                      value={adminNote}
                      onChange={(event) =>
                        setAdminNote(event.target.value)
                      }
                      rows={2}
                      maxLength={500}
                      placeholder="Visible to the member. Leave out private details."
                      className="w-full resize-none rounded-xl border border-white/10 bg-black/25 p-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-yellow-400/40"
                    />
                  </div>

                  {error && (
                    <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-200">
                      {error}
                    </div>
                  )}

                  {selectedRequest.status === "pending" && (
                    <button
                      type="button"
                      disabled={
                        actionLoading ||
                        (isBankTransfer &&
                          (bankDetailsLoading ||
                            !bankPayoutDetails))
                      }
                      onClick={() =>
                        updateRequest("processing")
                      }
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-400/25 bg-sky-400/10 px-4 py-3 text-xs font-extrabold text-sky-300 transition hover:bg-sky-400/15 disabled:opacity-50"
                    >
                      {actionLoading ? (
                        <Loader2
                          size={15}
                          className="animate-spin"
                        />
                      ) : (
                        <Clock3 size={15} />
                      )}

                      Mark as Processing
                    </button>
                  )}

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-300">
                      Payout Reference
                    </label>

                    <input
                      value={payoutReference}
                      onChange={(event) =>
                        setPayoutReference(event.target.value)
                      }
                      maxLength={128}
                      placeholder="Enter UTR / transaction reference"
                      className="w-full rounded-xl border border-white/10 bg-black/25 px-3 py-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-emerald-400/40"
                    />

                    <p className="mt-1 text-[10px] text-slate-600">
                      Required before marking this request as Paid.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={
                      actionLoading ||
                      (isBankTransfer &&
                        (bankDetailsLoading ||
                          !bankPayoutDetails))
                    }
                    onClick={() => updateRequest("paid")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 px-4 py-3 text-xs font-black text-[#052016] transition hover:brightness-110 disabled:opacity-50"
                  >
                    {actionLoading ? (
                      <Loader2
                        size={15}
                        className="animate-spin"
                      />
                    ) : (
                      <CheckCircle2 size={15} />
                    )}

                    Mark as Paid
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() =>
                        updateRequest("rejected")
                      }
                      className="flex items-center justify-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-3 text-xs font-bold text-rose-300 transition hover:bg-rose-500/15 disabled:opacity-50"
                    >
                      <XCircle size={14} />
                      Reject & Refund
                    </button>

                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() =>
                        updateRequest("failed")
                      }
                      className="flex items-center justify-center gap-2 rounded-xl border border-red-400/25 bg-red-500/10 px-3 py-3 text-xs font-bold text-red-300 transition hover:bg-red-500/15 disabled:opacity-50"
                    >
                      <AlertCircle size={14} />
                      Failed & Refund
                    </button>
                  </div>

                  <p className="text-[10px] leading-4 text-slate-500">
                    Reject or Failed calls the secure database function. The wallet refund is handled by the backend with duplicate-refund protection.
                  </p>
                </section>
              )}

              {/* Completed request */}
              {["paid", "rejected", "failed"].includes(
                String(selectedRequest.status).toLowerCase()
              ) && (
                <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <p className="text-xs font-bold text-slate-300">
                    This request has been processed.
                  </p>

                  {selectedRequest.admin_note && (
                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      Admin note: {selectedRequest.admin_note}
                    </p>
                  )}

                  {selectedRequest.paid_at && (
                    <p className="mt-2 text-[10px] text-slate-500">
                      Paid at:{" "}
                      {formatDate(selectedRequest.paid_at)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
