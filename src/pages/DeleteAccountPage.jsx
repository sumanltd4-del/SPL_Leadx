import { EMAIL_OTP_LENGTH, isEmailOtp, normalizeEmailOtp } from "../lib/emailOtp.js";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Send,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { useAuth } from "../context/AuthContext.jsx";
import {
  maskEmailAddress,
  submitAccountDeletionRequest,
  fetchAccountDeletionRequests,
  cancelAccountDeletionRequest,
  logSecurityEvent,
} from "../services/securityCenterService";

const LEAVE_REASONS = [
  "I no longer use SPL LEADX.",
  "I have privacy concerns.",
  "Account-related problems.",
  "I am not satisfied with the experience.",
  "I want to create a new account.",
  "Other.",
];

export default function DeleteAccountPage() {
  const { user, session } = useAuth();
  const activeUserId = user?.id || session?.user?.id || null;
  const activeEmail = useMemo(
    () => user?.email || session?.user?.email || "",
    [user, session]
  );

  // 0 = landing, 1 = warning, 2 = reason, 3 = verify otp, 4 = final confirm, 5 = submitted status
  const [step, setStep] = useState(0);
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState("");

  const [otpInput, setOtpInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpAttempts, setOtpAttempts] = useState(0);

  const [consequencesChecked, setConsequencesChecked] = useState(false);
  const [confirmPhrase, setConfirmPhrase] = useState("");

  const [requests, setRequests] = useState([]);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const id = setInterval(() => {
      setOtpCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [otpCooldown]);

  async function loadDeletionRequests() {
    if (!activeUserId) return;
    const { data } = await fetchAccountDeletionRequests(activeUserId);
    setRequests(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    loadDeletionRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUserId]);

  const activeRequest = useMemo(
    () =>
      requests.find((r) =>
        ["submitted", "verification_completed", "processing"].includes(r.request_status)
      ) || null,
    [requests]
  );

  async function handleSendIdentityOtp() {
    setErrorMsg("");
    setStatusMsg("");

    if (otpCooldown > 0) {
      setErrorMsg(`Please wait ${otpCooldown}s before resending OTP.`);
      return;
    }

    if (!isSupabaseConfigured || !supabase || !activeEmail) {
      setErrorMsg("Email verification service is unavailable.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: activeEmail,
        options: { shouldCreateUser: false },
      });

      if (error) {
        setErrorMsg(error.message || "Could not send verification OTP.");
        return;
      }

      setOtpSent(true);
      setOtpCooldown(45);
      setOtpAttempts(0);
      setOtpInput("");
      setStatusMsg(
        `Verification code sent to ${maskEmailAddress(activeEmail)}.`
      );
    } catch (err) {
      setErrorMsg(err?.message || "Failed to send verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyIdentityOtp(e) {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    if (otpAttempts >= 5) {
      setErrorMsg("Maximum OTP attempts exceeded. Please request a new code.");
      return;
    }

    const cleanOtp = otpInput.trim();
    if (!isEmailOtp(cleanOtp)) {
      setErrorMsg("Please enter a valid six-digit verification code.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: activeEmail,
        token: cleanOtp,
        type: "email",
      });

      if (error) {
        setOtpAttempts((prev) => prev + 1);
        setErrorMsg(error.message || "Invalid or expired OTP.");
        return;
      }

      setOtpVerified(true);
      setOtpInput("");
      setStatusMsg("Identity verified. Proceed to final confirmation.");
      setStep(4);
    } catch (err) {
      setErrorMsg(err?.message || "OTP verification failed.");
    } finally {
      setBusy(false);
    }
  }

  const canConfirmDeletion =
    otpVerified &&
    consequencesChecked &&
    confirmPhrase.trim() === "DELETE MY ACCOUNT" &&
    !busy;

  async function handleConfirmAccountDeletion(e) {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    if (!canConfirmDeletion) {
      setErrorMsg(
        "Complete identity verification, check the confirmation box, and type DELETE MY ACCOUNT."
      );
      return;
    }

    setBusy(true);
    try {
      const { data, error } = await submitAccountDeletionRequest({
        reason,
        additionalFeedback: feedback,
        identityVerified: true,
      });

      if (error) {
        setErrorMsg(error.message || "Could not submit deletion request.");
        return;
      }

      await loadDeletionRequests();
      setStep(5);
      setStatusMsg(
        data?.duplicate_prevented
          ? "An active deletion request is already open for your account."
          : "Your Deletion Request Has Been Submitted."
      );
    } catch (err) {
      setErrorMsg(err?.message || "Failed to submit account deletion request.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelRequest(reqId) {
    setErrorMsg("");
    setStatusMsg("");
    setBusy(true);
    try {
      const { data, error } = await cancelAccountDeletionRequest(reqId);
      if (error) {
        setErrorMsg(error.message || "Could not cancel deletion request.");
        return;
      }
      await logSecurityEvent({
        userId: activeUserId,
        eventType: "deletion_cancelled",
        eventLabel: "Account deletion request cancelled by user",
        status: "success",
      });
      await loadDeletionRequests();
      setStatusMsg(
        `Deletion request ${data?.request_reference || ""} has been cancelled.`
      );
      setStep(0);
    } catch (err) {
      setErrorMsg(err?.message || "Cancellation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#040914] px-4 py-6 text-slate-100 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/app/security"
            className="inline-flex items-center gap-2 rounded-xl border border-sky-400/25 bg-[#08152b]/90 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-400/50 hover:text-emerald-300"
          >
            <ArrowLeft size={15} />
            Back to Security &amp; Account
          </Link>

          {step > 0 && step < 5 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
            >
              Previous Step
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 p-3.5 text-xs font-semibold text-rose-200">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div className="flex items-start gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-3.5 text-xs font-bold text-emerald-200">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-300" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Active / Past Deletion Requests Banner */}
        {activeRequest && step !== 5 && (
          <div className="rounded-2xl border border-amber-300/40 bg-amber-400/10 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Active Deletion Request: {activeRequest.request_reference}
              </span>
              <span className="rounded-full bg-amber-300/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                {activeRequest.request_status}
              </span>
            </div>
            <p className="text-xs text-slate-200">
              Submitted on {new Date(activeRequest.requested_at).toLocaleString()}.
            </p>
            {activeRequest.request_status !== "completed" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleCancelRequest(activeRequest.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#07152c] px-3.5 py-2 text-xs font-extrabold text-white hover:border-emerald-400/40"
              >
                <XCircle size={14} className="text-rose-300" />
                CANCEL DELETION REQUEST
              </button>
            )}
          </div>
        )}

        {/* ENTRY SCREEN */}
        {step === 0 && (
          <section className="rounded-3xl border border-rose-400/35 bg-gradient-to-b from-[#1a0b16]/90 via-[#081224]/95 to-[#040914]/95 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.65)] space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/15 text-rose-300">
                <Trash2 size={24} />
              </div>
              <div>
                <h1 className="text-2xl font-black text-white">Delete Account</h1>
                <p className="mt-1 text-xs leading-6 text-slate-300 sm:text-sm">
                  Request permanent closure of your SPL LEADX account and deletion of eligible personal information.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#040d1d] p-4 text-xs leading-6 text-slate-300 space-y-1.5">
              <p>• Legitimate pending rewards, approved payouts, and statutory records are handled according to applicable Indian law and retention rules—not silently forfeited.</p>
              <p>• You can cancel a pending deletion request before completion is finalized.</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg("");
                  setStep(1);
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-red-500 px-5 py-3.5 text-xs font-black text-white shadow-[0_0_24px_rgba(244,63,94,0.35)] transition hover:brightness-110 sm:text-sm"
              >
                <Trash2 size={16} />
                DELETE MY ACCOUNT
              </button>

              <Link
                to="/app/security"
                className="inline-flex items-center rounded-2xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-xs font-bold text-slate-200 hover:border-emerald-400/40 sm:text-sm"
              >
                KEEP MY ACCOUNT
              </Link>
            </div>
          </section>
        )}

        {/* STEP 01: WARNING */}
        {step === 1 && (
          <section className="rounded-3xl border border-rose-400/35 bg-[#07152c]/95 p-6 space-y-5">
            <div className="flex items-center gap-2.5 text-rose-300">
              <ShieldAlert size={22} />
              <span className="text-xs font-extrabold uppercase tracking-wider">
                Step 01 • Impact &amp; Obligations Warning
              </span>
            </div>

            <h2 className="text-2xl font-black text-white">
              Are You Sure You Want to Leave?
            </h2>

            <ul className="space-y-2 text-xs leading-6 text-slate-300 sm:text-sm">
              <li>• Account access and profile access will be closed upon completion.</li>
              <li>• Campaign participation and referral access will end.</li>
              <li>• Active authentication sessions will be revoked.</li>
              <li>• Eligible personal information will be deleted or anonymized; certain records may be retained where legally required (such as tax, audit, or dispute obligations).</li>
              <li>• Legitimate outstanding balances, pending/approved rewards, and withdrawals are reviewed fairly rather than silently forfeited.</li>
            </ul>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-2xl bg-rose-500 px-5 py-3 text-xs font-black text-white hover:bg-rose-400 sm:text-sm"
              >
                CONTINUE
              </button>
              <Link
                to="/app/security"
                className="rounded-2xl border border-emerald-400/40 bg-emerald-400/10 px-5 py-3 text-xs font-extrabold text-emerald-300 sm:text-sm"
              >
                KEEP MY ACCOUNT
              </Link>
            </div>
          </section>
        )}

        {/* STEP 02: REASON */}
        {step === 2 && (
          <section className="rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-6 space-y-5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
              Step 02 • Optional Feedback
            </span>
            <h2 className="text-2xl font-black text-white">Why Are You Leaving?</h2>

            <div className="space-y-2">
              {LEAVE_REASONS.map((item) => (
                <label
                  key={item}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#040d1d] p-3 text-xs font-semibold text-slate-200 hover:border-sky-400/35"
                >
                  <input
                    type="radio"
                    name="leaveReason"
                    checked={reason === item}
                    onChange={() => setReason(item)}
                    className="h-4 w-4 accent-rose-400"
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-300">
                Additional Feedback (Optional)
              </label>
              <textarea
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Share any optional feedback before continuing..."
                className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] p-3 text-xs text-white outline-none focus:border-rose-400"
              />
            </div>

            <button
              type="button"
              onClick={() => setStep(3)}
              className="rounded-2xl bg-rose-500 px-5 py-3 text-xs font-black text-white hover:bg-rose-400 sm:text-sm"
            >
              CONTINUE
            </button>
          </section>
        )}

        {/* STEP 03: VERIFY IDENTITY */}
        {step === 3 && (
          <section className="rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-6 space-y-5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Step 03 • Identity Verification
            </span>
            <h2 className="text-2xl font-black text-white">Verify Your Identity</h2>
            <p className="text-xs text-slate-300">
              Registered Email:{" "}
              <span className="font-mono font-bold text-emerald-300">
                {maskEmailAddress(activeEmail)}
              </span>
            </p>

            <button
              type="button"
              disabled={busy || otpCooldown > 0}
              onClick={handleSendIdentityOtp}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-300 px-4 py-3 text-xs font-black text-slate-950 disabled:opacity-60"
            >
              <Send size={14} />
              {otpCooldown > 0
                ? `Resend in ${otpCooldown}s`
                : "SEND VERIFICATION OTP"}
            </button>

            {otpSent && (
              <form onSubmit={handleVerifyIdentityOtp} className="space-y-3 pt-2">
                <label className="block text-xs font-bold text-slate-300">
                  Enter 6-digit Verification Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={EMAIL_OTP_LENGTH}
                  value={otpInput}
                  onChange={(e) => setOtpInput(normalizeEmailOtp(e.target.value))}
                  placeholder="Enter 6-digit code"
                  className="w-full max-w-xs rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 font-mono text-sm tracking-[0.25em] text-white outline-none focus:border-emerald-400"
                  required
                />
                <div>
                  <button
                    type="submit"
                    disabled={busy || !isEmailOtp(otpInput)}
                    className="rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-black text-slate-950 disabled:opacity-60"
                  >
                    {busy ? "Verifying..." : "Verify & Continue"}
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {/* STEP 04: FINAL CONFIRMATION */}
        {step === 4 && (
          <form
            onSubmit={handleConfirmAccountDeletion}
            className="rounded-3xl border border-rose-400/40 bg-[#07152c]/95 p-6 space-y-5"
          >
            <span className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
              Step 04 • Final Confirmation
            </span>
            <h2 className="text-2xl font-black text-white">Final Confirmation</h2>
            <p className="text-xs font-semibold text-rose-200 sm:text-sm">
              Your SPL LEADX account will be permanently closed after deletion is completed.
            </p>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-[#040d1d] p-4 text-xs leading-6 text-slate-200">
              <input
                type="checkbox"
                checked={consequencesChecked}
                onChange={(e) => setConsequencesChecked(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-rose-500"
              />
              <span>
                I understand the consequences and confirm that I want to permanently delete my account.
              </span>
            </label>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-300">
                Type <span className="font-mono text-rose-300">DELETE MY ACCOUNT</span> to confirm
              </label>
              <input
                type="text"
                value={confirmPhrase}
                onChange={(e) => setConfirmPhrase(e.target.value)}
                placeholder="DELETE MY ACCOUNT"
                className="w-full rounded-xl border border-rose-400/35 bg-[#040d1d] px-4 py-3 font-mono text-xs text-white outline-none focus:border-rose-400"
              />
            </div>

            <button
              type="submit"
              disabled={!canConfirmDeletion}
              className="w-full rounded-2xl bg-gradient-to-r from-rose-500 to-red-500 py-3.5 text-xs font-black text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
            >
              {busy ? "Submitting Request..." : "CONFIRM ACCOUNT DELETION"}
            </button>
          </form>
        )}

        {/* STEP 05: SUBMITTED & REQUEST STATUS */}
        {step === 5 && (
          <section className="rounded-3xl border border-emerald-400/35 bg-[#07152c]/95 p-6 space-y-4">
            <h2 className="text-2xl font-black text-white">
              Your Deletion Request Has Been Submitted
            </h2>

            {requests[0] && (
              <div className="rounded-2xl border border-white/10 bg-[#040d1d] p-4 space-y-2 text-xs">
                <p>
                  <span className="text-slate-400">Request ID:</span>{" "}
                  <span className="font-mono font-bold text-emerald-300">
                    {requests[0].request_reference}
                  </span>
                </p>
                <p>
                  <span className="text-slate-400">Submission Date:</span>{" "}
                  <span className="font-semibold text-white">
                    {new Date(requests[0].requested_at).toLocaleString()}
                  </span>
                </p>
                <p>
                  <span className="text-slate-400">Request Status:</span>{" "}
                  <span className="font-extrabold text-amber-300">
                    {requests[0].request_status}
                  </span>
                </p>
              </div>
            )}

            <p className="text-xs leading-6 text-slate-300">
              Next steps: Our system/compliance workflow reviews obligations, revokes access upon completion, and retains only legally required records.
            </p>

            {requests[0] && requests[0].request_status !== "completed" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleCancelRequest(requests[0].id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.04] px-4 py-2.5 text-xs font-extrabold text-white hover:border-emerald-400/40"
              >
                <XCircle size={14} className="text-rose-300" />
                CANCEL DELETION REQUEST
              </button>
            )}
          </section>
        )}

        {/* Request History */}
        {requests.length > 0 && (
          <section className="rounded-2xl border border-white/10 bg-[#07152c]/90 p-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Deletion Request History
            </h3>
            <div className="divide-y divide-white/10">
              {requests.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-mono font-bold text-white">{r.request_reference}</p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(r.requested_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                      {r.request_status}
                    </span>
                    {["submitted", "verification_completed", "processing"].includes(
                      r.request_status
                    ) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleCancelRequest(r.id)}
                        className="rounded-lg border border-rose-400/35 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/20"
                      >
                        CANCEL DELETION REQUEST
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
