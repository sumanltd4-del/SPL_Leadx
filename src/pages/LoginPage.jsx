
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Loader2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isSupabaseConfigured } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!isSupabaseConfigured) {
      setError(
        "SPL LEADX authentication is not configured. Please try again later."
      );
      return;
    }

    setLoading(true);

    try {
      const { data, error: loginError } = await login(
        cleanEmail,
        password
      );

      if (loginError) {
        setError(
          loginError.message ||
            "Login failed. Please check your email and password."
        );
        return;
      }

      if (!data?.session) {
        setError(
          "Login session was not created. Please verify your email and try again."
        );
        return;
      }

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">

      <div className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-blue-600/10 blur-[100px]" />
      <div className="pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-yellow-500/10 blur-[100px]" />

      <motion.div
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative w-full max-w-md"
      >
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-yellow-400"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        <div className="glass-card overflow-hidden p-7 shadow-2xl sm:p-9">

          <div className="mb-8 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-yellow-200 to-yellow-600 text-3xl font-extrabold text-black shadow-lg shadow-yellow-500/20">
              S
            </div>

            <h1 className="text-2xl font-extrabold tracking-wide text-white">
              SPL <span className="gold-text">LEADX</span>
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Welcome back! Sign in to continue.
            </p>
          </div>

          <div className="mb-7 rounded-xl border border-yellow-400/15 bg-yellow-400/[0.06] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-yellow-300">
              <Sparkles size={17} />
              Welcome Back
            </div>
            <p className="mt-1 text-xs leading-6 text-slate-400">
              Access your campaigns, leads, rewards and account dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-sm font-semibold text-slate-200"
              >
                Email Address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-premium pl-11"
                  required
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="text-sm font-semibold text-slate-200"
                >
                  Password
                </label>

                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="text-xs font-semibold text-yellow-400 hover:text-yellow-300"
                >
                  Forgot Password?
                </button>
              </div>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-premium px-11"
                  required
                />

                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-yellow-400"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="gold-button flex w-full items-center justify-center gap-2 py-4 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
                  <ShieldCheck size={18} />
                </>
              )}
            </button>

          </form>

          <div className="my-7 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs text-slate-500">NEW TO SPL LEADX?</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <Link
            to="/register"
            className="flex w-full items-center justify-center rounded-xl border border-white/15 py-3.5 text-sm font-semibold text-white transition hover:border-yellow-400/50 hover:bg-white/5"
          >
            Create New Account
          </Link>

          <p className="mt-7 text-center text-xs leading-6 text-slate-500">
            <ShieldCheck size={14} className="mr-1 inline text-green-400" />
            Your account security matters to us.
          </p>

        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          © {new Date().getFullYear()} SPL LEADX. All rights reserved.
        </p>

      </motion.div>
    </main>
  );
}
