import { isNative, authRedirectUrl, markNativeAuthPending } from "@spl-platform";
import { EMAIL_OTP_LENGTH, isEmailOtp, normalizeEmailOtp } from "../lib/emailOtp.js";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  KeyRound,
  Lock,
  Mail,
  Smartphone,
  Activity,
  Bell,
  FileDown,
  Trash2,
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { useAuth } from "../context/AuthContext.jsx";
import {
  getSecurityPinStatus,
  saveSecurityPin,
  logSecurityEvent,
  fetchSecurityAuditLogs,
  maskEmailAddress,
} from "../services/securityCenterService";

const TABS = [
  { id: "overview", label: "Overview", icon: ShieldCheck },
  { id: "pin", label: "Security PIN", icon: KeyRound },
  { id: "password", label: "Password", icon: Lock },
  { id: "email", label: "Email Auth", icon: Mail },
];

function getPasswordStrength(pw = "") {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { label: "Weak", percent: 25, tone: "text-rose-300 bg-rose-500" };
  if (score <= 3) return { label: "Fair", percent: 55, tone: "text-amber-300 bg-amber-400" };
  return { label: "Strong", percent: 100, tone: "text-emerald-300 bg-emerald-400" };
}

export default function SecurityAccountPage() {
  const { user, session } = useAuth();

  const activeEmail = useMemo(
    () => user?.email || session?.user?.email || "",
    [user, session]
  );
  const activeUserId = user?.id || session?.user?.id || null;
  const isEmailVerified = Boolean(user?.email_confirmed_at || session?.user?.email_confirmed_at);

  const [activeTab, setActiveTab] = useState("overview");
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [pinStatus, setPinStatus] = useState({
    has_pin: false,
    is_locked: false,
    failed_attempt_count: 0,
  });
  const [recentLogs, setRecentLogs] = useState([]);

  // PIN states
  const [pinMode, setPinMode] = useState("create"); // "create" | "change" | "forgot"
  const [forgotStep, setForgotStep] = useState("request"); // "request" | "verify" | "reset"
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPinDigits, setShowPinDigits] = useState(false);
  const [pinOtp, setPinOtp] = useState("");
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpAttempts, setOtpAttempts] = useState(0);
  const [pinBusy, setPinBusy] = useState(false);
  const [pinSuccess, setPinSuccess] = useState("");
  const [pinError, setPinError] = useState("");

  // Password & Recovery states
  const [pwSubMode, setPwSubMode] = useState("change"); // "change" | "forgot"
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwFields, setShowPwFields] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwError, setPwError] = useState("");

  // Email verification / change states
  const [newEmailInput, setNewEmailInput] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState("");
  const [emailError, setEmailError] = useState("");

  useEffect(() => {
    if (activeEmail && !recoveryEmail) {
      setRecoveryEmail(activeEmail);
    }
  }, [activeEmail, recoveryEmail]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setInterval(() => {
      setOtpCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [otpCooldown]);

  async function refreshSecurityOverview() {
    setLoadingStatus(true);
    try {
      const [{ data: statusData }, { data: logs }] = await Promise.all([
        getSecurityPinStatus(),
        activeUserId ? fetchSecurityAuditLogs(activeUserId, 8) : Promise.resolve({ data: [] }),
      ]);
      if (statusData) {
        setPinStatus(statusData);
        if (!statusData.has_pin && pinMode === "change") {
          setPinMode("create");
        }
      }
      setRecentLogs(Array.isArray(logs) ? logs : []);
    } finally {
      setLoadingStatus(false);
    }
  }

  useEffect(() => {
    refreshSecurityOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUserId]);

  function resetPinInputs() {
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setPinOtp("");
    setPinError("");
  }

  async function handleCreateOrChangePin(e) {
    e.preventDefault();
    setPinError("");
    setPinSuccess("");

    if (pinMode === "change" && !/^\d{6}$/.test(currentPin)) {
      setPinError("Please enter your current 6-digit Security PIN.");
      return;
    }

    if (!/^\d{6}$/.test(newPin)) {
      setPinError("Security PIN must be exactly 6 numeric digits.");
      return;
    }

    if (newPin !== confirmPin) {
      setPinError("PIN entries do not match. Please confirm your Security PIN.");
      return;
    }

    if (pinMode === "change" && currentPin === newPin) {
      setPinError("New Security PIN must be different from your current PIN.");
      return;
    }

    setPinBusy(true);
    try {
      const { error } = await saveSecurityPin({
        newPin,
        currentPin: pinMode === "change" ? currentPin : null,
        mode: pinMode,
      });

      if (error) {
        setPinError(error.message || "Could not save Security PIN.");
        return;
      }

      setPinSuccess(
        pinMode === "change"
          ? "Security PIN updated successfully!"
          : "Security PIN Created Successfully!"
      );
      resetPinInputs();
      await refreshSecurityOverview();
    } catch (err) {
      setPinError(err?.message || "Failed to save Security PIN.");
    } finally {
      setPinBusy(false);
    }
  }

  async function handleSendForgotPinOtp() {
    setPinError("");
    setPinSuccess("");

    if (otpCooldown > 0) {
      setPinError(`Please wait ${otpCooldown}s before requesting another code.`);
      return;
    }

    if (!isSupabaseConfigured || !supabase || !activeEmail) {
      setPinError("Email verification service is unavailable.");
      return;
    }

    setPinBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: activeEmail,
        options: { shouldCreateUser: false },
      });

      if (error) {
        setPinError(error.message || "Could not send verification OTP.");
        return;
      }

      setOtpCooldown(45);
      setOtpAttempts(0);
      setPinOtp("");
      setForgotStep("verify");
      setPinSuccess(
        `Verification code sent to ${maskEmailAddress(activeEmail)}. Valid for a limited time.`
      );
    } catch (err) {
      setPinError(err?.message || "Failed to send verification code.");
    } finally {
      setPinBusy(false);
    }
  }

  async function handleVerifyForgotPinOtp(e) {
    e.preventDefault();
    setPinError("");
    setPinSuccess("");

    if (otpAttempts >= 5) {
      setPinError("Maximum verification attempts reached. Please request a fresh OTP.");
      return;
    }

    const cleanOtp = pinOtp.trim();
    if (!isEmailOtp(cleanOtp)) {
      setPinError("Please enter the six-digit verification code sent to your email.");
      return;
    }

    setPinBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: activeEmail,
        token: cleanOtp,
        type: "email",
      });

      if (error) {
        setOtpAttempts((prev) => prev + 1);
        setPinError(error.message || "Invalid or expired verification code.");
        return;
      }

      setForgotStep("reset");
      setPinOtp("");
      setPinSuccess("Identity verified! Now create your new 6-digit Security PIN.");
    } catch (err) {
      setPinError(err?.message || "Verification failed.");
    } finally {
      setPinBusy(false);
    }
  }

  async function handleResetForgotPinSubmit(e) {
    e.preventDefault();
    setPinError("");
    setPinSuccess("");

    if (!/^\d{6}$/.test(newPin)) {
      setPinError("Please enter a valid 6-digit numeric PIN.");
      return;
    }

    if (newPin !== confirmPin) {
      setPinError("New Security PIN and confirmation PIN do not match.");
      return;
    }

    setPinBusy(true);
    try {
      const { error } = await saveSecurityPin({
        newPin,
        mode: "reset",
      });

      if (error) {
        setPinError(error.message || "Could not reset Security PIN.");
        return;
      }

      setPinSuccess("Your Security PIN Has Been Reset Successfully!");
      resetPinInputs();
      setForgotStep("request");
      setPinMode("change");
      await refreshSecurityOverview();
    } catch (err) {
      setPinError(err?.message || "Failed to reset Security PIN.");
    } finally {
      setPinBusy(false);
    }
  }

  async function handleChangePasswordSubmit(e) {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");

    if (!currentPassword) {
      setPwError("Please enter your current password.");
      return;
    }

    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters long.");
      return;
    }

    if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPwError("New password must include both letters and numbers.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwError("New password and confirmation password do not match.");
      return;
    }

    if (!isSupabaseConfigured || !supabase || !activeEmail) {
      setPwError("Authentication service is unavailable.");
      return;
    }

    setPwBusy(true);
    try {
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: activeEmail,
        password: currentPassword,
      });

      if (reauthError) {
        setPwError("Current password is incorrect.");
        return;
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateErr) {
        setPwError(updateErr.message || "Could not update password.");
        return;
      }

      await logSecurityEvent({
        userId: activeUserId,
        eventType: "password_changed",
        eventLabel: "Account password changed",
        status: "success",
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwSuccess("Password updated securely.");
      await refreshSecurityOverview();
    } catch (err) {
      setPwError(err?.message || "Failed to change password.");
    } finally {
      setPwBusy(false);
    }
  }

  async function handleForgotPasswordSubmit(e) {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");

    const cleanEmail = recoveryEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setPwError("Please enter a valid registered email address.");
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setPwError("Recovery service is unavailable.");
      return;
    }

    setPwBusy(true);
    try {
      if (isNative) markNativeAuthPending("/reset-password");
      const redirectTo = authRedirectUrl(isNative ? "/reset-password" : "/login");

      await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo });

      await logSecurityEvent({
        userId: activeUserId,
        eventType: "password_recovery",
        eventLabel: "Password recovery email requested",
        status: "sent",
      });

      // Generic message to prevent account enumeration
      setPwSuccess(
        "If an account matches this email address, a secure password recovery link has been sent."
      );
    } catch {
      setPwSuccess(
        "If an account matches this email address, a secure password recovery link has been sent."
      );
    } finally {
      setPwBusy(false);
    }
  }

  async function handleResendEmailVerification() {
    setEmailError("");
    setEmailSuccess("");

    if (!isSupabaseConfigured || !supabase || !activeEmail) {
      setEmailError("Email service is unavailable.");
      return;
    }

    setEmailBusy(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: activeEmail,
      });

      if (error) {
        setEmailError(error.message || "Could not resend verification email.");
        return;
      }

      setEmailSuccess(`Verification email sent to ${activeEmail}.`);
    } catch (err) {
      setEmailError(err?.message || "Failed to resend verification email.");
    } finally {
      setEmailBusy(false);
    }
  }

  async function handleRequestEmailChange(e) {
    e.preventDefault();
    setEmailError("");
    setEmailSuccess("");

    const cleanNewEmail = newEmailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanNewEmail)) {
      setEmailError("Please enter a valid new email address.");
      return;
    }

    if (cleanNewEmail === activeEmail.toLowerCase()) {
      setEmailError("New email address is the same as your current email.");
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setEmailError("Email update service is unavailable.");
      return;
    }

    setEmailBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ email: cleanNewEmail });
      if (error) {
        setEmailError(error.message || "Could not initiate email change.");
        return;
      }

      await logSecurityEvent({
        userId: activeUserId,
        eventType: "email_change_requested",
        eventLabel: "Email address change confirmation sent",
        status: "pending",
      });

      setNewEmailInput("");
      setEmailSuccess(
        `Confirmation sent to ${cleanNewEmail}. Your current email remains active until the new address is verified.`
      );
    } catch (err) {
      setEmailError(err?.message || "Failed to request email change.");
    } finally {
      setEmailBusy(false);
    }
  }

  const pwStrength = getPasswordStrength(newPassword);

  return (
    <main className="min-h-screen bg-[#040914] px-4 py-6 text-slate-100 sm:px-6 sm:py-8">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-28 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-400/10 blur-[120px]" />
        <div className="absolute bottom-12 right-0 h-80 w-80 rounded-full bg-sky-500/10 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-5xl space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/app/profile"
            className="inline-flex items-center gap-2 rounded-xl border border-sky-400/25 bg-[#08152b]/90 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-400/50 hover:text-emerald-300"
          >
            <ArrowLeft size={15} />
            Back to Profile
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/app/security/sessions"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/25 bg-[#08152b]/90 px-3 py-2 text-xs font-bold text-sky-200 transition hover:border-sky-300/50"
            >
              <Smartphone size={14} />
              Sessions &amp; Logs
            </Link>
            <Link
              to="/app/security/privacy"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-[#08152b]/90 px-3 py-2 text-xs font-bold text-emerald-200 transition hover:border-emerald-300/50"
            >
              <FileDown size={14} />
              Privacy &amp; Data
            </Link>
            <Link
              to="/app/security/delete-account"
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20"
            >
              <Trash2 size={14} />
              Delete Account
            </Link>
          </div>
        </div>

        {/* Hero Header */}
        <section className="rounded-3xl border border-sky-400/30 bg-gradient-to-br from-[#091c3a]/95 via-[#061328]/95 to-[#040a17]/95 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.65)] sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-400/10 text-emerald-300">
                <ShieldCheck size={24} />
              </div>
              <div>
                <span className="inline-block rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-300">
                  SPL LEADX SECURITY CENTER
                </span>
                <h1 className="mt-1.5 text-2xl font-black text-white sm:text-3xl">
                  Security &amp; Account
                </h1>
                <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                  Protect your account, manage your security and stay in control.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={refreshSecurityOverview}
              className="inline-flex items-center gap-1.5 self-start rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-400/40 hover:text-emerald-300 sm:self-center"
            >
              <RefreshCw size={14} className={loadingStatus ? "animate-spin" : ""} />
              Refresh Status
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-4">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                    active
                      ? "bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 shadow-[0_0_20px_rgba(52,211,153,0.3)]"
                      : "border border-white/10 bg-[#051022] text-slate-300 hover:border-sky-400/40 hover:text-white"
                  }`}
                >
                  <Icon size={15} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {loadingStatus ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-32 animate-pulse rounded-2xl border border-white/10 bg-[#07152c]/70"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-sky-400/25 bg-[#07152c]/90 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400">Email Verification</span>
                    <Mail size={17} className="text-sky-300" />
                  </div>
                  <p className="mt-2 truncate text-xs font-mono text-slate-200">
                    {activeEmail || "Not available"}
                  </p>
                  <span
                    className={`mt-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isEmailVerified
                        ? "bg-emerald-400/15 text-emerald-300"
                        : "bg-amber-400/15 text-amber-300"
                    }`}
                  >
                    {isEmailVerified ? "Verified" : "Pending Verification"}
                  </span>
                </div>

                <div className="rounded-2xl border border-sky-400/25 bg-[#07152c]/90 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400">6-Digit Security PIN</span>
                    <KeyRound size={17} className="text-emerald-300" />
                  </div>
                  <p className="mt-2 text-sm font-extrabold text-white">
                    {pinStatus.has_pin ? "Security PIN Active" : "Security PIN Not Set"}
                  </p>
                  <span
                    className={`mt-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      pinStatus.is_locked
                        ? "bg-rose-500/15 text-rose-300"
                        : pinStatus.has_pin
                          ? "bg-emerald-400/15 text-emerald-300"
                          : "bg-amber-400/15 text-amber-300"
                    }`}
                  >
                    {pinStatus.is_locked
                      ? "Temporarily Locked"
                      : pinStatus.has_pin
                        ? "Protects Withdrawals"
                        : "Setup Recommended"}
                  </span>
                </div>

                <div className="rounded-2xl border border-sky-400/25 bg-[#07152c]/90 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400">Password &amp; Recovery</span>
                    <Lock size={17} className="text-cyan-300" />
                  </div>
                  <p className="mt-2 text-sm font-extrabold text-white">
                    Supabase Auth Protected
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("password")}
                    className="mt-2.5 text-xs font-bold text-emerald-300 hover:underline"
                  >
                    Manage Password →
                  </button>
                </div>
              </div>
            )}

            {/* Categories Grid A–E */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-sky-400/20 bg-[#07152c]/90 p-5 space-y-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300">
                  Category A • Password &amp; Authentication
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPwSubMode("change");
                      setActiveTab("password");
                    }}
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:border-emerald-400/40"
                  >
                    Change Password
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPwSubMode("forgot");
                      setActiveTab("password");
                    }}
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:border-emerald-400/40"
                  >
                    Forgot Password &amp; Recovery
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("email")}
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:border-emerald-400/40"
                  >
                    Email Verification
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-sky-400/20 bg-[#07152c]/90 p-5 space-y-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                  Category B • Transaction Security (6-Digit PIN)
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPinMode(pinStatus.has_pin ? "change" : "create");
                      setActiveTab("pin");
                    }}
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:border-emerald-400/40"
                  >
                    {pinStatus.has_pin ? "Change Security PIN" : "Create Security PIN"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPinMode("forgot");
                      setForgotStep("request");
                      setActiveTab("pin");
                    }}
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:border-amber-300/40"
                  >
                    Forgot PIN?
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-sky-400/20 bg-[#07152c]/90 p-5 space-y-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-300">
                  Category C &amp; D • Devices, Alerts &amp; Privacy
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    to="/app/security/sessions"
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:border-sky-400/40"
                  >
                    Active Sessions &amp; Login Activity
                  </Link>
                  <Link
                    to="/app/security/alerts"
                    className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:border-sky-400/40"
                  >
                    <Bell size={13} />
                    Security Alerts
                  </Link>
                  <Link
                    to="/app/security/privacy"
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:border-emerald-400/40"
                  >
                    Download My Data &amp; Privacy
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl border border-rose-400/25 bg-[#07152c]/90 p-5 space-y-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-rose-300">
                  Category E • Account Management
                </p>
                <p className="text-xs text-slate-300">
                  Request permanent account closure and deletion of eligible personal data.
                </p>
                <div className="pt-1">
                  <Link
                    to="/app/security/delete-account"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2 text-xs font-extrabold text-rose-200 transition hover:bg-rose-500/25"
                  >
                    <Trash2 size={14} />
                    Delete Account
                  </Link>
                </div>
              </div>
            </div>

            {/* Recent Security Activity */}
            <div className="rounded-2xl border border-white/10 bg-[#07152c]/90 p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity size={17} className="text-emerald-300" />
                  <h2 className="text-sm font-extrabold text-white">Recent Security Activity</h2>
                </div>
                <Link
                  to="/app/security/sessions"
                  className="text-xs font-bold text-sky-300 hover:underline"
                >
                  View Full Log →
                </Link>
              </div>

              {recentLogs.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Security events such as PIN updates, password changes, and deletion requests will appear here.
                </p>
              ) : (
                <div className="divide-y divide-white/10">
                  {recentLogs.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">{item.event_label}</p>
                        <p className="text-[11px] text-slate-400">
                          {item.device_label || "SPL LEADX Session"} •{" "}
                          {new Date(item.created_at).toLocaleString()}
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: 6-DIGIT SECURITY PIN */}
        {activeTab === "pin" && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-emerald-400/25 bg-[#07152c]/95 p-5 sm:p-7 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <span className="text-xs font-extrabold text-emerald-300">
                  {pinStatus.has_pin ? "Security PIN Active" : "Security PIN Not Set"}
                </span>
                <h2 className="mt-1 text-xl font-black text-white">
                  6-Digit Transaction Security PIN
                </h2>
                <p className="text-xs text-slate-400">
                  Separate from your login password. Protects wallet withdrawals and sensitive actions.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {!pinStatus.has_pin ? (
                  <button
                    type="button"
                    onClick={() => {
                      resetPinInputs();
                      setPinMode("create");
                    }}
                    className={`rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                      pinMode === "create"
                        ? "bg-emerald-400 text-slate-950"
                        : "border border-white/15 bg-white/[0.04]"
                    }`}
                  >
                    Create Security PIN
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      resetPinInputs();
                      setPinMode("change");
                    }}
                    className={`rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                      pinMode === "change"
                        ? "bg-emerald-400 text-slate-950"
                        : "border border-white/15 bg-white/[0.04]"
                    }`}
                  >
                    Change PIN
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    resetPinInputs();
                    setPinMode("forgot");
                    setForgotStep("request");
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                    pinMode === "forgot"
                      ? "bg-amber-300 text-slate-950"
                      : "border border-amber-300/35 bg-amber-400/10 text-amber-200"
                  }`}
                >
                  Forgot PIN?
                </button>
              </div>
            </div>

            {pinError && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/10 p-3.5 text-xs font-semibold text-rose-200">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-400" />
                <span>{pinError}</span>
              </div>
            )}

            <AnimatePresence>
              {pinSuccess && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2.5 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-xs font-bold text-emerald-200"
                >
                  <Sparkles size={18} className="shrink-0 text-emerald-300" />
                  <span>{pinSuccess}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* CREATE OR CHANGE PIN FORM */}
            {(pinMode === "create" || pinMode === "change") && (
              <form onSubmit={handleCreateOrChangePin} className="max-w-md space-y-4">
                <div>
                  <h3 className="text-lg font-extrabold text-white">
                    {pinMode === "change" ? "Change Your Security PIN" : "Create Your Security PIN"}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {pinMode === "change"
                      ? "Verify your current PIN and choose a new 6-digit PIN."
                      : "Set a secure 6-digit PIN to protect your important transactions."}
                  </p>
                </div>

                {pinMode === "change" && (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-300">
                      Current 6-Digit Security PIN
                    </label>
                    <input
                      type={showPinDigits ? "text" : "password"}
                      inputMode="numeric"
                      maxLength={6}
                      value={currentPin}
                      onChange={(e) =>
                        setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="••••••"
                      className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 font-mono text-base tracking-[0.4em] text-white outline-none focus:border-emerald-400"
                      required
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-300">
                    {pinMode === "change" ? "New 6-Digit Security PIN" : "Enter New 6-Digit PIN"}
                  </label>
                  <input
                    type={showPinDigits ? "text" : "password"}
                    inputMode="numeric"
                    maxLength={6}
                    value={newPin}
                    onChange={(e) =>
                      setNewPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="••••••"
                    className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 font-mono text-base tracking-[0.4em] text-white outline-none focus:border-emerald-400"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-300">
                    Confirm Your Security PIN
                  </label>
                  <input
                    type={showPinDigits ? "text" : "password"}
                    inputMode="numeric"
                    maxLength={6}
                    value={confirmPin}
                    onChange={(e) =>
                      setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="••••••"
                    className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 font-mono text-base tracking-[0.4em] text-white outline-none focus:border-emerald-400"
                    required
                  />
                </div>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setShowPinDigits((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-emerald-300"
                  >
                    {showPinDigits ? <EyeOff size={15} /> : <Eye size={15} />}
                    {showPinDigits ? "Hide PIN" : "Show PIN"}
                  </button>

                  {pinStatus.has_pin && (
                    <button
                      type="button"
                      onClick={() => {
                        resetPinInputs();
                        setPinMode("forgot");
                        setForgotStep("request");
                      }}
                      className="text-xs font-bold text-amber-300 hover:underline"
                    >
                      Forgot PIN?
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={pinBusy}
                  className="w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 py-3.5 text-sm font-black text-slate-950 transition hover:brightness-105 disabled:opacity-60"
                >
                  {pinBusy
                    ? "Saving PIN..."
                    : pinMode === "change"
                      ? "Update Security PIN"
                      : "Save Security PIN"}
                </button>
              </form>
            )}

            {/* FORGOT PIN — RECREATE VIA EMAIL OTP */}
            {pinMode === "forgot" && (
              <div className="max-w-md space-y-4">
                <div>
                  <h3 className="text-lg font-extrabold text-white">
                    Forgot PIN — Reset &amp; Recreate
                  </h3>
                  <p className="text-xs text-slate-400">
                    Verify your registered email to reset your Security PIN without needing your old PIN.
                  </p>
                </div>

                {forgotStep === "request" && (
                  <div className="space-y-4 rounded-2xl border border-white/10 bg-[#040d1d] p-4">
                    <p className="text-xs text-slate-300">
                      Registered Email:{" "}
                      <span className="font-mono font-bold text-emerald-300">
                        {maskEmailAddress(activeEmail)}
                      </span>
                    </p>
                    <button
                      type="button"
                      disabled={pinBusy || otpCooldown > 0}
                      onClick={handleSendForgotPinOtp}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-300 py-3 text-xs font-black text-slate-950 transition hover:brightness-105 disabled:opacity-60"
                    >
                      <Send size={15} />
                      {otpCooldown > 0
                        ? `Resend in ${otpCooldown}s`
                        : "SEND VERIFICATION OTP"}
                    </button>
                  </div>
                )}

                {forgotStep === "verify" && (
                  <form onSubmit={handleVerifyForgotPinOtp} className="space-y-3">
                    <label className="block text-xs font-bold text-slate-300">
                      Enter 6-digit Email Verification Code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={EMAIL_OTP_LENGTH}
                      value={pinOtp}
                      onChange={(e) => setPinOtp(normalizeEmailOtp(e.target.value))}
                      placeholder="Enter 6-digit code"
                      className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 font-mono text-base tracking-[0.25em] text-white outline-none focus:border-emerald-400"
                      required
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={pinBusy || !isEmailOtp(pinOtp)}
                        className="flex-1 rounded-xl bg-emerald-400 py-3 text-xs font-black text-slate-950 disabled:opacity-60"
                      >
                        {pinBusy ? "Verifying..." : "Verify OTP"}
                      </button>
                      <button
                        type="button"
                        disabled={pinBusy || otpCooldown > 0}
                        onClick={handleSendForgotPinOtp}
                        className="rounded-xl border border-white/15 px-3.5 py-3 text-xs font-bold text-slate-200 disabled:opacity-50"
                      >
                        {otpCooldown > 0 ? `${otpCooldown}s` : "Resend"}
                      </button>
                    </div>
                  </form>
                )}

                {forgotStep === "reset" && (
                  <form onSubmit={handleResetForgotPinSubmit} className="space-y-3.5">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-300">
                        Create Your New Security PIN
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={newPin}
                        onChange={(e) =>
                          setNewPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                        placeholder="••••••"
                        className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 font-mono text-base tracking-[0.4em] text-white outline-none focus:border-emerald-400"
                        required
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-300">
                        Confirm New Security PIN
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={confirmPin}
                        onChange={(e) =>
                          setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                        placeholder="••••••"
                        className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 font-mono text-base tracking-[0.4em] text-white outline-none focus:border-emerald-400"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={pinBusy}
                      className="w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 py-3.5 text-sm font-black text-slate-950 disabled:opacity-60"
                    >
                      {pinBusy ? "Resetting PIN..." : "Save New Security PIN"}
                    </button>
                  </form>
                )}
              </div>
            )}
          </motion.section>
        )}

        {/* TAB 3: CHANGE PASSWORD & FORGOT PASSWORD */}
        {activeTab === "password" && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-5 sm:p-7 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-xl font-black text-white">
                  Password &amp; Account Recovery
                </h2>
                <p className="text-xs text-slate-400">
                  Update your password with reauthentication or request email-based recovery.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPwError("");
                    setPwSuccess("");
                    setPwSubMode("change");
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                    pwSubMode === "change"
                      ? "bg-emerald-400 text-slate-950"
                      : "border border-white/15 bg-white/[0.04]"
                  }`}
                >
                  Change Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPwError("");
                    setPwSuccess("");
                    setPwSubMode("forgot");
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                    pwSubMode === "forgot"
                      ? "bg-sky-400 text-slate-950"
                      : "border border-white/15 bg-white/[0.04]"
                  }`}
                >
                  Forgot Password
                </button>
              </div>
            </div>

            {pwError && (
              <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 p-3.5 text-xs font-semibold text-rose-200">
                {pwError}
              </div>
            )}

            {pwSuccess && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-xs font-bold text-emerald-200">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-300" />
                <span>{pwSuccess}</span>
              </div>
            )}

            {pwSubMode === "change" ? (
              <form onSubmit={handleChangePasswordSubmit} className="max-w-md space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-300">
                    Current Password
                  </label>
                  <input
                    type={showPwFields ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 text-xs text-white outline-none focus:border-emerald-400"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-300">
                    New Password (Min 8 chars, letters &amp; numbers)
                  </label>
                  <input
                    type={showPwFields ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 text-xs text-white outline-none focus:border-emerald-400"
                    required
                  />
                  {newPassword.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full transition-all ${pwStrength.tone}`}
                          style={{ width: `${pwStrength.percent}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Strength: <span className="font-bold">{pwStrength.label}</span>
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-300">
                    Confirm New Password
                  </label>
                  <input
                    type={showPwFields ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 text-xs text-white outline-none focus:border-emerald-400"
                    required
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowPwFields((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-emerald-300"
                >
                  {showPwFields ? <EyeOff size={15} /> : <Eye size={15} />}
                  {showPwFields ? "Hide Passwords" : "Show Passwords"}
                </button>

                <button
                  type="submit"
                  disabled={pwBusy}
                  className="w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 py-3.5 text-sm font-black text-slate-950 disabled:opacity-60"
                >
                  {pwBusy ? "Updating Password..." : "Update Password"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleForgotPasswordSubmit} className="max-w-md space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-300">
                    Registered Email Address
                  </label>
                  <input
                    type="email"
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 text-xs text-white outline-none focus:border-sky-400"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={pwBusy}
                  className="w-full rounded-2xl bg-gradient-to-r from-sky-400 to-cyan-300 py-3.5 text-sm font-black text-slate-950 disabled:opacity-60"
                >
                  {pwBusy ? "Sending Recovery Link..." : "Send Password Recovery Email"}
                </button>
              </form>
            )}
          </motion.section>
        )}

        {/* TAB 4: EMAIL VERIFICATION */}
        {activeTab === "email" && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-5 sm:p-7 space-y-5"
          >
            <div>
              <h2 className="text-xl font-black text-white">Email Verification</h2>
              <p className="text-xs text-slate-400">
                Verify your registered email or confirm a new email address safely.
              </p>
            </div>

            {emailError && (
              <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 p-3.5 text-xs font-semibold text-rose-200">
                {emailError}
              </div>
            )}

            {emailSuccess && (
              <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-xs font-bold text-emerald-200">
                {emailSuccess}
              </div>
            )}

            <div className="rounded-2xl border border-white/10 bg-[#040d1d] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-400">
                    Registered Email Address
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-white">
                    {activeEmail || "Not available"}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                    isEmailVerified
                      ? "bg-emerald-400/15 text-emerald-300"
                      : "bg-amber-400/15 text-amber-300"
                  }`}
                >
                  {isEmailVerified ? "Verified" : "Unverified"}
                </span>
              </div>

              {!isEmailVerified && activeEmail && (
                <button
                  type="button"
                  disabled={emailBusy}
                  onClick={handleResendEmailVerification}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-black text-slate-950 disabled:opacity-60"
                >
                  <Send size={14} />
                  {emailBusy ? "Sending..." : "Resend Verification Email"}
                </button>
              )}
            </div>

            <form onSubmit={handleRequestEmailChange} className="max-w-md space-y-3 pt-2">
              <label className="block text-xs font-bold text-slate-300">
                Change Email Address (Requires Verification)
              </label>
              <input
                type="email"
                value={newEmailInput}
                onChange={(e) => setNewEmailInput(e.target.value)}
                placeholder="Enter new email address"
                className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 text-xs text-white outline-none focus:border-emerald-400"
                required
              />
              <button
                type="submit"
                disabled={emailBusy}
                className="rounded-xl border border-sky-400/35 bg-sky-400/10 px-4 py-2.5 text-xs font-extrabold text-sky-200 transition hover:bg-sky-400/20 disabled:opacity-60"
              >
                {emailBusy ? "Sending Confirmation..." : "Send Email Change Confirmation"}
              </button>
            </form>
          </motion.section>
        )}
      </div>
    </main>
  );
}

