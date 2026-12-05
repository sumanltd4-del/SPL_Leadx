import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import {
  ShieldCheck,
  LockKeyhole,
  Mail,
  KeyRound,
  LogOut,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function SecurityPage() {
  const { user, resetPassword, logout } = useAuth();

  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [messageType, setMessageType] = React.useState("success");

  const email = user?.email || "";
  const emailVerified = Boolean(user?.email_confirmed_at);

  const handlePasswordReset = async () => {
    if (!email) {
      setMessageType("error");
      setMessage("Registered email address not found.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const result = await resetPassword(email);

      if (result?.error) {
        throw result.error;
      }

      setMessageType("success");
      setMessage("Password reset link request completed. Check your email inbox.");
    } catch (error) {
      setMessageType("error");
      setMessage(error.message || "Unable to request password reset.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-2xl space-y-5 pb-20 text-white"
    >
      {/* Header */}
      <motion.div variants={itemFadeUp}>
        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-0.5">
          <Sparkles size={11} className="text-amber-300" />
          <span className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-amber-200">
            ACCOUNT PROTECTION
          </span>
        </div>

        <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
          Security & <span className="text-green-400">Account</span>
        </h1>
        <p className="mt-1 text-xs text-slate-400 sm:text-sm">
          Manage your sign-in security and protect your SPL LEADX account.
        </p>
      </motion.div>

      {/* Security Banner */}
      <motion.div
        variants={itemFadeUp}
        className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#092c27] via-[#081933] to-[#040b17] p-4 shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:p-5"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-emerald-400/15 blur-2xl" />
        <div className="relative z-10 flex items-center gap-3.5 sm:gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-300/25 bg-emerald-400/10 text-emerald-400">
            <ShieldCheck size={24} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-white sm:text-base">
              Account Security
            </h2>
            <p className="mt-0.5 text-xs text-slate-300/85">
              Keep your login details private and secure.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Security Cards */}
      <motion.div variants={itemFadeUp} className="space-y-3">
        {/* Registered Email */}
        <div className="spl-panel flex items-center gap-3.5 rounded-2xl p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-400/10 text-sky-300">
            <Mail size={19} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-white sm:text-sm">
              Registered Email
            </p>
            <p className="mt-0.5 truncate text-xs text-slate-400">
              {email || "Email unavailable"}
            </p>
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              emailVerified
                ? "border border-emerald-300/25 bg-emerald-400/15 text-emerald-300"
                : "border border-amber-300/25 bg-amber-400/15 text-amber-300"
            }`}
          >
            {emailVerified ? "Verified" : "Unverified"}
          </span>
        </div>

        {/* Change Password */}
        <div className="spl-panel rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
              <KeyRound size={19} />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-extrabold text-white sm:text-sm">
                Change Password
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Request a secure password reset link by email.
              </p>
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.985 }}
            type="button"
            onClick={handlePasswordReset}
            disabled={loading || !email}
            className="spl-cta-emerald mt-4 w-full rounded-xl px-4 py-3 text-xs font-black disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            {loading ? "Please wait..." : "Send Password Reset Link"}
          </motion.button>
        </div>

        {/* Secure Login Tip */}
        <div className="spl-panel flex items-center gap-3.5 rounded-2xl p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-300/25 bg-emerald-400/10 text-emerald-300">
            <LockKeyhole size={19} />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-extrabold text-white sm:text-sm">
              Secure Login
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Never share your password or verification links with anyone.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Feedback Banner */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs font-semibold sm:text-sm ${
              messageType === "success"
                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                : "border-red-500/30 bg-red-500/10 text-red-300"
            }`}
          >
            {messageType === "success" ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
            )}
            <span>{message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Logout Card */}
      <motion.div
        variants={itemFadeUp}
        className="spl-panel rounded-2xl border-red-500/25 p-4 sm:p-5"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/10 text-red-400">
            <LogOut size={19} />
          </div>
          <div>
            <h3 className="text-xs font-extrabold text-white sm:text-sm">
              Sign Out
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Sign out from this device.
            </p>
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.985 }}
          type="button"
          onClick={handleLogout}
          className="mt-4 w-full rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-bold text-red-300 transition hover:bg-red-500/15 sm:text-sm"
        >
          Logout
        </motion.button>
      </motion.div>
    </motion.div>
  );
}
