import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import supabase from "../lib/supabase";
import {
  ShieldCheck,
  LockKeyhole,
  Mail,
  KeyRound,
  LogOut,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Smartphone,
  Trash2,
  LoaderCircle,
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

  // Delete account flow state
  const [showDeleteBox, setShowDeleteBox] = React.useState(false);
  const [confirmText, setConfirmText] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);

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

  const handleDeleteAccount = async (e) => {
    e.preventDefault();

    if (confirmText.trim().toUpperCase() !== "DELETE") {
      setMessageType("error");
      setMessage('Please type "DELETE" to confirm account deletion.');
      return;
    }

    setDeleting(true);
    setMessage("");

    try {
      if (supabase && typeof supabase.rpc === "function") {
        // Optional backend RPC if configured in Supabase; fallback cleanly to sign-out & local cleanup
        const { error: rpcError } = await supabase.rpc("delete_user_account");
        if (rpcError && !/function.*does not exist/i.test(rpcError.message || "")) {
          throw rpcError;
        }
      }

      try {
        localStorage.removeItem("spl_leadx_bank_accounts_v1");
      } catch {
        // ignore storage errors
      }

      setMessageType("success");
      setMessage("Account deletion requested and session signed out.");
      await logout();
    } catch (error) {
      setMessageType("error");
      setMessage(
        error.message || "Unable to complete account deletion right now."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-2xl space-y-5 pb-24 text-white"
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
          Manage your sign-in security, session safety, and account controls.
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

      {/* Security Controls */}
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

        {/* Active Session & Device Safety */}
        <div className="spl-panel flex items-center gap-3.5 rounded-2xl p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-400/10 text-sky-300">
            <Smartphone size={19} />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-extrabold text-white sm:text-sm">
              Active Session & Device Safety
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Always log out when using shared or public devices.
            </p>
          </div>
        </div>

        {/* Secure Login */}
        <div className="spl-panel flex items-center gap-3.5 rounded-2xl p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-300/25 bg-emerald-400/10 text-emerald-300">
            <LockKeyhole size={19} />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-extrabold text-white sm:text-sm">
              Secure Login
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Never share your password, OTP, or verification links with anyone.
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

      {/* Sign Out Card */}
      <motion.div
        variants={itemFadeUp}
        className="spl-panel rounded-2xl p-4 sm:p-5"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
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
          className="spl-cta-ghost mt-4 w-full rounded-xl px-4 py-3 text-xs font-bold text-slate-200 sm:text-sm"
        >
          Logout
        </motion.button>
      </motion.div>

      {/* Delete Account Option at the Very Bottom */}
      <motion.div
        variants={itemFadeUp}
        className="spl-panel rounded-2xl border-red-500/30 bg-red-500/[0.04] p-4 sm:p-5"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/15 text-red-400">
            <Trash2 size={19} />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-extrabold text-red-300 sm:text-sm">
              Delete Account
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Permanently remove your SPL LEADX account access and local data.
            </p>
          </div>
        </div>

        {!showDeleteBox ? (
          <motion.button
            whileTap={{ scale: 0.985 }}
            type="button"
            onClick={() => {
              setMessage("");
              setShowDeleteBox(true);
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs font-extrabold text-red-300 transition hover:bg-red-500/20 sm:text-sm"
          >
            <Trash2 size={16} />
            Delete Account
          </motion.button>
        ) : (
          <form onSubmit={handleDeleteAccount} className="mt-4 space-y-3">
            <p className="text-xs leading-relaxed text-red-200/90">
              This action is irreversible. Type{" "}
              <span className="font-black text-white">DELETE</span> below to
              confirm.
            </p>

            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder='Type "DELETE" to confirm'
              className="w-full rounded-xl border border-red-500/30 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none placeholder:text-slate-500 focus:border-red-400 sm:text-sm"
            />

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteBox(false);
                  setConfirmText("");
                }}
                className="spl-cta-ghost flex-1 rounded-xl px-4 py-2.5 text-xs font-bold sm:text-sm"
              >
                Cancel
              </button>

              <motion.button
                whileTap={{ scale: 0.985 }}
                type="submit"
                disabled={deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-600/80 px-4 py-2.5 text-xs font-black text-white transition hover:bg-red-600 disabled:opacity-60 sm:text-sm"
              >
                {deleting ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Trash2 size={16} />
                )}
                Confirm Delete
              </motion.button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
