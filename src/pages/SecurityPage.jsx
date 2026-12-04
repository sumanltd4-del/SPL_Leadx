
import React from "react";
import { useAuth } from "../context/AuthContext";
import {
  ShieldCheck,
  LockKeyhole,
  Mail,
  KeyRound,
  LogOut,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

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
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-sm font-semibold text-amber-400">
          ACCOUNT PROTECTION
        </p>
        <h1 className="mt-2 text-3xl font-black text-white">
          Security & Account
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Manage your sign-in security and protect your SPL LEADX account.
        </p>
      </div>

      <div className="rounded-3xl border border-emerald-400/20 bg-emerald-400/[0.06] p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-emerald-400/10 p-3 text-emerald-400">
            <ShieldCheck size={28} />
          </div>
          <div>
            <h2 className="font-bold text-white">Account Security</h2>
            <p className="mt-1 text-xs text-slate-400">
              Keep your login details private and secure.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="rounded-xl bg-blue-400/10 p-3 text-blue-300">
            <Mail size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white">Registered Email</p>
            <p className="mt-1 truncate text-sm text-slate-400">
              {email || "Email unavailable"}
            </p>
          </div>

          <span className={`text-xs font-semibold ${
            emailVerified ? "text-emerald-400" : "text-amber-400"
          }`}>
            {emailVerified ? "Verified" : "Unverified"}
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-400/10 p-3 text-amber-300">
              <KeyRound size={22} />
            </div>
            <div>
              <h3 className="font-bold text-white">Change Password</h3>
              <p className="mt-1 text-xs text-slate-400">
                Request a secure password reset link by email.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePasswordReset}
            disabled={loading || !email}
            className="mt-5 w-full rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Please wait..." : "Send Password Reset Link"}
          </button>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="rounded-xl bg-purple-400/10 p-3 text-purple-300">
            <LockKeyhole size={22} />
          </div>
          <div>
            <h3 className="font-semibold text-white">Secure Login</h3>
            <p className="mt-1 text-xs text-slate-400">
              Never share your password or verification links with anyone.
            </p>
          </div>
        </div>
      </div>

      {message && (
        <div className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
          messageType === "success"
            ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
            : "border-red-400/20 bg-red-400/10 text-red-300"
        }`}>
          {messageType === "success" ? (
            <CheckCircle2 size={18} className="shrink-0" />
          ) : (
            <AlertCircle size={18} className="shrink-0" />
          )}
          {message}
        </div>
      )}

      <div className="rounded-2xl border border-red-400/20 bg-red-400/[0.04] p-5">
        <div className="flex items-center gap-3">
          <LogOut size={22} className="text-red-400" />
          <div>
            <h3 className="font-bold text-white">Sign Out</h3>
            <p className="mt-1 text-xs text-slate-400">
              Sign out from this device.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-4 w-full rounded-xl border border-red-400/30 px-4 py-3 font-semibold text-red-300 transition hover:bg-red-400/10"
        >
          Logout
        </button>
      </div>
    </div>
  );
}
