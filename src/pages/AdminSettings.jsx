
import React, { useCallback, useEffect, useRef, useState } from "react";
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
  ArrowRight,
} from "lucide-react";
import { supabase } from "../lib/supabase";

const DEFAULT_SETTINGS = [
  { key: "platform_name", label: "Platform Name", description: "Your platform's display name.", category: "platform", type: "text" },
  { key: "platform_tagline", label: "Platform Tagline", description: "Short description of your platform.", category: "platform", type: "text" },
  { key: "support_email", label: "Support Email", description: "Official support email address.", category: "platform", type: "email" },
  { key: "support_phone", label: "Support Phone", description: "Official support contact number.", category: "platform", type: "text" },
  { key: "registration_enabled", label: "User Registration", description: "Allow new registrations when maintenance is off. Server enforced.", category: "access", type: "boolean" },
  { key: "maintenance_mode", label: "Maintenance Mode", description: "Pause new registrations and lead submissions; existing accounts and wallets remain accessible.", category: "operations", type: "boolean" },
  { key: "maintenance_message", label: "Maintenance Message", description: "Message displayed during maintenance.", category: "operations", type: "text" },
  { key: "email_notifications_enabled", label: "Email Notification Preference", description: "Optional email delivery preference. Resend sandbox tests are available in Notification Center; live sending requires a verified domain. Sign-in and security emails are unaffected.", category: "notifications", type: "boolean" },
  { key: "in_app_notifications_enabled", label: "Optional In-App Notices", description: "Allow new general and announcement notices. Wallet, warning and system alerts remain enabled.", category: "notifications", type: "boolean" },
  { key: "admin_approval_required", label: "Admin Approval Preference", description: "Approval configuration only. Financial and lead review safeguards remain mandatory.", category: "security", type: "boolean" },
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
  "w-full min-w-0 rounded-xl border border-white/15 bg-[#090e1b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/20 disabled:opacity-60";
const secondaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-yellow-400/40 hover:text-yellow-200 disabled:cursor-not-allowed disabled:opacity-40";
const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40";
const sectionDetails = {
  platform: "Brand identity and official support channels.",
  access: "Registration configuration.",
  operations: "Maintenance configuration and partner messaging.",
  notifications: "Email and in-app notification preferences.",
  security: "Approval configuration for applicable operations.",
};
const isSettingValue = (item, value) =>
  item.type === "boolean" ? typeof value === "boolean" : typeof value === "string";
const settingError = (item, value) => {
  if (!isSettingValue(item, value)) return "Setting value is unavailable.";
  if (item.type === "email" && value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return "Enter a valid email address.";
  if (item.key === "platform_name" && !value.trim()) return "Platform name cannot be empty.";
  return "";
};

const formatDate = (value) => {
  if (!value) return "Unknown date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }) + " IST";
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
  return new Date(`${date}T00:00:00+05:30`).toISOString();
};

const getDateEnd = (date) => {
  if (!date) return null;
  return new Date(`${date}T23:59:59.999+05:30`).toISOString();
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

  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) text = "'"+text;
  return `"${text.replace(/"/g, '""')}"`;
};

export default function AdminSettings() {
  const [settings, setSettings] = useState({});
  const [originalSettings, setOriginalSettings] = useState({});
  const [activeSection, setActiveSection] = useState("platform");
  const [reason, setReason] = useState("");
  const [metadata, setMetadata] = useState({});
  const [connected, setConnected] = useState(false);
  const [checkedAt, setCheckedAt] = useState(null);
  const [search, setSearch] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const saveLock = useRef(false);
  const auditRequestId = useRef(0);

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
    setConnected(false);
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
      const records = {};
      for (const item of data.settings) {
        if (!item || typeof item !== "object") continue;
        const field = DEFAULT_SETTINGS.find((candidate) => candidate.key === item.setting_key);
        if (!field || !isSettingValue(field, item.setting_value)) continue;
        if (Object.hasOwn(values, field.key)) throw new Error("Duplicate setting received from server.");
        values[field.key] = item.setting_value;
        records[field.key] = { editable: item.is_editable === true, updatedAt: item.updated_at };
      }
      setSettings(values);
      setOriginalSettings(values);
      setMetadata(records);
      setCheckedAt(data.generated_at || new Date().toISOString());
      setConnected(true);
      return values;
    } catch (err) {
      setConnected(false);
      setError(err.message || "Unable to load settings.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAudit = useCallback(
    async (page = 0, filters = EMPTY_FILTERS) => {
      const requestId = ++auditRequestId.current;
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

        if (requestId !== auditRequestId.current) return;
        setAudit(data.records);
        setAuditTotal(Number(data.total) || 0);
        setAuditPage(safePage);
      } catch (err) {
        if (requestId !== auditRequestId.current) return;
        setAudit([]);
        setAuditTotal(0);
        setAuditError(err.message || "Unable to load audit history.");
      } finally {
        if (requestId === auditRequestId.current) setAuditLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadSettings();
    loadAudit(0, EMPTY_FILTERS);
  }, [loadSettings, loadAudit]);

  const updateValue = (key, value) => {
    if (saveLock.current || !connected || !metadata[key]?.editable) return;
    setSettings((current) => ({ ...current, [key]: value }));
    setReviewing(false);

    setSuccess("");
    setError("");
  };

  const changed = DEFAULT_SETTINGS.filter((item) =>
    metadata[item.key]?.editable && settings[item.key] !== originalSettings[item.key]
  );
  const changedCount = changed.length;
  const hasChanges = changedCount > 0;
  const invalidChanges = changed.filter((item) => settingError(item, settings[item.key]));
  const canSave = connected && hasChanges && invalidChanges.length === 0 && reason.trim() && !saving;
  const availableCount = DEFAULT_SETTINGS.filter((item) => metadata[item.key]).length;

  useEffect(() => {
    if (!hasChanges) return;
    const warn = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasChanges]);

  const discardChanges = () => {
    if (saveLock.current) return;
    setSettings({ ...originalSettings });
    setReason("");
    setReviewing(false);
    setError("");
    setSuccess("");
  };

  const saveSettings = async () => {
    if (!canSave || !reviewing || saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    setError("");
    setSuccess("");
    const saved = [];
    try {
      for (const item of changed) {
        const { data, error: rpcError } = await supabase.rpc(
          "admin_update_platform_setting",
          {
            p_setting_key: item.key,
            p_setting_value: settings[item.key],
            p_reason: reason.trim(),
          }
        );
        if (rpcError) throw rpcError;
        if (data?.success !== true || data.setting_key !== item.key || data.new_value !== settings[item.key]) {
          throw new Error("Server did not confirm the expected update. Reload before retrying.");
        }
        saved.push(item.key);
        setOriginalSettings((current) => ({ ...current, [item.key]: data.new_value }));
        setSettings((current) => ({ ...current, [item.key]: data.new_value }));
        setMetadata((current) => ({
          ...current, [item.key]: { ...current[item.key], updatedAt: null },
        }));
      }
      const reloaded = await loadSettings();
      setReason("");
      if (reloaded && changed.every((item) => reloaded[item.key] === settings[item.key])) {
        setSuccess("All changes saved and verified.");
      } else if (reloaded) {
        setError("Updates were acknowledged but stored values differ from your submitted changes. Review the latest values before making changes.");
      } else {
        setSuccess("All updates were acknowledged. Refresh to verify the latest stored values.");
      }
    } catch (err) {
      setConnected(false);
      setError(`${saved.length} of ${changedCount} updates confirmed. Remaining drafts are retained but saving is locked until you reload. ${err.message || "An update could not be confirmed."}`);
    } finally {
      setReviewing(false);
      setSaving(false);
      saveLock.current = false;
      if (showAudit) await loadAudit(0, appliedAuditFilters);
    }
  };

  const handleRefresh = async () => {
    if (saving || hasChanges) return;
    setSuccess("");
    setReviewing(false);
    await loadSettings();
    if (showAudit) await loadAudit(auditPage, appliedAuditFilters);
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

  const term = search.trim().toLowerCase();
  const currentSection = DEFAULT_SETTINGS.filter((item) => term
    ? [item.label, item.description, item.key, SECTIONS.find((section) => section.id === item.category)?.label].some((value) => value?.toLowerCase().includes(term))
    : item.category === activeSection);
  const selectedSection = SECTIONS.find((section) => section.id === activeSection);
  const SectionIcon = selectedSection.icon;

  const totalAuditPages = Math.ceil(auditTotal / AUDIT_PAGE_SIZE);

  if (loading) {
    return (
      <div role="status" className="flex min-h-[55vh] items-center justify-center gap-3 text-slate-300">
        <Loader2 className="animate-spin text-yellow-300" size={24} /> Loading platform settings…
      </div>
    );
  }

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-6 text-white">
      <section className="relative overflow-hidden rounded-3xl border border-yellow-400/15 bg-gradient-to-br from-[#1b243d] via-[#111a30] to-[#101827] p-5 sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-yellow-400/10 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div>
            <div className="mb-3 grid h-11 w-11 place-items-center rounded-2xl border border-yellow-400/20 bg-yellow-400/10 text-yellow-300">
              <Settings size={23} />
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Platform <span className="text-yellow-300">Settings</span></h1>
            <p className="mt-2 max-w-lg text-sm leading-6 text-slate-300">Manage configuration, review changes and keep a record of every update.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={toggleAudit} aria-expanded={showAudit} className={secondaryButton}>
              <History size={17} /> {showAudit ? "Hide audit history" : "Audit history"}
            </button>
            <button onClick={handleRefresh} disabled={saving || hasChanges} className={secondaryButton}><RefreshCw size={17} /> Refresh</button>
          </div>
        </div>
        <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
            <span className="text-xs text-slate-400">Available controls</span>
            <p className="mt-1 text-2xl font-black">{availableCount}<span className="ml-1 text-sm font-medium text-slate-400"> / {DEFAULT_SETTINGS.length}</span></p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
            <span className="text-xs text-slate-400">Pending changes</span>
            <p className={"mt-1 text-2xl font-black " + (hasChanges ? "text-yellow-300" : "text-white")}>{changedCount}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
            <span className="text-xs text-slate-400">Settings service</span>
            <p className={"mt-2 flex items-center gap-2 text-sm font-bold " + (connected ? "text-emerald-300" : "text-rose-300")}>
              {connected ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />} {connected ? "Connected" : "Not verified"}
            </p>
            {checkedAt && <p className="mt-1 text-[11px] text-slate-400">Checked {formatDate(checkedAt)}</p>}
          </div>
        </div>
      </section>

      {error && <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-400/25 bg-rose-400/10 p-4 text-sm text-rose-200"><AlertCircle className="mt-0.5 shrink-0" size={19} /><span>{error}</span></div>}
      {success && <div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/10 p-4 text-sm text-emerald-200"><CheckCircle2 className="mt-0.5 shrink-0" size={19} /><span>{success}</span></div>}
      {connected && availableCount < DEFAULT_SETTINGS.length && <p role="alert" className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-4 text-sm text-amber-200">Some controls are missing or have invalid data. Unavailable controls are locked.</p>}

      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="min-w-0 rounded-2xl border border-white/10 bg-[#101827] p-3">
          <label htmlFor="settings-search" className="sr-only">Search settings</label>
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input id="settings-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a setting…" className={inputClass + " pl-10 pr-10"} />
            {search && <button aria-label="Clear settings search" onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-white"><X size={17} /></button>}
          </div>
          <nav aria-label="Settings categories" className="mt-3 grid gap-1.5 sm:grid-cols-2 xl:grid-cols-1">
            {SECTIONS.map(({id, label, icon: Icon}) => {
              const active = !term && activeSection === id;
              const count = changed.filter((item) => item.category === id).length;
              return <button type="button" key={id} aria-pressed={active}
                onClick={() => { setActiveSection(id); setSearch(""); }}
                className={"flex min-w-0 items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm font-semibold transition " + (active ? "border-yellow-400/25 bg-yellow-400/10 text-yellow-200" : "border-transparent text-slate-300 hover:bg-white/5")}>
                <Icon size={19} className="shrink-0" /><span className="min-w-0 flex-1">{label}</span>
                {count > 0 ? <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-xs font-bold text-slate-950">{count}</span> : <ChevronRight size={15} className="shrink-0 text-slate-500" />}
              </button>;
            })}
          </nav>
        </aside>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#101827]">
          <div className="flex items-start gap-3 border-b border-white/10 p-4 sm:p-6">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-yellow-400/10 text-yellow-300">{term ? <Search size={20} /> : <SectionIcon size={20} />}</div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold">{term ? "Search results" : selectedSection.label}</h2>
              <p className="mt-1 text-sm leading-6 text-slate-400">{term ? `${currentSection.length} matching controls` : sectionDetails[activeSection]}</p>
            </div>
          </div>
          <div className="divide-y divide-white/10 px-4 sm:px-6">
            {!currentSection.length && <p className="py-10 text-sm text-slate-400">No matching settings. Try another search.</p>}
            {currentSection.map((item) => {
              const value = settings[item.key];
              const record = metadata[item.key];
              const disabled = saving || !connected || !record?.editable;
              const dirty = changed.some((field) => field.key === item.key);
              const invalid = dirty && settingError(item, value);
              const fieldId = "setting-" + item.key;
              return (
                <div key={item.key} className="grid min-w-0 gap-3 py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
                  <div className="min-w-0">
                    {term && <p className="mb-1 text-[11px] font-medium text-slate-400">{SECTIONS.find((section) => section.id === item.category)?.label}</p>}
                    <label htmlFor={fieldId} className="font-semibold text-slate-100">{item.label}</label>
                    {dirty && <span className="ml-2 rounded-md bg-yellow-400/10 px-2 py-1 text-xs text-yellow-200">Modified</span>}
                    <p id={fieldId + "-description"} className="mt-1 text-sm leading-6 text-slate-400">{item.description}</p>
                    {record?.updatedAt && <p className="mt-1 text-[11px] text-slate-500">Updated {formatDate(record.updatedAt)}</p>}
                    {item.type === "boolean" && (
                      ["registration_enabled", "maintenance_mode", "in_app_notifications_enabled"].includes(item.key)
                        ? <p className="mt-1 text-xs text-emerald-300">Server enforced</p>
                        : <p className="mt-1 text-xs text-amber-200">{item.key === "admin_approval_required" ? "Preference only; mandatory review remains active." : "Stored preference; live email delivery is locked."}</p>
                    )}
                  </div>
                  <div className="min-w-0">
                    {!record ? <p className="rounded-xl border border-white/10 bg-black/15 p-3 text-sm text-slate-400">Unavailable</p>
                      : item.type === "boolean" ? (
                        <button id={fieldId} type="button" role="switch" aria-checked={value === true} aria-label={item.label} aria-describedby={fieldId + "-description"} disabled={disabled}
                          onClick={() => updateValue(item.key, !value)}
                          className={"flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm font-semibold disabled:opacity-60 " + (value ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200" : "border-white/15 bg-[#090e1b] text-slate-300")}>
                          <span>{value ? "Enabled" : "Disabled"}</span>
                          <span aria-hidden="true" className={"flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition " + (value ? "justify-end bg-emerald-400" : "justify-start bg-slate-600")}><span className="h-5 w-5 rounded-full bg-white shadow-sm" /></span>
                        </button>
                      ) : (
                        <input id={fieldId} type={item.type} value={value ?? ""} aria-describedby={fieldId + "-description"} aria-invalid={Boolean(invalid)} disabled={disabled}
                          onChange={(event) => updateValue(item.key, event.target.value)} className={inputClass} placeholder={item.label} />
                      )}
                    {record && !record.editable && <p className="mt-2 text-xs text-slate-400"><Lock size={13} className="mr-1 inline" /> Read-only</p>}
                    {invalid && <p className="mt-2 text-xs text-rose-300">{invalid}</p>}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-white/10 bg-black/15 p-4 sm:p-6">
            {hasChanges ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm font-bold text-yellow-200"><AlertCircle size={18} /> {changedCount} unsaved {changedCount === 1 ? "change" : "changes"}</p>
                  <button onClick={discardChanges} disabled={saving} className={secondaryButton}><RotateCcw size={16} /> Discard changes</button>
                </div>
                <div>
                  <label htmlFor="settings-change-reason" className="text-sm font-semibold">Change reason</label>
                  <p className="mb-2 mt-1 text-xs text-slate-400">Required for the protected audit trail.</p>
                  <textarea id="settings-change-reason" value={reason} disabled={saving} onChange={(event) => { setReason(event.target.value); setReviewing(false); }} rows={2} className={inputClass} placeholder="Describe why these changes are needed" />
                </div>
                {reviewing ? (
                  <div className="rounded-2xl border border-yellow-400/25 bg-yellow-400/5 p-4">
                    <h3 className="font-bold text-yellow-200">Review before saving</h3>
                    <p className="mt-1 text-xs leading-5 text-slate-300">Updates are submitted individually. If one fails, prior confirmed updates may remain saved.</p>
                    <ul className="mt-3 space-y-3">
                      {changed.map((field) => <li key={field.key} className="rounded-xl border border-white/10 p-3 text-sm">
                        <p className="font-semibold">{field.label}</p>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <div className="min-w-0"><p className="text-xs text-slate-400">Current</p><p className="break-words whitespace-pre-wrap">{formatAuditValue(originalSettings[field.key]) || "Empty"}</p></div>
                          <div className="min-w-0"><p className="text-xs text-slate-400">Proposed</p><p className="break-words whitespace-pre-wrap text-yellow-200">{formatAuditValue(settings[field.key]) || "Empty"}</p></div>
                        </div>
                      </li>)}
                    </ul>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button onClick={() => setReviewing(false)} disabled={saving} className={secondaryButton}>Back to editing</button>
                      <button onClick={saveSettings} disabled={!canSave} className={primaryButton}>{saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />} {saving ? "Saving…" : "Confirm and save"}</button>
                    </div>
                  </div>
                ) : <button onClick={() => setReviewing(true)} disabled={!canSave} className={primaryButton}>Review changes <ArrowRight size={17} /></button>}
                {!connected && <p className="text-xs text-amber-200">Reload after discarding remaining drafts to restore the verified state.</p>}
              </div>
            ) : <p className="flex items-center gap-2 text-sm text-slate-300"><CheckCircle2 size={17} className="text-emerald-300" /> No unsaved changes</p>}
          </div>
        </section>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#101827] p-4 text-xs leading-6 text-slate-300">
        <ShieldCheck size={19} className="mt-1 shrink-0 text-yellow-300" />
        <p>Registration, maintenance and optional general/announcement notices are server enforced. Maintenance pauses new registrations and lead submissions without disabling existing account or wallet access. Wallet, warning and system notices remain available. Resend sandbox testing is available in Notification Center; live email delivery is locked until domain verification. Mandatory admin approvals cannot be bypassed by configuration.</p>
      </div>

        {/* Audit History */}
        {showAudit && (
          <section className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-7">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-yellow-400/10 p-3">
                  <History className="text-yellow-300" size={23} />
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
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm hover:bg-slate-800 disabled:opacity-50"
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
            <div className="mb-6 rounded-xl border border-white/10 bg-[#090e1b] p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <Filter size={18} className="text-yellow-300" />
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
                  className="flex items-center justify-center gap-2 rounded-xl bg-yellow-400 text-slate-950 px-5 py-3 text-sm font-semibold hover:bg-yellow-300 disabled:opacity-50"
                >
                  <Search size={17} />
                  Apply Filters
                </button>

                <button
                  onClick={resetAuditFilters}
                  disabled={auditLoading}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm hover:bg-slate-800 disabled:opacity-50"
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
              <div className="rounded-xl border border-white/10 bg-[#090e1b] p-4">
                <p className="text-xs text-slate-500">Matching Audit Records</p>
                <p className="mt-2 text-2xl font-bold">{auditTotal}</p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#090e1b] p-4">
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
              <div className="flex min-h-48 items-center justify-center rounded-xl border border-white/10 bg-[#090e1b] text-sm text-slate-400">
                <Loader2 size={21} className="mr-3 animate-spin" />
                Loading audit records...
              </div>
            ) : auditError ? null : audit.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#090e1b] p-10 text-center">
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
                    className="rounded-xl border border-white/10 bg-[#090e1b] p-4 sm:p-5"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-yellow-400/10 p-2">
                          <Settings size={19} className="text-yellow-300" />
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
                      <div className="rounded-lg border border-white/10 p-3">
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
                          <User size={14} />
                          Admin Actor ID
                        </div>
                        <p className="break-all text-xs text-slate-300">
                          {record.actor_id || "Unavailable"}
                        </p>
                      </div>

                      <div className="rounded-lg border border-white/10 p-3">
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
              <div className="mt-6 flex flex-col justify-between gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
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
                    className="flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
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
                    className="flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

    </div>
  );
}
