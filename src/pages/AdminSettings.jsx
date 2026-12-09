
import React, { useCallback, useEffect, useState } from "react";
import {
  Settings,
  Building2,
  ShieldCheck,
  Bell,
  Wrench,
  Save,
  RefreshCw,
  History,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ToggleLeft,
  ToggleRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  FileText,
  RotateCcw,
  Search,
  Filter,
  Download,
  CalendarDays,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";

const DEFAULT_SETTINGS = [
  { key: "platform_name", label: "Platform Name", description: "Your platform's display name.", category: "platform", type: "text" },
  { key: "platform_tagline", label: "Platform Tagline", description: "Short description of your platform.", category: "platform", type: "text" },
  { key: "support_email", label: "Support Email", description: "Official support email address.", category: "platform", type: "email" },
  { key: "support_phone", label: "Support Phone", description: "Official support contact number.", category: "platform", type: "text" },
  { key: "registration_enabled", label: "User Registration", description: "Allow new users to register.", category: "access", type: "boolean" },
  { key: "maintenance_mode", label: "Maintenance Mode", description: "Enable platform maintenance mode.", category: "operations", type: "boolean" },
  { key: "maintenance_message", label: "Maintenance Message", description: "Message displayed during maintenance.", category: "operations", type: "text" },
  { key: "email_notifications_enabled", label: "Email Notifications", description: "Enable platform email notifications.", category: "notifications", type: "boolean" },
  { key: "in_app_notifications_enabled", label: "In-App Notifications", description: "Enable in-app notifications.", category: "notifications", type: "boolean" },
  { key: "admin_approval_required", label: "Admin Approval", description: "Require admin approval for applicable operations.", category: "security", type: "boolean" },
];

const SECTIONS = [
  { id: "platform", label: "Platform", icon: Building2 },
  { id: "access", label: "Access Control", icon: Lock },
  { id: "operations", label: "Operations", icon: Wrench },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: ShieldCheck },
];

const AUDIT_PAGE_SIZE = 10;
const AUDIT_EXPORT_BATCH_SIZE = 100;

const EMPTY_FILTERS = {
  settingKey: "",
  actorId: "",
  from: "",
  to: "",
  sortOrder: "desc",
};

const inputClass =
  "w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

const formatDate = (value) => {
  if (!value) return "Unknown date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatAuditValue = (value) => {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "Enabled" : "Disabled";
  return JSON.stringify(value, null, 2);
};

const isValidUuid = (value) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value
  );

const getDateStart = (date) => {
  if (!date) return null;
  return new Date(`${date}T00:00:00`).toISOString();
};

const getDateEnd = (date) => {
  if (!date) return null;
  return new Date(`${date}T23:59:59.999`).toISOString();
};

const getAuditRpcFilters = (filters = EMPTY_FILTERS) => ({
  p_setting_key: filters.settingKey.trim() || null,
  p_actor_id: filters.actorId.trim() || null,
  p_from: getDateStart(filters.from),
  p_to: getDateEnd(filters.to),
  p_sort_order: filters.sortOrder,
});

const csvCell = (value) => {
  let text = "";

  if (value === null || value === undefined) {
    text = "";
  } else if (typeof value === "object") {
    text = JSON.stringify(value);
  } else {
    text = String(value);
  }

  return `"${text.replace(/"/g, '""')}"`;
};

export default function AdminSettings() {
  const [settings, setSettings] = useState({});
  const [originalSettings, setOriginalSettings] = useState({});
  const [activeSection, setActiveSection] = useState("platform");
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Audit states
  const [audit, setAudit] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditExporting, setAuditExporting] = useState(false);
  const [auditError, setAuditError] = useState("");
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage, setAuditPage] = useState(0);
  const [showAudit, setShowAudit] = useState(false);

  // Editable and applied filters are separate.
  const [auditFilters, setAuditFilters] = useState(EMPTY_FILTERS);
  const [appliedAuditFilters, setAppliedAuditFilters] =
    useState(EMPTY_FILTERS);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "admin_get_platform_settings"
      );

      if (rpcError) throw rpcError;

      if (!Array.isArray(data?.settings)) {
        throw new Error("Invalid settings response from server.");
      }

      const values = {};

      data.settings.forEach((item) => {
        values[item.key] = item.value;
      });

      setSettings(values);
      setOriginalSettings(values);
    } catch (err) {
      setError(err.message || "Unable to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAudit = useCallback(
    async (page = 0, filters = EMPTY_FILTERS) => {
      setAuditLoading(true);
      setAuditError("");

      try {
        const safePage = Math.max(0, page);

        const { data, error: rpcError } = await supabase.rpc(
          "admin_get_settings_audit",
          {
            p_limit: AUDIT_PAGE_SIZE,
            p_offset: safePage * AUDIT_PAGE_SIZE,
            ...getAuditRpcFilters(filters),
          }
        );

        if (rpcError) throw rpcError;

        if (!data || data.success !== true) {
          throw new Error("Invalid audit history response.");
        }

        if (!Array.isArray(data.records)) {
          throw new Error("Audit records are not available.");
        }

        setAudit(data.records);
        setAuditTotal(Number(data.total) || 0);
        setAuditPage(safePage);
      } catch (err) {
        setAudit([]);
        setAuditTotal(0);
        setAuditError(err.message || "Unable to load audit history.");
      } finally {
        setAuditLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadSettings();
    loadAudit(0, EMPTY_FILTERS);
  }, [loadSettings, loadAudit]);

  const updateValue = (key, value) => {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setSuccess("");
    setError("");
  };

  const hasChanges = DEFAULT_SETTINGS.some(
    (item) => settings[item.key] !== originalSettings[item.key]
  );

  const changedCount = DEFAULT_SETTINGS.filter(
    (item) => settings[item.key] !== originalSettings[item.key]
  ).length;

  const saveSettings = async () => {
    if (!hasChanges) return;

    if (!reason.trim()) {
      setError("Please enter a reason for changing settings.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const changed = DEFAULT_SETTINGS.filter(
        (item) => settings[item.key] !== originalSettings[item.key]
      );

      for (const item of changed) {
        const { error: rpcError } = await supabase.rpc(
          "admin_update_platform_setting",
          {
            p_setting_key: item.key,
            p_setting_value: settings[item.key],
            p_reason: reason.trim(),
          }
        );

        if (rpcError) throw rpcError;
      }

      await loadSettings();
      await loadAudit(0, appliedAuditFilters);

      setReason("");
      setSuccess("Platform settings saved successfully.");
    } catch (err) {
      await loadSettings();
      await loadAudit(0, appliedAuditFilters);
      setError(err.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleRefresh = async () => {
    await loadSettings();

    if (showAudit) {
      await loadAudit(auditPage, appliedAuditFilters);
    }
  };

  const toggleAudit = () => {
    const nextState = !showAudit;
    setShowAudit(nextState);

    if (nextState) {
      loadAudit(0, appliedAuditFilters);
    }
  };

  const updateAuditFilter = (key, value) => {
    setAuditFilters((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const applyAuditFilters = async () => {
    const actorId = auditFilters.actorId.trim();

    if (actorId && !isValidUuid(actorId)) {
      setAuditError("Please enter a valid Admin Actor UUID.");
      return;
    }

    if (
      auditFilters.from &&
      auditFilters.to &&
      auditFilters.from > auditFilters.to
    ) {
      setAuditError("From date cannot be later than To date.");
      return;
    }

    setAuditError("");
    setAppliedAuditFilters({ ...auditFilters });
    await loadAudit(0, auditFilters);
  };

  const resetAuditFilters = async () => {
    setAuditFilters({ ...EMPTY_FILTERS });
    setAppliedAuditFilters({ ...EMPTY_FILTERS });
    setAuditError("");
    await loadAudit(0, EMPTY_FILTERS);
  };

  const exportAuditCsv = async () => {
    setAuditExporting(true);
    setAuditError("");

    try {
      const rows = [];
      let offset = 0;
      let total = 0;

      do {
        const { data, error: rpcError } = await supabase.rpc(
          "admin_get_settings_audit",
          {
            p_limit: AUDIT_EXPORT_BATCH_SIZE,
            p_offset: offset,
            ...getAuditRpcFilters(appliedAuditFilters),
          }
        );

        if (rpcError) throw rpcError;

        if (!data || data.success !== true || !Array.isArray(data.records)) {
          throw new Error("Unable to retrieve audit records for export.");
        }

        total = Number(data.total) || 0;

        if (data.records.length === 0) break;

        rows.push(...data.records);
        offset += data.records.length;
      } while (offset < total);

      if (rows.length === 0) {
        setAuditError("There are no audit records to export.");
        return;
      }

      const headers = [
        "Record ID",
        "Admin Actor ID",
        "Setting Key",
        "Previous Value",
        "New Value",
        "Change Reason",
        "Created At",
      ];

      const csvRows = rows.map((record) =>
        [
          record.id,
          record.actor_id,
          record.setting_key,
          record.old_value,
          record.new_value,
          record.change_reason,
          record.created_at,
        ]
          .map(csvCell)
          .join(",")
      );

      const csvContent = [
        headers.map(csvCell).join(","),
        ...csvRows,
      ].join("\r\n");

      const blob = new Blob(["\uFEFF", csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `spl-leadx-audit-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
      setSuccess(`Audit CSV exported successfully (${rows.length} records).`);
    } catch (err) {
      setAuditError(err.message || "Unable to export audit records.");
    } finally {
      setAuditExporting(false);
    }
  };

  const currentSection = DEFAULT_SETTINGS.filter(
    (item) => item.category === activeSection
  );

  const totalAuditPages = Math.ceil(auditTotal / AUDIT_PAGE_SIZE);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-slate-950 text-white">
        <Loader2 className="mr-3 animate-spin" size={24} />
        Loading platform settings...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-white sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-blue-400">
              <Settings size={18} />
              <span className="text-xs font-bold uppercase tracking-[0.2em]">
                Platform Control Center
              </span>
            </div>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Admin Settings
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Manage your SPL LeadX platform configuration.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={toggleAudit}
              className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm transition ${
                showAudit
                  ? "border-blue-500 bg-blue-500/10 text-blue-300"
                  : "border-slate-700 hover:bg-slate-800"
              }`}
            >
              <History size={17} />
              Audit History
            </button>

            <button
              onClick={handleRefresh}
              disabled={loading || saving}
              className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw size={17} />
              Refresh
            </button>
          </div>
        </div>

        {/* Status cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Total Settings</span>
              <Settings className="text-blue-400" />
            </div>
            <p className="mt-3 text-3xl font-bold">10</p>
            <p className="mt-1 text-xs text-slate-500">Configured controls</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Pending Changes</span>
              <AlertCircle className="text-amber-400" />
            </div>
            <p className="mt-3 text-3xl font-bold">{changedCount}</p>
            <p className="mt-1 text-xs text-slate-500">Unsaved modifications</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Connection</span>
              <CheckCircle2 className="text-emerald-400" />
            </div>
            <p className="mt-3 text-xl font-bold text-emerald-400">
              Connected
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Protected Supabase RPC
            </p>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
            <CheckCircle2 size={19} />
            <span>{success}</span>
          </div>
        )}

        {/* Settings navigation */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[250px_1fr]">
          <aside className="h-fit rounded-2xl border border-slate-800 bg-slate-900 p-3">
            <p className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              Configuration
            </p>

            <div className="space-y-1">
              {SECTIONS.map((section) => {
                const Icon = section.icon;
                const active = activeSection === section.id;

                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                      active
                        ? "bg-blue-600 text-white"
                        : "text-slate-400 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <Icon size={18} />
                    {section.label}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Settings panel */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">
                  {SECTIONS.find((s) => s.id === activeSection)?.label}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Configure {activeSection} settings.
                </p>
              </div>
              <ShieldCheck className="text-blue-400" size={25} />
            </div>

            <div className="space-y-5">
              {currentSection.map((item) => {
                const isBoolean = item.type === "boolean";

                return (
                  <div
                    key={item.key}
                    className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-5 last:border-0 sm:flex-row sm:items-center"
                  >
                    <div className="max-w-xl">
                      <label className="font-semibold">{item.label}</label>
                      <p className="mt-1 text-sm text-slate-400">
                        {item.description}
                      </p>
                    </div>

                    <div className="w-full sm:max-w-sm">
                      {isBoolean ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateValue(item.key, !settings[item.key])
                          }
                          className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium ${
                            settings[item.key]
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                              : "border-slate-700 bg-slate-950 text-slate-400"
                          }`}
                        >
                          <span>
                            {settings[item.key] ? "Enabled" : "Disabled"}
                          </span>
                          {settings[item.key] ? (
                            <ToggleRight size={24} />
                          ) : (
                            <ToggleLeft size={24} />
                          )}
                        </button>
                      ) : (
                        <input
                          type={item.type}
                          value={settings[item.key] ?? ""}
                          onChange={(event) =>
                            updateValue(item.key, event.target.value)
                          }
                          className={inputClass}
                          placeholder={`Enter ${item.label.toLowerCase()}`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Save area */}
            <div className="mt-7 space-y-4 rounded-xl border border-slate-800 bg-slate-950 p-4">
              <div>
                <label className="text-sm font-semibold">Change Reason</label>
                <p className="mt-1 text-xs text-slate-500">
                  Required for the settings audit trail.
                </p>
              </div>

              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={2}
                placeholder="Why are you changing these settings?"
                className={inputClass}
              />

              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <span className="text-xs text-slate-500">
                  {changedCount} unsaved change(s)
                </span>

                <button
                  onClick={saveSettings}
                  disabled={!hasChanges || saving || !reason.trim()}
                  className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {saving ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Save size={18} />
                  )}
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Audit History */}
        {showAudit && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-500/10 p-3">
                  <History className="text-blue-400" size={23} />
                </div>

                <div>
                  <h2 className="text-xl font-bold">Settings Audit History</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Search, filter, review and export configuration changes.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={exportAuditCsv}
                  disabled={auditExporting || auditLoading || auditTotal === 0}
                  className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 px-4 py-3 text-sm text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-40"
                >
                  {auditExporting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Download size={16} />
                  )}
                  {auditExporting ? "Exporting..." : "Export CSV"}
                </button>

                <button
                  onClick={() => loadAudit(auditPage, appliedAuditFilters)}
                  disabled={auditLoading}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm hover:bg-slate-800 disabled:opacity-50"
                >
                  {auditLoading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <RotateCcw size={16} />
                  )}
                  Refresh
                </button>
              </div>
            </div>

            {/* Advanced filters */}
            <div className="mb-6 rounded-xl border border-slate-800 bg-slate-950 p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <Filter size={18} className="text-blue-400" />
                <h3 className="font-semibold">Advanced Audit Filters</h3>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-400">
                    Setting Key
                  </label>
                  <div className="relative">
                    <Search
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      type="text"
                      value={auditFilters.settingKey}
                      onChange={(event) =>
                        updateAuditFilter("settingKey", event.target.value)
                      }
                      placeholder="e.g. maintenance_mode"
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-400">
                    Admin Actor UUID
                  </label>
                  <div className="relative">
                    <User
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      type="text"
                      value={auditFilters.actorId}
                      onChange={(event) =>
                        updateAuditFilter("actorId", event.target.value)
                      }
                      placeholder="Enter admin UUID"
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
                    <CalendarDays size={14} />
                    From Date
                  </label>
                  <input
                    type="date"
                    value={auditFilters.from}
                    onChange={(event) =>
                      updateAuditFilter("from", event.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
                    <CalendarDays size={14} />
                    To Date
                  </label>
                  <input
                    type="date"
                    value={auditFilters.to}
                    onChange={(event) =>
                      updateAuditFilter("to", event.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-xs font-semibold text-slate-400">
                    Sort Order
                  </label>
                  <select
                    value={auditFilters.sortOrder}
                    onChange={(event) =>
                      updateAuditFilter("sortOrder", event.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="desc">Newest First</option>
                    <option value="asc">Oldest First</option>
                  </select>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <button
                  onClick={applyAuditFilters}
                  disabled={auditLoading}
                  className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500 disabled:opacity-50"
                >
                  <Search size={17} />
                  Apply Filters
                </button>

                <button
                  onClick={resetAuditFilters}
                  disabled={auditLoading}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-5 py-3 text-sm hover:bg-slate-800 disabled:opacity-50"
                >
                  <X size={17} />
                  Reset Filters
                </button>
              </div>

              <p className="mt-3 text-xs text-slate-500">
                Filters are applied when you press Apply Filters. CSV export
                includes all records matching the applied filters.
              </p>
            </div>

            {/* Audit summary */}
            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <p className="text-xs text-slate-500">Matching Audit Records</p>
                <p className="mt-2 text-2xl font-bold">{auditTotal}</p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <p className="text-xs text-slate-500">Current Page</p>
                <p className="mt-2 text-2xl font-bold">
                  {auditTotal === 0 ? 0 : auditPage + 1}
                  <span className="ml-1 text-sm font-normal text-slate-500">
                    / {totalAuditPages}
                  </span>
                </p>
              </div>
            </div>

            {/* Audit error */}
            {auditError && (
              <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                <AlertCircle size={19} />
                <span>{auditError}</span>
              </div>
            )}

            {/* Audit loading */}
            {auditLoading ? (
              <div className="flex min-h-48 items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-sm text-slate-400">
                <Loader2 size={21} className="mr-3 animate-spin" />
                Loading audit records...
              </div>
            ) : auditError ? null : audit.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950 p-10 text-center">
                <History size={35} className="mx-auto mb-3 text-slate-600" />
                <h3 className="font-semibold text-slate-300">
                  No Audit Records Found
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Try changing your filters or save a platform setting to
                  create an audit record.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {audit.map((record) => (
                  <article
                    key={record.id}
                    className="rounded-xl border border-slate-800 bg-slate-950 p-4 sm:p-5"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-blue-500/10 p-2">
                          <Settings size={19} className="text-blue-400" />
                        </div>

                        <div>
                          <h3 className="font-semibold text-white">
                            {record.setting_key
                              ?.replaceAll("_", " ")
                              .replace(/\b\w/g, (c) => c.toUpperCase())}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            Record ID: {record.id}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Clock size={14} />
                        {formatDate(record.created_at)}
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-4">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-red-300">
                          Previous Value
                        </p>
                        <pre className="whitespace-pre-wrap break-words text-sm text-slate-300">
                          {formatAuditValue(record.old_value)}
                        </pre>
                      </div>

                      <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                          New Value
                        </p>
                        <pre className="whitespace-pre-wrap break-words text-sm text-slate-300">
                          {formatAuditValue(record.new_value)}
                        </pre>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div className="rounded-lg border border-slate-800 p-3">
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
                          <User size={14} />
                          Admin Actor ID
                        </div>
                        <p className="break-all text-xs text-slate-300">
                          {record.actor_id || "Unavailable"}
                        </p>
                      </div>

                      <div className="rounded-lg border border-slate-800 p-3">
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
                          <FileText size={14} />
                          Change Reason
                        </div>
                        <p className="whitespace-pre-wrap break-words text-sm text-slate-300">
                          {record.change_reason || "No reason provided"}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Pagination */}
            {!auditLoading && !auditError && auditTotal > 0 && (
              <div className="mt-6 flex flex-col justify-between gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:items-center">
                <p className="text-xs text-slate-500">
                  Showing {auditPage * AUDIT_PAGE_SIZE + 1} -{" "}
                  {Math.min((auditPage + 1) * AUDIT_PAGE_SIZE, auditTotal)} of{" "}
                  {auditTotal} records
                </p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      loadAudit(auditPage - 1, appliedAuditFilters)
                    }
                    disabled={auditPage <= 0 || auditLoading}
                    className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={17} />
                    Previous
                  </button>

                  <button
                    onClick={() =>
                      loadAudit(auditPage + 1, appliedAuditFilters)
                    }
                    disabled={
                      auditPage + 1 >= totalAuditPages || auditLoading
                    }
                    className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Security note */}
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-xs leading-6 text-slate-400">
          <ShieldCheck className="mr-2 inline text-blue-400" size={15} />
          Settings and audit records are accessed through protected Supabase
          RPC functions. Direct client access to the settings tables remains
          restricted. Maintenance and registration enforcement across the
          application must be integrated separately.
        </div>
      </div>
    </div>
  );
}
