import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Smartphone,
  Activity,
  Bell,
  FileDown,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  Download,
  Shield,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { useAuth } from "../context/AuthContext.jsx";
import {
  getDeviceSessionLabel,
  fetchSecurityAuditLogs,
  logSecurityEvent,
  getSecurityAlertPreferences,
  saveSecurityAlertPreferences,
  requestPersonalDataExport,
  fetchDataExportRequests,
} from "../services/securityCenterService";

import {revokeTrustedDevices} from "../services/onboardingService";

const ALERT_ITEMS = [
  { key: "new_login", label: "New login alert" },
  { key: "password_changed", label: "Password changed" },
  { key: "email_changed", label: "Email changed" },
  { key: "pin_created", label: "Security PIN created" },
  { key: "pin_reset", label: "Security PIN reset" },
  { key: "suspicious_activity", label: "Suspicious activity alert" },
  { key: "deletion_request", label: "Account deletion request" },
  { key: "security_updates", label: "Important security updates" },
];

export default function SecuritySessionsPrivacyPage({ initialSection = "sessions" }) {
  const { user, session, logout } = useAuth();
  const navigate = useNavigate();

  const activeUserId = user?.id || session?.user?.id || null;
  const activeEmail = user?.email || session?.user?.email || "";

  const [section, setSection] = useState(initialSection);
  const [logs, setLogs] = useState([]);
  const [alertPrefs, setAlertPrefs] = useState({
    new_login: true,
    password_changed: true,
    email_changed: true,
    pin_created: true,
    pin_reset: true,
    suspicious_activity: true,
    deletion_request: true,
    security_updates: true,
  });
  const [exportsList, setExportsList] = useState([]);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const currentDeviceInfo = useMemo(() => getDeviceSessionLabel(), []);

  async function loadSectionData() {
    if (!activeUserId) return;
    setBusy(true);
    try {
      const [logsRes, prefsRes, expRes] = await Promise.all([
        fetchSecurityAuditLogs(activeUserId, 50),
        getSecurityAlertPreferences(activeUserId),
        fetchDataExportRequests(activeUserId),
      ]);

      setLogs(logsRes.data || []);
      if (prefsRes.data) setAlertPrefs(prefsRes.data);
      setExportsList(expRes.data || []);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    loadSectionData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUserId]);

  async function handleLogoutCurrentDevice() {
    setErrorMsg("");
    setStatusMsg("");
    setBusy(true);
    try {
      await logSecurityEvent({
        userId: activeUserId,
        eventType: "logout",
        eventLabel: "Current-device sign-out requested",
        status: "success",
      });
      if (typeof logout === "function") {
        const result = await logout();
        if (result?.error) throw result.error;
      } else if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signOut({ scope: "local" });
        if (error) throw error;
      } else {
        throw new Error("Session service is unavailable.");
      }
      navigate("/login", { replace: true });
    } catch (err) {
      setErrorMsg(err?.message || "Could not log out from current device.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogoutOtherDevices() {
    setErrorMsg("");
    setStatusMsg("");
    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg("Session service is unavailable.");
      return;
    }

    setBusy(true);
    try {
      await revokeTrustedDevices(true);
      const { error } = await supabase.auth.signOut({ scope: "others" });
      if (error) {
        setErrorMsg(error.message || "Could not revoke other sessions.");
        return;
      }
      await logSecurityEvent({
        userId: activeUserId,
        eventType: "sessions_revoked",
        eventLabel: "Logged out from other devices",
        status: "success",
      });
      setStatusMsg("Other active sessions and remembered PIN devices have been revoked.");
      await loadSectionData();
    } catch (err) {
      setErrorMsg(err?.message || "Failed to log out from other devices.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogoutAllDevices() {
    setErrorMsg("");
    setStatusMsg("");
    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg("Session service is unavailable.");
      return;
    }

    setBusy(true);
    try {
      await logSecurityEvent({
        userId: activeUserId,
        eventType: "logout_all",
        eventLabel: "Logged out from all devices",
        status: "success",
      });
      await revokeTrustedDevices(false);
      const { error } = await supabase.auth.signOut({ scope: "global" });
      if (error) {
        setErrorMsg(error.message || "Could not sign out from all devices.");
        return;
      }
      navigate("/login", { replace: true });
    } catch (err) {
      setErrorMsg(err?.message || "Failed to sign out from all devices.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReportSuspicious(item) {
    setErrorMsg("");
    setStatusMsg("");
    setBusy(true);
    try {
      await logSecurityEvent({
        userId: activeUserId,
        eventType: "suspicious_activity_reported",
        eventLabel: `Reported suspicious activity: ${item.event_label}`,
        status: "flagged",
        metadata: { reference_log_id: item.id },
      });
      setStatusMsg("Suspicious activity flagged for security review.");
      await loadSectionData();
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleAlert(key) {
    setErrorMsg("");
    setStatusMsg("");
    const updated = { ...alertPrefs, [key]: !alertPrefs[key] };
    setAlertPrefs(updated);

    const { error } = await saveSecurityAlertPreferences(activeUserId, updated);
    if (error) {
      setErrorMsg(error.message || "Could not save alert preference.");
    } else {
      setStatusMsg("Security alert preference saved.");
    }
  }

  async function handleCreateDataExport() {
    setErrorMsg("");
    setStatusMsg("");
    setBusy(true);
    try {
      const { data, error } = await requestPersonalDataExport(activeUserId);
      if (error) {
        setErrorMsg(error.message || "Could not generate data export.");
        return;
      }
      setStatusMsg(
        `Data export ready (${data?.request_reference || "Export"}). Download your personal data JSON below.`
      );
      await loadSectionData();
    } catch (err) {
      setErrorMsg(err?.message || "Failed to generate data export.");
    } finally {
      setBusy(false);
    }
  }

  function downloadExportJson(expItem) {
    const payload = expItem?.export_payload || {
      request_reference: expItem?.request_reference,
      exported_at: expItem?.completed_at || expItem?.requested_at,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${expItem?.request_reference || "spl_leadx_data_export"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-[#040914] px-4 py-6 text-slate-100 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/app/security"
            className="inline-flex items-center gap-2 rounded-xl border border-sky-400/25 bg-[#08152b]/90 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-400/50 hover:text-emerald-300"
          >
            <ArrowLeft size={15} />
            Security &amp; Account Hub
          </Link>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "sessions", label: "Sessions & Activity", icon: Smartphone },
              { id: "alerts", label: "Security Alerts", icon: Bell },
              { id: "privacy", label: "Privacy & Export", icon: FileDown },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    active
                      ? "bg-emerald-400 text-slate-950"
                      : "border border-white/10 bg-[#08152b] text-slate-300 hover:border-sky-400/40"
                  }`}
                >
                  <Icon size={14} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-xs font-bold text-emerald-200">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-300" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/10 p-3.5 text-xs font-semibold text-rose-200">
            <AlertTriangle size={16} className="shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* SESSIONS & LOGIN ACTIVITY */}
        {section === "sessions" && (
          <div className="space-y-6">
            <section className="rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-5 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-black text-white">Active Sessions</h1>
                  <p className="text-xs text-slate-400">
                    Manage active sign-in sessions for {activeEmail || "your account"}.
                  </p>
                </div>
                <span className="rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-extrabold text-emerald-300">
                  Current Device Active
                </span>
              </div>

              <div className="rounded-2xl border border-emerald-400/25 bg-[#040d1d] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-extrabold text-white">{currentDeviceInfo}</p>
                  <p className="text-xs text-slate-400">
                    Signed-in session •{" "}
                    {session?.expires_at
                      ? `Token refreshes automatically (${new Date(session.expires_at * 1000).toLocaleTimeString()})`
                      : "Active session"}
                  </p>
                </div>
                <span className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                  This Device
                </span>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLogoutCurrentDevice}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-bold text-white hover:border-amber-300/40 disabled:opacity-50"
                >
                  <LogOut size={14} />
                  Logout From Current Device
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLogoutOtherDevices}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-400/10 px-4 py-2.5 text-xs font-bold text-sky-200 hover:bg-sky-400/20 disabled:opacity-50"
                >
                  <LogOut size={14} />
                  Logout From Other Devices
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLogoutAllDevices}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs font-extrabold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                >
                  <LogOut size={14} />
                  Logout From All Devices
                </button>
              </div>
            </section>

            <section className="rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-5 sm:p-7 space-y-4">
              <div className="flex items-center gap-2">
                <Activity size={18} className="text-emerald-300" />
                <h2 className="text-lg font-black text-white">Login &amp; Security Activity</h2>
              </div>

              {logs.length === 0 ? (
                <p className="text-xs text-slate-400">No security activity recorded yet.</p>
              ) : (
                <div className="divide-y divide-white/10">
                  {logs.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">{item.event_label}</p>
                        <p className="text-[11px] text-slate-400">
                          {item.device_label || "SPL LEADX Device"} •{" "}
                          {new Date(item.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-bold text-slate-200">
                          {item.status}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReportSuspicious(item)}
                          className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/20"
                        >
                          Report Suspicious Activity
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* SECURITY ALERTS */}
        {section === "alerts" && (
          <section className="rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-5 sm:p-7 space-y-5">
            <div>
              <h1 className="text-xl font-black text-white">Security Alerts</h1>
              <p className="text-xs text-slate-400">
                Choose which security events you want logged and notified for your account.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ALERT_ITEMS.map((item) => {
                const enabled = Boolean(alertPrefs[item.key]);
                return (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/10 bg-[#040d1d] p-4"
                  >
                    <span className="text-xs font-bold text-white">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() => handleToggleAlert(item.key)}
                      className="h-4 w-4 accent-emerald-400"
                    />
                  </label>
                );
              })}
            </div>
          </section>
        )}

        {/* PRIVACY & DOWNLOAD MY DATA */}
        {section === "privacy" && (
          <section className="rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-5 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-black text-white">
                  Personal Data &amp; Privacy
                </h1>
                <p className="text-xs text-slate-400">
                  Export your eligible personal records, review privacy rights, or request account deletion.
                </p>
              </div>
              <Link
                to="/app/legal/privacy"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-400/10 px-3.5 py-2 text-xs font-bold text-emerald-300"
              >
                <Shield size={14} />
                View Privacy Policy
              </Link>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#040d1d] p-4 space-y-3">
              <h2 className="text-sm font-extrabold text-white">Download My Data</h2>
              <p className="text-xs text-slate-400">
                Generates a user-scoped JSON export containing your security activity, policy acceptance history, and alert preferences (excluding passwords, OTPs, tokens, or third-party data).
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleCreateDataExport}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-4 py-2.5 text-xs font-black text-slate-950 disabled:opacity-60"
              >
                <FileDown size={15} />
                {busy ? "Generating Export..." : "Request Personal Data Export"}
              </button>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Export Requests ({exportsList.length})
              </h3>
              {exportsList.length === 0 ? (
                <p className="text-xs text-slate-400">No data exports generated yet.</p>
              ) : (
                <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#040d1d]">
                  {exportsList.map((exp) => (
                    <div
                      key={exp.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-mono font-bold text-white">
                          {exp.request_reference}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Status: <span className="font-bold text-emerald-300">{exp.status}</span> •{" "}
                          {new Date(exp.requested_at).toLocaleString()}
                        </p>
                      </div>
                      {exp.status === "ready" && (
                        <button
                          type="button"
                          onClick={() => downloadExportJson(exp)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-400/10 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-400/20"
                        >
                          <Download size={14} />
                          Download JSON
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
