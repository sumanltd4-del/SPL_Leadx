
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  Gift,
  CheckCircle2,
  Clock3,
  XCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  Wallet,
  Copy,
  AlertCircle,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

const REWARD_AMOUNT = 50;

const STATUS_STYLES = {
  registered: "border-blue-400/20 bg-blue-400/10 text-blue-300",
  eligible: "border-amber-400/20 bg-amber-400/10 text-amber-300",
  approved: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  rejected: "border-rose-400/20 bg-rose-400/10 text-rose-300",
};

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

function shortId(value) {
  if (!value) return "—";
  return `${value.slice(0, 8)}...${value.slice(-4)}`;
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${
        STATUS_STYLES[status] ||
        "border-white/10 bg-white/5 text-slate-400"
      }`}
    >
      {status?.replace("_", " ") || "Unknown"}
    </span>
  );
}

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-400">{label}</p>
        <div className={`rounded-xl bg-white/5 p-2.5 ${color}`}>
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-4 text-3xl font-black text-white">{value}</p>
    </div>
  );
}

export default function ReferralManagementPage() {
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedReferral, setSelectedReferral] = useState(null);
  const [nextStatus, setNextStatus] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const fetchReferrals = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("referral_relationships")
        .select(
          "id, referrer_user_id, referred_user_id, referral_code_used, status, eligible_at, reviewed_by, reviewed_at, admin_note, created_at"
        )
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      setReferrals(data || []);
    } catch (err) {
      setError(err.message || "Unable to load referral records.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchReferrals();
  }, [fetchReferrals]);

  const stats = useMemo(() => {
    return {
      total: referrals.length,
      registered: referrals.filter((r) => r.status === "registered").length,
      eligible: referrals.filter((r) => r.status === "eligible").length,
      approved: referrals.filter((r) => r.status === "approved").length,
      rejected: referrals.filter((r) => r.status === "rejected").length,
    };
  }, [referrals]);

  const filteredReferrals = useMemo(() => {
    const query = search.trim().toLowerCase();

    return referrals.filter((item) => {
      const matchesFilter =
        filter === "all" || item.status === filter;

      const matchesSearch =
        !query ||
        item.referral_code_used?.toLowerCase().includes(query) ||
        item.referrer_user_id?.toLowerCase().includes(query) ||
        item.referred_user_id?.toLowerCase().includes(query) ||
        item.id?.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [referrals, search, filter]);

  const openReview = (referral, status) => {
    setSelectedReferral(referral);
    setNextStatus(status);
    setAdminNote("");
    setMessage("");
  };

  const closeReview = () => {
    if (saving) return;

    setSelectedReferral(null);
    setNextStatus("");
    setAdminNote("");
  };

  const submitReview = async () => {
    if (!selectedReferral || !nextStatus || saving) return;

    setSaving(true);
    setMessage("");

    try {
      const { data, error: reviewError } = await supabase.rpc(
        "admin_review_referral",
        {
          p_referral_id: selectedReferral.id,
          p_next_status: nextStatus,
          p_admin_note: adminNote.trim() || null,
        }
      );

      if (reviewError) throw reviewError;
      if (!data) throw new Error("No updated referral record returned.");

      setReferrals((current) =>
        current.map((item) =>
          item.id === data.id ? data : item
        )
      );

      setSelectedReferral(null);
      setNextStatus("");
      setAdminNote("");

      setMessage(
        nextStatus === "approved"
          ? "Referral approved. ₹50 reward has been processed."
          : "Referral rejected successfully."
      );
    } catch (err) {
      setMessage(err.message || "Unable to review this referral.");
    } finally {
      setSaving(false);
    }
  };

  const copyId = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("User ID copied.");
    } catch {
      setMessage("Unable to copy ID on this device.");
    }
  };

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-yellow-400/15 bg-gradient-to-br from-[#1b243d] via-[#111a30] to-[#101827] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-yellow-400/10 blur-3xl" />

        <div className="relative z-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-yellow-300">
            <ShieldCheck size={13} />
            Referral Control Center
          </div>

          <h1 className="text-2xl font-black text-white sm:text-3xl">
            Referral <span className="text-yellow-400">Management</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
            Monitor referral registrations, verify task eligibility and
            approve or reject ₹50 referral rewards.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-2.5 text-xs font-bold text-emerald-300">
            <Wallet size={15} />
            Reward per approved referral: ₹{REWARD_AMOUNT}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        <StatCard
          label="Total Referrals"
          value={stats.total}
          icon={Users}
          color="text-blue-300"
        />
        <StatCard
          label="Registered"
          value={stats.registered}
          icon={Clock3}
          color="text-blue-300"
        />
        <StatCard
          label="Eligible"
          value={stats.eligible}
          icon={Gift}
          color="text-amber-300"
        />
        <StatCard
          label="Approved"
          value={stats.approved}
          icon={CheckCircle2}
          color="text-emerald-300"
        />
        <StatCard
          label="Rejected"
          value={stats.rejected}
          icon={XCircle}
          color="text-rose-300"
        />
      </section>

      {message && (
        <div className="flex items-start gap-2 rounded-xl border border-blue-400/20 bg-blue-400/10 p-3 text-xs text-blue-200">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span className="flex-1">{message}</span>
          <button onClick={() => setMessage("")} aria-label="Dismiss message">
            <X size={15} />
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search referral code or user ID..."
              className="w-full rounded-xl border border-white/10 bg-[#080d19] py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-yellow-400/40"
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#080d19] px-4 py-3 text-sm text-white outline-none focus:border-yellow-400/40"
          >
            <option value="all">All statuses</option>
            <option value="registered">Registered</option>
            <option value="eligible">Eligible</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <button
            onClick={() => fetchReferrals(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-white">Referral Records</h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredReferrals.length} record(s) found
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-48 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02]">
            <div className="text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-yellow-400 border-t-transparent" />
              <p className="mt-3 text-xs text-slate-400">
                Loading referral records...
              </p>
            </div>
          </div>
        ) : filteredReferrals.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 text-center">
            <Users size={30} className="text-slate-600" />
            <p className="mt-3 font-semibold text-slate-300">
              No referral records found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              New verified referral registrations will appear here.
            </p>
          </div>
        ) : (
          filteredReferrals.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 transition hover:border-yellow-400/20 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Referral code used
                  </p>
                  <p className="mt-1 text-sm font-black tracking-wider text-yellow-300">
                    {item.referral_code_used}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Referrer User ID
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <p className="truncate text-xs text-slate-300">
                      {shortId(item.referrer_user_id)}
                    </p>
                    <button
                      onClick={() => copyId(item.referrer_user_id)}
                      className="shrink-0 text-slate-500 hover:text-yellow-300"
                      aria-label="Copy referrer user ID"
                    >
                      <Copy size={13} />
                    </button>
                  </div>
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Referred User ID
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <p className="truncate text-xs text-slate-300">
                      {shortId(item.referred_user_id)}
                    </p>
                    <button
                      onClick={() => copyId(item.referred_user_id)}
                      className="shrink-0 text-slate-500 hover:text-yellow-300"
                      aria-label="Copy referred user ID"
                    >
                      <Copy size={13} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/5 pt-4">
                <div>
                  <p className="text-[10px] text-slate-500">Registered</p>
                  <p className="mt-1 text-xs text-slate-300">
                    {formatDate(item.created_at)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500">Eligible since</p>
                  <p className="mt-1 text-xs text-slate-300">
                    {formatDate(item.eligible_at)}
                  </p>
                </div>
              </div>

              {item.admin_note && (
                <div className="mt-3 rounded-xl bg-white/[0.03] p-3">
                  <p className="text-[10px] font-bold uppercase text-slate-500">
                    Admin note
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    {item.admin_note}
                  </p>
                </div>
              )}

              {item.status === "eligible" && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-white/5 pt-4">
                  <button
                    onClick={() => openReview(item, "approved")}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 px-4 py-3 text-xs font-extrabold text-black transition hover:brightness-110"
                  >
                    <CheckCircle2 size={15} />
                    Approve ₹50
                  </button>

                  <button
                    onClick={() => openReview(item, "rejected")}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20"
                  >
                    <XCircle size={15} />
                    Reject
                  </button>
                </div>
              )}

              {item.status === "registered" && (
                <p className="mt-4 border-t border-white/5 pt-3 text-[11px] text-blue-300/80">
                  Waiting for the referred user to complete an eligible task.
                </p>
              )}

              {item.status === "approved" && (
                <p className="mt-4 border-t border-white/5 pt-3 text-[11px] text-emerald-300">
                  ₹50 referral reward approved. Reviewed: {formatDate(item.reviewed_at)}
                </p>
              )}

              {item.status === "rejected" && (
                <p className="mt-4 border-t border-white/5 pt-3 text-[11px] text-rose-300">
                  Referral rejected. Reviewed: {formatDate(item.reviewed_at)}
                </p>
              )}
            </article>
          ))
        )}
      </section>

      {selectedReferral && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#101827] p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-black text-white">
                  {nextStatus === "approved"
                    ? "Approve Referral"
                    : "Reject Referral"}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {nextStatus === "approved"
                    ? "This will process a ₹50 wallet reward."
                    : "This will mark the referral as rejected."}
                </p>
              </div>

              <button
                onClick={closeReview}
                disabled={saving}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5"
                aria-label="Close review dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                Referral code
              </p>
              <p className="mt-1 font-bold text-yellow-300">
                {selectedReferral.referral_code_used}
              </p>
              <p className="mt-2 break-all text-[10px] text-slate-500">
                Referral ID: {selectedReferral.id}
              </p>
            </div>

            <label className="mt-5 block text-xs font-semibold text-slate-300">
              Admin note (optional)
            </label>

            <textarea
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Write a review note..."
              className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-[#080d19] p-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-yellow-400/40"
            />

            <div className="mt-5 flex gap-3">
              <button
                onClick={closeReview}
                disabled={saving}
                className="flex-1 rounded-xl border border-white/10 px-4 py-3 text-xs font-bold text-slate-300 hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={submitReview}
                disabled={saving}
                className={`flex-1 rounded-xl px-4 py-3 text-xs font-extrabold text-black transition disabled:opacity-50 ${
                  nextStatus === "approved"
                    ? "bg-gradient-to-r from-emerald-400 to-green-500"
                    : "bg-gradient-to-r from-rose-400 to-red-500"
                }`}
              >
                {saving
                  ? "Processing..."
                  : nextStatus === "approved"
                    ? "Confirm Approval"
                    : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
