import { EMAIL_OTP_LENGTH, isEmailOtp, normalizeEmailOtp } from "../lib/emailOtp.js";

import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Mail,
  ShieldCheck,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  RefreshCw,
  LockKeyhole,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import DownloadAppButton from "../components/ui/DownloadAppButton";

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { verifyEmailOtp, resendVerificationEmail } = useAuth();

  const initialEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [verified, setVerified] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();

    if (!cleanEmail) {
      setError("Please enter your registered email address.");
      return;
    }

    if (!isEmailOtp(cleanOtp)) {
      setError("Please enter the valid 6-digit OTP.");
      return;
    }

    setLoading(true);

    try {
      const { error: verifyError } = await verifyEmailOtp(
        cleanEmail,
        cleanOtp
      );

      if (verifyError) {
        setError(
          verifyError.message ||
            "OTP verification failed. Please check your code."
        );
        return;
      }

      setVerified(true);
      setMessage(
        "Your SPL LEADX account has been verified successfully."
      );
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your registered email address.");
      return;
    }

    setResending(true);

    try {
      const { error: resendError } =
        await resendVerificationEmail(cleanEmail);

      if (resendError) {
        setError(resendError.message || "Could not resend OTP.");
      } else {
        setMessage("A new verification email has been requested.");
        setOtp("");
      }
    } catch (err) {
      setError(err.message || "Unable to resend verification email.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-white flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <Link
          to="/register"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-8"
        >
          <ArrowLeft size={17} />
          Back to Registration
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-white/10 bg-[#101827] p-6 sm:p-8 shadow-2xl"
        >
          <div className="flex justify-center mb-6">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              {verified ? (
                <CheckCircle2 size={32} className="text-[#101827]" />
              ) : (
                <ShieldCheck size={32} className="text-[#101827]" />
              )}
            </div>
          </div>

          <div className="text-center mb-7">
            <p className="text-amber-400 text-xs font-bold tracking-[0.25em] mb-2">
              SPL LEADX SECURITY
            </p>

            <h1 className="text-2xl font-bold">
              {verified ? "Email Verified!" : "Verify Your Email"}
            </h1>

            <p className="text-sm text-slate-400 mt-3 leading-6">
              {verified
                ? "Your email verification is complete. You can now continue to login."
                : "Enter the 6-digit verification code sent to your registered email address."}
            </p>
          </div>

          {verified ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-center">
                <CheckCircle2
                  className="mx-auto text-emerald-400 mb-2"
                  size={25}
                />
                <p className="text-sm text-emerald-300">{message}</p>
              </div>

              <button
                onClick={() =>
                  navigate("/login?verified=1", { replace: true })
                }
                className="w-full rounded-xl bg-gradient-to-r from-amber-300 to-yellow-500 py-3.5 font-bold text-[#111827] hover:brightness-110 transition"
              >
                Continue to Login
              </button>
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-5">
              <div>
                <label className="text-sm text-slate-300 mb-2 block">
                  Registered Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                    className="w-full rounded-xl border border-white/10 bg-[#080F1C] py-3.5 pl-11 pr-4 text-sm outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm text-slate-300 mb-2 block">
                  6-Digit Email OTP
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={EMAIL_OTP_LENGTH}
                    value={otp}
                    onChange={(e) =>
                      setOtp(
                        normalizeEmailOtp(e.target.value)
                      )
                    }
                    placeholder="Enter 6-digit OTP"
                    required
                    className="w-full rounded-xl border border-white/10 bg-[#080F1C] py-4 pl-11 pr-4 text-center text-xl font-bold tracking-[0.35em] outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                  {error}
                </p>
              )}

              {message && (
                <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || !isEmailOtp(otp)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-500 py-3.5 font-bold text-[#111827] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} />
                    Verify Email
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResend}
                disabled={resending || loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-sm font-semibold text-slate-300 hover:bg-white/5 disabled:opacity-50"
              >
                {resending ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <RefreshCw size={17} />
                )}
                {resending ? "Sending..." : "Resend Verification Email"}
              </button>
            </form>
          )}

          <div className="mt-7 border-t border-white/10 pt-5 text-center">
            <p className="text-xs text-slate-500">
              Your account security is protected by SPL LEADX.
            </p>
          </div>
        </motion.div>

        <div className="mt-6 flex justify-center">
          <DownloadAppButton />
        </div>
      </div>
    </div>
  );
}
