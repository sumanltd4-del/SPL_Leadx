
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Users,
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  Clock3,
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  CalendarDays,
  Copy,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Fingerprint,
  Hash,
  MapPin,
  Laptop,
  History,
  X,
  Gift,
  Lock,
  Unlock,
  Ban,
  ShieldAlert,
  CalendarClock,
  Save,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

const PAGE_SIZE = 500;
const HISTORY_LIMIT = 50;

const PROFILE_COLUMNS = [
  "id",
  "full_legal_name",
  "verified_legal_name",
  "mobile_number",
  "mobile_verified",
  "email",
  "email_verified",
  "date_of_birth",
  "verified_dob",
  "gender",
  "state_name",
  "district_name",
  "city_village",
  "pin_code",
  "avatar_url",
  "account_id",
  "referral_code",
  "account_status",
  "blocked_until",
  "status_reason",
  "status_updated_at",
  "status_updated_by",
  "created_at",
  "updated_at",
  "public_uid",
].join(", ");

const HISTORY_COLUMNS = [
  "id",
  "user_id",
  "ip_address",
  "user_agent",
  "device_type",
  "browser",
  "operating_system",
  "login_at",
].join(", ");

const STATUS_HISTORY_COLUMNS = [
  "id",
  "user_id",
  "old_status",
  "new_status",
  "reason",
  "changed_by",
  "created_at",
].join(", ");

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "temporary_blocked", label: "Temporary Block" },
  { value: "blocked", label: "Permanent Block" },
  { value: "suspended", label: "Suspended" },
];

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function formatDateTime(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function getInitials(user) {
  const name =
    user?.full_legal_name ||
    user?.verified_legal_name ||
    user?.email ||
    "User";

  return String(name)
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function getStatusClass(status) {
  const value = String(status || "unknown").toLowerCase();

  if (value === "active" || value === "approved" || value === "verified") {
    return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
  }

  if (value === "temporary_blocked") {
    return "border-amber-400/20 bg-amber-400/10 text-amber-300";
  }

  if (["blocked", "suspended", "disabled", "rejected"].includes(value)) {
    return "border-rose-400/20 bg-rose-400/10 text-rose-300";
  }

  if (["pending", "under_review"].includes(value)) {
    return "border-yellow-400/20 bg-yellow-400/10 text-yellow-300";
  }

  return "border-slate-400/20 bg-slate-400/10 text-slate-300";
}

function formatStatus(status) {
  return String(status || "Unknown").replace(/_/g, " ");
}

function getDeviceIcon(deviceType) {
  const value = String(deviceType || "").toLowerCase();

  if (value.includes("tablet")) return Tablet;
  if (value.includes("mobile")) return Smartphone;

  return Monitor;
}

function toLocalDateTimeValue(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function InfoItem({ icon: Icon, label, value, copyable = false }) {
  const [copied, setCopied] = useState(false);

  const copyValue = async () => {
    if (!value || value === "Not available") return;

    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.warn("SPL LEADX: Copy failed:", error);
      setCopied(false);
    }
  };

  return (
    <div className="min-w-0 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
      <div className="mb-2 flex items-center gap-2 text-slate-500">
        {Icon && <Icon size={14} />}
        <span className="text-[10px] font-bold uppercase tracking-wider">
          {label}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 break-all text-xs font-semibold text-slate-200">
          {value || "Not available"}
        </p>

        {copyable && value && value !== "Not available" && (
          <button
            type="button"
            onClick={copyValue}
            className="shrink-0 rounded-lg p-1.5 text-slate-500 transition hover:bg-white/10 hover:text-yellow-300"
            title="Copy"
            aria-label={`Copy ${label}`}
          >
            {copied ? (
              <CheckCircle2 size={14} className="text-emerald-400" />
            ) : (
              <Copy size={14} />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-5 text-center">
      <div className="mb-3 rounded-2xl bg-white/5 p-3 text-slate-500">
        <Icon size={24} />
      </div>

      <p className="text-sm font-bold text-slate-300">{title}</p>

      <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function StatCard({ label, value, description, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-400">{label}</span>
        <Icon size={18} className={color} />
      </div>

      <p className="mt-3 text-2xl font-black text-white">{value}</p>

      <p className="mt-1 text-[10px] text-slate-500">{description}</p>
    </div>
  );
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loginHistory, setLoginHistory] = useState([]);
  const [statusHistory, setStatusHistory] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [usersLoading, setUsersLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [statusHistoryLoading, setStatusHistoryLoading] = useState(false);

  const [usersError, setUsersError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [statusHistoryError, setStatusHistoryError] = useState("");

  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);

  const [newStatus, setNewStatus] = useState("active");
  const [restrictionReason, setRestrictionReason] = useState("");
  const [blockedUntil, setBlockedUntil] = useState("");

  const [statusSaving, setStatusSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusError, setStatusError] = useState("");

  const loadUsers = useCallback(async () => {
    if (!supabase) {
      setUsersError("Supabase is not configured. Check your environment variables.");
      setUsersLoading(false);
      return;
    }

    setUsersLoading(true);
    setUsersError("");

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .order("created_at", { ascending: false })
        .limit(PAGE_SIZE);

      if (error) throw error;

      const rows = data || [];
      setUsers(rows);

      setSelectedUser((current) => {
        if (!rows.length) return null;

        if (current) {
          return rows.find((user) => user.id === current.id) || rows[0];
        }

        return rows[0];
      });
    } catch (error) {
      console.error("SPL LEADX: Admin users load failed:", error);
      setUsersError(error?.message || "Could not load users.");
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const loadLoginHistory = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setLoginHistory([]);
      setHistoryError("");
      setHistoryLoading(false);
      return;
    }

    setHistoryLoading(true);
    setHistoryError("");

    try {
      const { data, error } = await supabase
        .from("user_login_history")
        .select(HISTORY_COLUMNS)
        .eq("user_id", userId)
        .order("login_at", { ascending: false })
        .limit(HISTORY_LIMIT);

      if (error) throw error;

      setLoginHistory(data || []);
    } catch (error) {
      console.error("SPL LEADX: Login history load failed:", error);
      setLoginHistory([]);
      setHistoryError(
        error?.message || "Could not load login history. Check admin permissions."
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const loadStatusHistory = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setStatusHistory([]);
      setStatusHistoryError("");
      setStatusHistoryLoading(false);
      return;
    }

    setStatusHistoryLoading(true);
    setStatusHistoryError("");

    try {
      const { data, error } = await supabase
        .from("account_status_history")
        .select(STATUS_HISTORY_COLUMNS)
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(HISTORY_LIMIT);

      if (error) throw error;

      setStatusHistory(data || []);
    } catch (error) {
      console.error("SPL LEADX: Status history load failed:", error);
      setStatusHistory([]);
      setStatusHistoryError(
        error?.message || "Could not load account status history."
      );
    } finally {
      setStatusHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (!selectedUser?.id) {
      setLoginHistory([]);
      setStatusHistory([]);
      setHistoryError("");
      setStatusHistoryError("");
      return;
    }

    loadLoginHistory(selectedUser.id);
    loadStatusHistory(selectedUser.id);
  }, [selectedUser?.id, loadLoginHistory, loadStatusHistory]);

  useEffect(() => {
    if (!selectedUser) return;

    setNewStatus(selectedUser.account_status || "active");
    setRestrictionReason("");
    setBlockedUntil(toLocalDateTimeValue(selectedUser.blocked_until));
    setStatusMessage("");
    setStatusError("");
  }, [selectedUser?.id]);

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();

    return users.filter((user) => {
      const searchableValues = [
        user.full_legal_name,
        user.verified_legal_name,
        user.email,
        user.mobile_number,
        user.account_id,
        user.public_uid,
        user.referral_code,
      ];

      const matchesSearch =
        !term ||
        searchableValues.some((value) =>
          String(value || "").toLowerCase().includes(term)
        );

      const status = String(user.account_status || "unknown").toLowerCase();

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "unknown"
          ? !user.account_status
          : status === statusFilter);

      return matchesSearch && matchesStatus;
    });
  }, [users, search, statusFilter]);

  const activeCount = useMemo(
    () =>
      users.filter(
        (user) =>
          String(user.account_status || "").toLowerCase() === "active"
      ).length,
    [users]
  );

  const restrictedCount = useMemo(
    () =>
      users.filter((user) =>
        ["blocked", "temporary_blocked", "suspended"].includes(
          String(user.account_status || "").toLowerCase()
        )
      ).length,
    [users]
  );

  const pendingCount = useMemo(
    () =>
      users.filter((user) =>
        ["pending", "under_review"].includes(
          String(user.account_status || "").toLowerCase()
        )
      ).length,
    [users]
  );

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setMobileDetailsOpen(true);
  };

  const handleStatusUpdate = async (event) => {
    event.preventDefault();

    if (!supabase || !selectedUser?.id) {
      setStatusError("Please select a valid user.");
      return;
    }

    if (!STATUS_OPTIONS.some((option) => option.value === newStatus)) {
      setStatusError("Please select a valid account status.");
      return;
    }

    if (newStatus !== "active" && !restrictionReason.trim()) {
      setStatusError("Restriction reason is required.");
      return;
    }

    let expiryIso = null;

    if (newStatus === "temporary_blocked") {
      if (!blockedUntil) {
        setStatusError("Please select temporary block expiry date and time.");
        return;
      }

      const expiryDate = new Date(blockedUntil);

      if (
        Number.isNaN(expiryDate.getTime()) ||
        expiryDate.getTime() <= Date.now()
      ) {
        setStatusError("Expiry date and time must be in the future.");
        return;
      }

      expiryIso = expiryDate.toISOString();
    }

    const currentStatus = selectedUser.account_status || "active";

    if (
      currentStatus === newStatus &&
      (newStatus !== "temporary_blocked" ||
        new Date(selectedUser.blocked_until || 0).getTime() ===
          new Date(expiryIso || 0).getTime()) &&
      !restrictionReason.trim()
    ) {
      setStatusError("No status change detected.");
      return;
    }

    const confirmed = window.confirm(
      `Confirm account status change to "${formatStatus(newStatus)}" for ${
        selectedUser.account_id || selectedUser.email || "this user"
      }?`
    );

    if (!confirmed) return;

    setStatusSaving(true);
    setStatusError("");
    setStatusMessage("");

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-account-manager",
        {
          body: {
            user_id: selectedUser.id,
            new_status: newStatus,
            reason: restrictionReason.trim(),
            blocked_until: expiryIso,
          },
        }
      );

      if (error) {
        let message = error.message || "Account status update failed.";

        if (error.context && typeof error.context.json === "function") {
          try {
            const responseBody = await error.context.json();
            if (responseBody?.error) message = responseBody.error;
          } catch {
            // Keep the original function error message.
          }
        }

        throw new Error(message);
      }

      if (!data?.success) {
        throw new Error(data?.error || "Account status update failed.");
      }

      setStatusMessage("Account status updated successfully.");
      setRestrictionReason("");

      await loadUsers();
      await loadLoginHistory(selectedUser.id);
      await loadStatusHistory(selectedUser.id);
    } catch (error) {
      console.error("SPL LEADX: Account status update failed:", error);
      setStatusError(error?.message || "Could not update account status.");
    } finally {
      setStatusSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <section className="relative overflow-hidden rounded-3xl border border-yellow-400/15 bg-gradient-to-br from-[#1c2740] via-[#111a30] to-[#0d1525] p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-yellow-400/[0.08] blur-3xl" />

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-yellow-300">
              <ShieldCheck size={13} />
              Admin Control
            </div>

            <h1 className="text-2xl font-black text-white sm:text-3xl">
              User <span className="text-yellow-400">Management</span>
            </h1>

            <p className="mt-2 max-w-xl text-xs leading-5 text-slate-400 sm:text-sm">
              Manage registered partner profiles, account restrictions,
              account history and authenticated login activity.
            </p>
          </div>

          <button
            type="button"
            onClick={loadUsers}
            disabled={usersLoading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-yellow-400/20 bg-yellow-400/10 px-4 py-3 text-xs font-bold text-yellow-200 transition hover:bg-yellow-400/15 disabled:opacity-50 sm:self-center"
          >
            <RefreshCw
              size={15}
              className={usersLoading ? "animate-spin" : ""}
            />
            Refresh Users
          </button>
        </div>
      </section>

      {/* STATISTICS */}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <StatCard
          label="Total Users"
          value={usersLoading ? "—" : users.length}
          description={`Latest ${PAGE_SIZE} profiles`}
          icon={Users}
          color="text-yellow-300"
        />

        <StatCard
          label="Active Accounts"
          value={usersLoading ? "—" : activeCount}
          description="Status marked active"
          icon={CheckCircle2}
          color="text-emerald-300"
        />

        <StatCard
          label="Restricted Accounts"
          value={usersLoading ? "—" : restrictedCount}
          description="Blocked or suspended"
          icon={ShieldAlert}
          color="text-rose-300"
        />

        <StatCard
          label="Pending Accounts"
          value={usersLoading ? "—" : pendingCount}
          description="Pending or under review"
          icon={Clock3}
          color="text-amber-300"
        />
      </section>

      {/* USER LOAD ERROR */}

      {usersError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-bold">Unable to load users</p>
            <p className="mt-1 text-xs leading-5 text-rose-200/80">
              {usersError}
            </p>

            <button
              type="button"
              onClick={loadUsers}
              className="mt-3 text-xs font-bold underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* USERS AND DETAILS */}

      <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* USERS LIST */}

        <div className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#0d1525]">
          <div className="border-b border-white/10 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-white">Registered Users</h2>
                <p className="mt-1 text-[11px] text-slate-500">
                  Select a user to view profile and account controls
                </p>
              </div>

              <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] font-bold text-slate-300">
                {filteredUsers.length} results
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email, mobile, ID..."
                  className="w-full rounded-xl border border-white/10 bg-[#080f1d] py-3 pl-9 pr-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-yellow-400/40"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="rounded-xl border border-white/10 bg-[#080f1d] px-3 py-3 text-xs text-slate-300 outline-none focus:border-yellow-400/40"
                aria-label="Filter users by account status"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="temporary_blocked">Temporary Block</option>
                <option value="blocked">Permanent Block</option>
                <option value="suspended">Suspended</option>
                <option value="pending">Pending</option>
                <option value="under_review">Under review</option>
                <option value="unknown">Not specified</option>
              </select>
            </div>
          </div>

          <div className="max-h-[720px] space-y-2 overflow-y-auto p-3">
            {usersLoading ? (
              <div className="flex min-h-48 flex-col items-center justify-center text-slate-500">
                <RefreshCw size={22} className="animate-spin text-yellow-300" />
                <p className="mt-3 text-xs">Loading registered users...</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No users found"
                description={
                  users.length
                    ? "Try another search term or account status."
                    : "No profile records are available yet."
                }
              />
            ) : (
              filteredUsers.map((user) => {
                const isSelected = selectedUser?.id === user.id;

                return (
                  <button
                    type="button"
                    key={user.id}
                    onClick={() => handleSelectUser(user)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-yellow-400/30 bg-yellow-400/[0.08]"
                        : "border-white/[0.06] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-slate-700 to-slate-900 text-xs font-black text-yellow-200">
                      {user.avatar_url ? (
                        <img
                          src={user.avatar_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(user)
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-white">
                        {user.full_legal_name ||
                          user.verified_legal_name ||
                          "Name not provided"}
                      </p>

                      <p className="mt-1 truncate text-[11px] text-slate-400">
                        {user.email || user.mobile_number || "No contact details"}
                      </p>

                      <p className="mt-1 truncate text-[10px] text-slate-600">
                        {user.account_id ||
                          user.public_uid ||
                          "Account ID unavailable"}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span
                        className={`rounded-full border px-2 py-1 text-[9px] font-bold capitalize ${getStatusClass(
                          user.account_status
                        )}`}
                      >
                        {formatStatus(user.account_status)}
                      </span>

                      <ChevronRight
                        size={15}
                        className={
                          isSelected ? "text-yellow-300" : "text-slate-600"
                        }
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* SELECTED USER DETAILS */}

        <div
          className={`min-w-0 space-y-5 ${
            mobileDetailsOpen ? "block" : "hidden xl:block"
          }`}
        >
          {selectedUser ? (
            <>
              {/* PROFILE */}

              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1525]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-2">
                    <UserRound size={17} className="text-yellow-300" />
                    <h2 className="text-sm font-bold text-white">User Profile</h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setMobileDetailsOpen(false)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-white/5 hover:text-white xl:hidden"
                    aria-label="Close user details"
                  >
                    <X size={17} />
                  </button>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-yellow-400/20 bg-gradient-to-br from-slate-700 to-slate-950 text-lg font-black text-yellow-200">
                      {selectedUser.avatar_url ? (
                        <img
                          src={selectedUser.avatar_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(selectedUser)
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-lg font-black text-white">
                        {selectedUser.full_legal_name ||
                          selectedUser.verified_legal_name ||
                          "Name not provided"}
                      </h3>

                      <p className="mt-1 break-all text-xs text-slate-400">
                        {selectedUser.email || "Email not provided"}
                      </p>

                      <span
                        className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-[9px] font-bold capitalize ${getStatusClass(
                          selectedUser.account_status
                        )}`}
                      >
                        {formatStatus(selectedUser.account_status)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <InfoItem
                      icon={Hash}
                      label="Account ID"
                      value={selectedUser.account_id}
                      copyable
                    />

                    <InfoItem
                      icon={Fingerprint}
                      label="Public UID"
                      value={selectedUser.public_uid}
                      copyable
                    />

                    <InfoItem
                      icon={Gift}
                      label="Referral Code"
                      value={selectedUser.referral_code}
                      copyable
                    />

                    <InfoItem
                      icon={CalendarDays}
                      label="Registration Date"
                      value={formatDate(selectedUser.created_at)}
                    />

                    <InfoItem
                      icon={Mail}
                      label="Email"
                      value={selectedUser.email}
                      copyable
                    />

                    <InfoItem
                      icon={Phone}
                      label="Mobile Number"
                      value={selectedUser.mobile_number}
                      copyable
                    />

                    <InfoItem
                      icon={ShieldCheck}
                      label="Email Verification"
                      value={selectedUser.email_verified ? "Verified" : "Not verified"}
                    />

                    <InfoItem
                      icon={ShieldCheck}
                      label="Mobile Verification"
                      value={selectedUser.mobile_verified ? "Verified" : "Not verified"}
                    />

                    <InfoItem
                      icon={CalendarDays}
                      label="Date of Birth"
                      value={formatDate(
                        selectedUser.verified_dob || selectedUser.date_of_birth
                      )}
                    />

                    <InfoItem
                      icon={UserRound}
                      label="Gender"
                      value={selectedUser.gender}
                    />

                    <InfoItem
                      icon={MapPin}
                      label="Location"
                      value={[
                        selectedUser.city_village,
                        selectedUser.district_name,
                        selectedUser.state_name,
                        selectedUser.pin_code,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    />

                    <InfoItem
                      icon={Clock3}
                      label="Last Profile Update"
                      value={formatDateTime(selectedUser.updated_at)}
                    />

                    <InfoItem
                      icon={CalendarClock}
                      label="Temporary Block Expiry"
                      value={
                        selectedUser.blocked_until
                          ? formatDateTime(selectedUser.blocked_until)
                          : "Not applicable"
                      }
                    />

                    <InfoItem
                      icon={ShieldAlert}
                      label="Restriction Reason"
                      value={selectedUser.status_reason}
                    />
                  </div>
                </div>
              </div>

              {/* ACCOUNT STATUS CONTROLS */}

              <div className="overflow-hidden rounded-2xl border border-yellow-400/15 bg-[#0d1525]">
                <div className="flex items-center gap-2 border-b border-white/10 px-4 py-4 sm:px-5">
                  <Lock size={17} className="text-yellow-300" />

                  <div>
                    <h2 className="text-sm font-bold text-white">
                      Account Status Control
                    </h2>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Admin-authorized account restriction management
                    </p>
                  </div>
                </div>

                <form onSubmit={handleStatusUpdate} className="space-y-4 p-4 sm:p-5">
                  <div>
                    <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Select Account Status
                    </label>

                    <select
                      value={newStatus}
                      onChange={(event) => setNewStatus(event.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#080f1d] px-3 py-3 text-xs text-white outline-none focus:border-yellow-400/40"
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {newStatus === "temporary_blocked" && (
                    <div>
                      <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Temporary Block Expiry
                      </label>

                      <input
                        type="datetime-local"
                        value={blockedUntil}
                        onChange={(event) => setBlockedUntil(event.target.value)}
                        min={toLocalDateTimeValue(new Date())}
                        required
                        className="w-full rounded-xl border border-white/10 bg-[#080f1d] px-3 py-3 text-xs text-white outline-none focus:border-yellow-400/40"
                      />

                      <p className="mt-2 text-[10px] text-slate-500">
                        Select the date and time when this temporary restriction should end.
                      </p>
                    </div>
                  )}

                  {newStatus !== "active" && (
                    <div>
                      <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Reason for Restriction *
                      </label>

                      <textarea
                        value={restrictionReason}
                        onChange={(event) =>
                          setRestrictionReason(event.target.value)
                        }
                        rows={3}
                        maxLength={1000}
                        required
                        placeholder="Enter the reason for this account restriction..."
                        className="w-full resize-y rounded-xl border border-white/10 bg-[#080f1d] px-3 py-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-yellow-400/40"
                      />

                      <p className="mt-1 text-right text-[10px] text-slate-600">
                        {restrictionReason.length}/1000
                      </p>
                    </div>
                  )}

                  {newStatus === "active" && (
                    <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.05] p-3 text-xs text-emerald-200">
                      <Unlock size={15} className="mb-2" />
                      This action will set the account status to Active and clear the restriction reason.
                    </div>
                  )}

                  {statusError && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-200">
                      <AlertCircle size={15} className="mt-0.5 shrink-0" />
                      <span>{statusError}</span>
                    </div>
                  )}

                  {statusMessage && (
                    <div className="flex items-start gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                      <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                      <span>{statusMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={statusSaving}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-yellow-400/20 bg-yellow-400/10 px-4 py-3 text-xs font-bold text-yellow-200 transition hover:bg-yellow-400/15 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {statusSaving ? (
                      <RefreshCw size={15} className="animate-spin" />
                    ) : newStatus === "active" ? (
                      <Unlock size={15} />
                    ) : newStatus === "temporary_blocked" ? (
                      <CalendarClock size={15} />
                    ) : newStatus === "blocked" ? (
                      <Ban size={15} />
                    ) : (
                      <ShieldAlert size={15} />
                    )}

                    {statusSaving ? "Updating Account..." : "Update Account Status"}
                  </button>

                  <p className="text-[10px] leading-5 text-slate-600">
                    Every successful status change is recorded in account status history.
                    The server verifies the admin session and permission.
                  </p>
                </form>
              </div>

              {/* ACCOUNT STATUS HISTORY */}

              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1525]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
                  <div className="flex items-center gap-2">
                    <History size={17} className="text-yellow-300" />
                    <div>
                      <h2 className="text-sm font-bold text-white">
                        Account Status History
                      </h2>
                      <p className="mt-1 text-[10px] text-slate-500">
                        Previous account status changes
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => loadStatusHistory(selectedUser.id)}
                    disabled={statusHistoryLoading}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[10px] font-bold text-slate-300 transition hover:border-yellow-400/30 hover:text-yellow-200 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={13}
                      className={statusHistoryLoading ? "animate-spin" : ""}
                    />
                    Refresh
                  </button>
                </div>

                <div className="p-4 sm:p-5">
                  {statusHistoryError && (
                    <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-200">
                      <AlertCircle size={15} className="mt-0.5 shrink-0" />
                      <span>{statusHistoryError}</span>
                    </div>
                  )}

                  {statusHistoryLoading ? (
                    <div className="flex min-h-28 items-center justify-center text-xs text-slate-500">
                      <RefreshCw size={18} className="mr-2 animate-spin text-yellow-300" />
                      Loading status history...
                    </div>
                  ) : statusHistory.length === 0 ? (
                    <EmptyState
                      icon={History}
                      title="No status changes yet"
                      description="Account status changes will appear here after an admin updates the account."
                    />
                  ) : (
                    <div className="space-y-3">
                      {statusHistory.map((record) => (
                        <div
                          key={record.id}
                          className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 sm:p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-full border px-2 py-1 text-[9px] font-bold capitalize ${getStatusClass(
                                  record.old_status
                                )}`}
                              >
                                {formatStatus(record.old_status || "Initial")}
                              </span>

                              <ChevronRight size={13} className="text-slate-600" />

                              <span
                                className={`rounded-full border px-2 py-1 text-[9px] font-bold capitalize ${getStatusClass(
                                  record.new_status
                                )}`}
                              >
                                {formatStatus(record.new_status)}
                              </span>
                            </div>

                            <span className="text-[10px] text-slate-500">
                              {formatDateTime(record.created_at)}
                            </span>
                          </div>

                          {record.reason && (
                            <p className="mt-3 break-words text-xs leading-5 text-slate-300">
                              <span className="font-bold text-slate-500">
                                Reason:{" "}
                              </span>
                              {record.reason}
                            </p>
                          )}

                          <p className="mt-2 break-all text-[10px] text-slate-600">
                            Admin ID: {record.changed_by || "Not available"}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* LOGIN HISTORY */}

              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1525]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
                  <div className="flex items-center gap-2">
                    <History size={17} className="text-yellow-300" />

                    <div>
                      <h2 className="text-sm font-bold text-white">
                        Login History
                      </h2>

                      <p className="mt-1 text-[10px] text-slate-500">
                        Latest {HISTORY_LIMIT} authenticated login records
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => loadLoginHistory(selectedUser.id)}
                    disabled={historyLoading}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[10px] font-bold text-slate-300 transition hover:border-yellow-400/30 hover:text-yellow-200 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={13}
                      className={historyLoading ? "animate-spin" : ""}
                    />
                    Refresh
                  </button>
                </div>

                <div className="p-4 sm:p-5">
                  {historyError && (
                    <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-200">
                      <AlertCircle size={15} className="mt-0.5 shrink-0" />
                      <span>{historyError}</span>
                    </div>
                  )}

                  {historyLoading ? (
                    <div className="flex min-h-36 flex-col items-center justify-center text-slate-500">
                      <RefreshCw size={20} className="animate-spin text-yellow-300" />
                      <p className="mt-3 text-xs">Loading login history...</p>
                    </div>
                  ) : loginHistory.length === 0 ? (
                    <EmptyState
                      icon={History}
                      title="No login history"
                      description="No login records have been saved for this user yet."
                    />
                  ) : (
                    <div className="space-y-3">
                      {loginHistory.map((record, index) => {
                        const RecordDeviceIcon = getDeviceIcon(record.device_type);

                        return (
                          <div
                            key={record.id}
                            className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 sm:p-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="rounded-xl border border-yellow-400/15 bg-yellow-400/10 p-2.5 text-yellow-300">
                                  <RecordDeviceIcon size={18} />
                                </div>

                                <div>
                                  <p className="text-xs font-bold text-white">
                                    {record.device_type || "Unknown device"}
                                  </p>

                                  <p className="mt-1 text-[10px] text-slate-500">
                                    Login #{loginHistory.length - index}
                                  </p>
                                </div>
                              </div>

                              <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[9px] font-bold text-emerald-300">
                                Recorded
                              </span>
                            </div>

                            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <InfoItem
                                icon={Globe}
                                label="IP Address"
                                value={record.ip_address || "Not provided by proxy"}
                                copyable
                              />

                              <InfoItem
                                icon={Monitor}
                                label="Browser"
                                value={record.browser}
                              />

                              <InfoItem
                                icon={Laptop}
                                label="Operating System"
                                value={record.operating_system}
                              />

                              <InfoItem
                                icon={Clock3}
                                label="Login Time (IST)"
                                value={formatDateTime(record.login_at)}
                              />
                            </div>

                            {record.user_agent && (
                              <div className="mt-2 rounded-xl border border-white/[0.06] bg-black/10 p-3">
                                <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                                  User Agent
                                </p>

                                <p className="break-all text-[10px] leading-5 text-slate-400">
                                  {record.user_agent}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <EmptyState
              icon={UserRound}
              title="Select a user"
              description="Choose a registered user from the list to view their profile and account controls."
            />
          )}
        </div>
      </section>

      <p className="px-1 text-[10px] leading-5 text-slate-600">
        Privacy notice: Login history is displayed only to authorized admin
        accounts. Timestamps are shown in Indian Standard Time (IST).
      </p>
    </div>
  );
}
