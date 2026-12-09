
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  LockKeyhole,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Save,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const {
    updatePassword,
    logout,
    session,
    loading: authLoading,
    isSupabaseConfigured,
  } = useAuth();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!session?.user) {
      setError("Your reset link is invalid or has expired. Please request a new one.");
      return;
    }

    if (password.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your password and confirmation do not match.");
      return;
    }

    if (!isSupabaseConfigured || typeof updatePassword !== "function") {
      setError("Password recovery is unavailable right now.");
      return;
    }

    setSubmitting(true);

    try {
      const { error: updateError } = await updatePassword(password);

      if (updateError) {
        setError(updateError.message || "Unable to update your password.");
        return;
      }

      setSuccess(true);

      // End the recovery session before returning to the login page.
      if (typeof logout === "function") {
        await logout();
      }

      navigate("/login", {
        replace: true,
        state: { passwordResetSuccess: true },
      });
    } catch (err) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const hasRecoverySession = Boolean(session?.user);

  return (
    <main className="spl-reset-page relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8">
      <style>{`
        .spl-reset-page {
          isolation: isolate;
          background:
            radial-gradient(ellipse at 50% 0%, rgba(0, 170, 255, .19), transparent 45%),
            radial-gradient(ellipse at 0% 100%, rgba(0, 105, 255, .12), transparent 40%),
            linear-gradient(145deg, #020817 0%, #061a35 52%, #020817 100%);
        }
        .spl-reset-glass {
          background: linear-gradient(145deg, rgba(8, 30, 60, .94), rgba(3, 14, 33, .97));
          border: 1px solid rgba(30, 180, 255, .35);
          box-shadow: 0 0 35px rgba(0, 130, 255, .12), 0 24px 70px rgba(0,0,0,.35);
          backdrop-filter: blur(18px);
        }
        .spl-reset-input {
          color: #f8fafc;
          color-scheme: dark;
          -webkit-text-fill-color: #f8fafc;
        }
        .spl-reset-input::placeholder { color: #71849d; }
        .spl-reset-button {
          background: linear-gradient(100deg, #00b8ed, #25ddf3, #008de8);
          color: #001323;
          box-shadow: 0 0 22px rgba(0, 190, 255, .22);
        }
        .spl-reset-button:disabled { opacity: .55; cursor: not-allowed; }
        @media (prefers-reduced-motion: reduce) {
          .spl-reset-page *, .spl-reset-page *::before, .spl-reset-page *::after {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-24 top-20 h-64 w-64 rounded-full bg-sky-500/10 blur-[100px]" />
        <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-600/10 blur-[110px]" />
        <div className="absolute left-[18%] top-[25%] h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_12px_3px_rgba(34,211,238,.5)]" />
        <div className="absolute right-[18%] top-[62%] h-1 w-1 rounded-full bg-sky-300 shadow-[0_0_12px_3px_rgba(56,189,248,.5)]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <Link
          to="/login"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"
        >
          <ArrowLeft size={17} />
          Back to Login
        </Link>

        <section className="spl-reset-glass rounded-[28px] p-6 sm:p-8">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-cyan-300/40 bg-cyan-400/10 shadow-[0_0_30px_rgba(0,190,255,.13)]">
              <LockKeyhole size={35} className="text-cyan-300" />
            </div>

            <h1 className="text-3xl font-black tracking-tight text-white">
              Reset <span className="text-cyan-300">Password</span>
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-400">
              Create a new password to secure your SPL LEADX account.
            </p>
          </div>

          {authLoading ? (
            <div className="flex flex-col items-center gap-3 py-8 text-sm text-slate-400">
              <Loader2 size={28} className="animate-spin text-cyan-300" />
              Verifying your reset link...
            </div>
          ) : !hasRecoverySession ? (
            <div className="rounded-2xl border border-red-400/25 bg-red-500/10 p-5 text-center">
              <AlertCircle size={30} className="mx-auto text-red-300" />
              <h2 className="mt-3 font-bold text-white">
                Reset Link Invalid or Expired
              </h2>
              <p className="mt-2 text-xs leading-5 text-slate-300">
                Please request a new password reset link to continue.
              </p>
              <Link
                to="/forgot-password"
                className="mt-5 inline-flex items-center justify-center rounded-xl bg-cyan-400 px-5 py-3 text-sm font-bold text-slate-950"
              >
                Request New Link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="new-password"
                  className="mb-2 block text-sm font-semibold text-slate-200"
                >
                  New Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-300"
                  />
                  <input
                    id="new-password"
                    name="new-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                    }}
                    minLength={8}
                    required
                    className="spl-reset-input w-full rounded-2xl border border-sky-400/30 bg-[#041329]/90 py-4 pl-12 pr-12 text-sm outline-none transition focus:border-cyan-300 focus:ring-2 focus:ring-cyan-400/20"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Use at least 8 characters.
                </p>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-2 block text-sm font-semibold text-slate-200"
                >
                  Confirm New Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-300"
                  />
                  <input
                    id="confirm-password"
                    name="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setError("");
                    }}
                    required
                    className="spl-reset-input w-full rounded-2xl border border-sky-400/30 bg-[#041329]/90 py-4 pl-12 pr-12 text-sm outline-none transition focus:border-cyan-300 focus:ring-2 focus:ring-cyan-400/20"
                  />
                  <button
                    type="button"
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                    onClick={() => setShowConfirm((value) => !value)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300"
                  >
                    {showConfirm ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    role="alert"
                    className="flex items-start gap-2 overflow-hidden rounded-xl border border-red-400/25 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                  >
                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={submitting}
                className="spl-reset-button flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-sm font-extrabold transition active:scale-[.985]"
              >
                {submitting ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    Updating Password...
                  </>
                ) : (
                  <>
                    Update Password
                    <Save size={18} />
                  </>
                )}
              </button>
            </form>
          )}

          <div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={16} className="text-cyan-300" />
            Secure account protection
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-slate-500">
          Need help?{" "}
          <Link to="/login" className="font-bold text-cyan-300 hover:text-white">
            Return to Login
          </Link>
        </p>
      </motion.div>
    </main>
  );
}
