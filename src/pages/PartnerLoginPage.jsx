
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { portalDestination } from "../utils/accountAccess";

export default function PartnerLoginPage() {
  const navigate = useNavigate();

  const { login, isSupabaseConfigured } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase authentication is not configured.");
      return;
    }

    setLoading(true);

    try {
      // Step 1: Authenticate with Supabase.
      const result = await login(email, password);

      if (result.error) {
        throw result.error;
      }

      const loggedInUser = result.data?.user;

      if (!loggedInUser) {
        throw new Error("Unable to verify your account.");
      }

      // Authoritative scoped access is separate from unrestricted legacy admin.
      const { data: access, error: accessError } =
        await supabase.rpc("spl_access_context");
      if (accessError || !access || access.user_id !== loggedInUser.id) {
        throw new Error("Unable to confirm this account's portal access. Please retry.");
      }
      if (!access.session_valid) {
        throw new Error("This session is not recognized. Please sign in again.");
      }
      const destination = portalDestination(access, loggedInUser.id);
      if (destination) {
        // Staff workspace enforces MFA and server-assigned module permissions.
        navigate(destination, { replace: true });
        return;
      }

      // Preserve existing unrestricted administrators without elevating scoped staff.
      const { data: roleData, error: roleError } = await supabase
        .from("user_roles").select("role").eq("id", loggedInUser.id).maybeSingle();
      if (roleError) throw new Error("Unable to confirm administrator access. Please retry.");
      const legacyDestination = portalDestination(access, loggedInUser.id, roleData?.role);
      if (legacyDestination) {
        navigate(legacyDestination, { replace: true });
        return;
      }
      setError("This account has no assigned staff or administrator role. Your member dashboard remains available.");

    } catch (err) {
      setError(
        err?.message || "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080E19] px-4 py-10 text-white">

      <div className="pointer-events-none absolute -left-28 top-10 h-72 w-72 rounded-full bg-blue-500/10 blur-[100px]" />

      <div className="pointer-events-none absolute -right-28 bottom-10 h-72 w-72 rounded-full bg-amber-400/10 blur-[100px]" />

      <div className="relative w-full max-w-md">

        <button
          type="button"
          onClick={() => navigate("/app/profile")}
          className="mb-7 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Profile
        </button>

        <section className="partner-login-glass rounded-3xl p-6 sm:p-8">

          <div className="mb-7 text-center">

            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-amber-300/30 bg-gradient-to-br from-amber-300/20 to-blue-400/10 text-amber-300 shadow-xl">
              <ShieldCheck size={38} />
            </div>

            <p className="text-xs font-bold tracking-[0.25em] text-amber-400">
              SPL LEADX
            </p>

            <h1 className="mt-3 text-2xl font-bold">
              Partner Login
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Super Admin and assigned staff access
            </p>

          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Account Email
              </label>

              <div className="partner-input flex items-center gap-3 rounded-xl px-4">
                <Mail size={19} className="shrink-0 text-amber-400" />

                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter account email"
                  autoComplete="username"
                  required
                  className="w-full bg-transparent py-4 text-white outline-none placeholder:text-slate-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Password
              </label>

              <div className="partner-input flex items-center gap-3 rounded-xl px-4">
                <Lock size={19} className="shrink-0 text-amber-400" />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full bg-transparent py-4 text-white outline-none placeholder:text-slate-500"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-500 py-4 font-bold text-slate-950 shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle size={20} className="animate-spin" />
                  Verifying Access...
                </>
              ) : (
                <>
                  <ShieldCheck size={20} />
                  Secure Partner Login
                </>
              )}
            </button>

          </form>

          <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-3 text-center">
            <p className="text-xs leading-5 text-slate-400">
              Restricted Partner Portal.
              Only authorized administrators and assigned staff can enter.
              Staff use two-step verification and see only their assigned modules.
            </p>
          </div>

        </section>

        <p className="mt-6 text-center text-xs text-slate-500">
          © SPL LEADX · Secure Partner Portal
        </p>

      </div>

      <style>{`
        .partner-login-glass {
          border: 1px solid rgba(148,190,220,0.20);
          background: linear-gradient(
            145deg,
            rgba(34,55,78,0.80),
            rgba(12,22,38,0.92)
          );
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
          box-shadow:
            inset 0 1px 0 rgba(255,255,255,0.10),
            0 25px 70px rgba(0,0,0,0.35);
        }

        .partner-input {
          border: 1px solid rgba(148,190,220,0.18);
          background: rgba(255,255,255,0.045);
          transition: border-color 0.25s ease,
                      background 0.25s ease;
        }

        .partner-input:focus-within {
          border-color: rgba(243,201,105,0.65);
          background: rgba(255,255,255,0.07);
        }
      `}</style>

    </main>
  );
}
