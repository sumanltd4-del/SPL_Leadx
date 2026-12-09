
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Mail,
  Send,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";

export default function ForgotPasswordPage() {
  const { resetPassword, isSupabaseConfigured } = useAuth();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess(false);

    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!isSupabaseConfigured) {
      setError("Authentication is not configured. Please try again later.");
      return;
    }

    if (typeof resetPassword !== "function") {
      setError("Password recovery is unavailable right now.");
      return;
    }

    setLoading(true);

    try {
      const { error: resetError } = await resetPassword(cleanEmail);

      if (resetError) {
        setError(resetError.message || "Unable to send the reset email.");
        return;
      }

      setSuccess(true);
    } catch (err) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="spl-recovery-page relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8">
      <style>{`
        .spl-recovery-page {
          isolation: isolate;
          background:
            radial-gradient(ellipse at 50% 0%, rgba(0, 170, 255, .19), transparent 45%),
            radial-gradient(ellipse at 0% 100%, rgba(0, 105, 255, .12), transparent 40%),
            linear-gradient(145deg, #020817 0%, #061a35 52%, #020817 100%);
        }
        .spl-recovery-glass {
          background: linear-gradient(145deg, rgba(8, 30, 60, .94), rgba(3, 14, 33, .97));
          border: 1px solid rgba(30, 180, 255, .35);
          box-shadow: 0 0 35px rgba(0, 130, 255, .12), 0 24px 70px rgba(0,0,0,.35);
          backdrop-filter: blur(18px);
        }
        .spl-recovery-input {
          color: #f8fafc;
          color-scheme: dark;
          -webkit-text-fill-color: #f8fafc;
        }
        .spl-recovery-input::placeholder { color: #71849d; }
        .spl-recovery-button {
          background: linear-gradient(100deg, #00b8ed, #25ddf3, #008de8);
          color: #001323;
          box-shadow: 0 0 22px rgba(0, 190, 255, .22);
        }
        .spl-recovery-button:disabled { opacity: .55; cursor: not-allowed; }
        @media (prefers-reduced-motion: reduce) {
          .spl-recovery-page *, .spl-recovery-page *::before, .spl-recovery-page *::after {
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

        <section className="spl-recovery-glass rounded-[28px] p-6 sm:p-8">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-cyan-300/40 bg-cyan-400/10 shadow-[0_0_30px_rgba(0,190,255,.13)]">
              <KeyRound size={36} className="text-cyan-300" />
            </div>

            <h1 className="text-3xl font-black tracking-tight text-white">
              Forgot <span className="text-cyan-300">Password?</span>
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-400">
              Enter your registered email address. We'll send you a secure
              password reset link.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="recovery-email"
                className="mb-2 block text-sm font-semibold text-slate-200"
              >
                Registered Email Address
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-300"
                />
                <input
                  id="recovery-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                    setSuccess(false);
                  }}
                  required
                  className="spl-recovery-input w-full rounded-2xl border border-sky-400/30 bg-[#041329]/90 py-4 pl-12 pr-4 text-sm outline-none transition focus:border-cyan-300 focus:ring-2 focus:ring-cyan-400/20"
                />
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

              {success && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="status"
                  className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4"
                >
                  <div className="flex items-center gap-2 font-bold text-emerald-300">
                    <CheckCircle2 size={19} />
                    Reset email request submitted
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-300">
                    If an account exists for this email, a password reset
                    link will be sent. Please check your inbox and spam folder.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={loading}
              className="spl-recovery-button flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-sm font-extrabold transition active:scale-[.985]"
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Sending Reset Link...
                </>
              ) : (
                <>
                  Send Reset Link
                  <Send size={18} />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={16} className="text-cyan-300" />
            Secure password recovery powered by Supabase
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-slate-500">
          Remember your password?{" "}
          <Link to="/login" className="font-bold text-cyan-300 hover:text-white">
            Sign In
          </Link>
        </p>
      </motion.div>
    </main>
  );
}
