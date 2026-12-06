
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import {
  ArrowLeft,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Loader2,
  Crown,
  Zap,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import DownloadAppButton from "../components/ui/DownloadAppButton";

const particles = Array.from({ length: 8 }, (_, index) => ({
  id: index,
  left: `${(index * 37 + 11) % 100}%`,
  top: `${(index * 53 + 7) % 100}%`,
  delay: `${(index % 4) * 0.7}s`,
  duration: `${7 + (index % 3)}s`,
}));

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, loginWithPin, isSupabaseConfigured } = useAuth();

  const [loginMode, setLoginMode] = useState("password");
  const [showPassword, setShowPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorKey, setErrorKey] = useState(0);

  function showLoginError(message) {
    setError(message);
    setErrorKey((previous) => previous + 1);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showLoginError("Please enter a valid email address.");
      return;
    }

    if (!isSupabaseConfigured) {
      showLoginError(
        "SPL LEADX authentication is not configured. Please try again later."
      );
      return;
    }

    setLoading(true);

    try {
      if (loginMode === "pin") {
        if (!/^\d{6}$/.test(pin.trim())) {
          showLoginError("Please enter your 6-digit PIN.");
          return;
        }

        if (typeof loginWithPin !== "function") {
          showLoginError("PIN login is unavailable right now.");
          return;
        }

        const { data, error: pinError } = await loginWithPin(
          cleanEmail,
          pin.trim()
        );

        if (pinError) {
          showLoginError(pinError.message || "Invalid 6-digit PIN.");
          return;
        }

        if (data?.pinVerified || data?.session) {
          navigate("/dashboard", { replace: true });
          return;
        }

        showLoginError("Please sign in with your password to continue.");
        return;
      }

      if (!password) {
        showLoginError("Please enter your password.");
        return;
      }

      if (typeof login !== "function") {
        showLoginError(
          "Login service is not available. Please refresh and try again."
        );
        return;
      }

      const { data, error: loginError } = await login(cleanEmail, password);

      if (loginError) {
        const message = loginError.message || "";
        const lowerMessage = message.toLowerCase();

        if (
          lowerMessage.includes("email not confirmed") ||
          lowerMessage.includes("email_not_confirmed")
        ) {
          showLoginError("Please verify your email address before signing in.");
        } else if (lowerMessage.includes("invalid login credentials")) {
          showLoginError(
            "Incorrect email or password. Please check your details."
          );
        } else {
          showLoginError(
            message || "Login failed. Please check your email and password."
          );
        }

        return;
      }

      if (!data?.session) {
        showLoginError(
          "Login session was not created. Please verify your email and try again."
        );
        return;
      }

      navigate("/dashboard", { replace: true });
    } catch (err) {
      showLoginError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="spl-login-page relative flex min-h-screen flex-col items-center overflow-hidden px-4 py-8 sm:py-10">
      <style>{`
        .spl-login-page {
          isolation: isolate;
          background:
            radial-gradient(ellipse at 50% 0%, rgba(0, 91, 210, .20), transparent 43%),
            radial-gradient(ellipse at 0% 65%, rgba(0, 111, 255, .10), transparent 38%),
            radial-gradient(ellipse at 100% 75%, rgba(255, 174, 0, .08), transparent 38%),
            linear-gradient(145deg, #020714 0%, #06152d 48%, #020713 100%);
        }

        .spl-login-input {
          color-scheme: dark;
          color: #f8fafc;
          -webkit-text-fill-color: #f8fafc;
        }

        .spl-login-input::placeholder {
          color: #718096;
          opacity: 1;
        }

        .spl-login-input:-webkit-autofill,
        .spl-login-input:-webkit-autofill:hover,
        .spl-login-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #f8fafc !important;
          caret-color: white !important;
          -webkit-box-shadow: 0 0 0 1000px #061326 inset !important;
          transition: background-color 99999s ease-out;
        }

        .spl-login-particle {
          position: absolute;
          width: 3px;
          height: 3px;
          border-radius: 50%;
          background: #5bcaff;
          box-shadow: 0 0 8px rgba(22,141,255,.7);
          animation: splLoginFloat 8s ease-in-out infinite;
          pointer-events: none;
          will-change: transform;
        }

        .spl-login-particle.gold {
          background: #ffd45c;
          box-shadow: 0 0 8px rgba(255,177,0,.65);
        }

        @keyframes splLoginFloat {
          0%, 100% {
            transform: translate3d(0, 0, 0);
            opacity: .3;
          }
          50% {
            transform: translate3d(6px, -12px, 0);
            opacity: .8;
          }
        }

        .spl-login-ring {
          position: absolute;
          inset: -9px;
          border: 1.5px solid transparent;
          border-top-color: rgba(255,202,65,.85);
          border-bottom-color: rgba(0,157,255,.8);
          border-radius: 50%;
          animation: splLoginSpin 14s linear infinite;
          will-change: transform;
        }

        @keyframes splLoginSpin {
          to { transform: rotate(360deg); }
        }

        .spl-login-logo-glow {
          filter: drop-shadow(0 0 10px rgba(255,190,40,.3));
        }

        .spl-login-crown {
          transform: rotate(-5deg);
        }

        .spl-login-card {
          position: relative;
          isolation: isolate;
          background: linear-gradient(145deg, rgba(8,27,57,.97), rgba(3,12,29,.97));
          border: 1px solid rgba(54,169,255,.48);
          box-shadow:
            0 0 20px rgba(0,119,255,.15),
            0 15px 40px rgba(0,0,0,.35);
        }

        .spl-login-gold-button {
          position: relative;
          overflow: hidden;
          color: #101827;
          background: linear-gradient(
            110deg,
            #ffcf43 0%,
            #fff0a5 23%,
            #f8b900 53%,
            #ffe17a 78%,
            #e99a00 100%
          );
          box-shadow: 0 0 18px rgba(255,183,0,.22);
          transition: transform .18s ease, filter .18s ease;
        }

        .spl-login-gold-button:active {
          transform: scale(.985);
        }

        .spl-login-gold-button:disabled {
          cursor: not-allowed;
          opacity: .6;
        }

        .spl-login-error-shake {
          animation: splLoginShake .3s ease-in-out;
        }

        @keyframes splLoginShake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }

        @media (prefers-reduced-motion: reduce) {
          .spl-login-page *,
          .spl-login-page *::before,
          .spl-login-page *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* LIGHTWEIGHT BACKGROUND */}

      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {particles.map((particle) => (
          <span
            key={particle.id}
            className={`spl-login-particle ${
              particle.id % 3 === 0 ? "gold" : ""
            }`}
            style={{
              left: particle.left,
              top: particle.top,
              animationDelay: particle.delay,
              animationDuration: particle.duration,
            }}
          />
        ))}

        <div className="absolute -left-32 top-32 h-64 w-64 rounded-full bg-blue-600/10 blur-[90px]" />
        <div className="absolute -right-32 bottom-28 h-64 w-64 rounded-full bg-amber-500/10 blur-[90px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md"
      >
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-amber-300"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        {/* BRANDING */}

        <div className="relative mb-9 flex flex-col items-center text-center">
          <div className="relative mb-3 flex h-32 w-32 items-center justify-center">
            <div className="spl-login-ring" />

            <div className="spl-login-logo-glow relative z-10 flex h-24 w-24 items-center justify-center rounded-full border border-amber-300/70 bg-gradient-to-br from-[#10284d] via-[#050c1c] to-[#2b1b08]">
              <img
                src="/icons/spl-leadx-icon-192.png"
                alt="SPL LEADX Logo"
                width="78"
                height="78"
                fetchPriority="high"
                className="h-[78px] w-[78px] rounded-full object-contain"
              />
            </div>

            <div className="spl-login-crown absolute -top-5 z-20 text-amber-300">
              <Crown size={30} fill="currentColor" strokeWidth={1.4} />
            </div>
          </div>

          <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl">
            SPL <span className="gold-text">LEADX</span>
          </h1>

          <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.35em] text-sky-300">
            Lead <span className="mx-2 text-amber-300">•</span>
            Earn <span className="mx-2 text-amber-300">•</span>
            Grow
          </p>
        </div>

        {/* LOGIN CARD */}

        <section className="spl-login-card overflow-hidden rounded-[28px] p-6 sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-amber-300/60 bg-[#09162c]">
              <img
                src="/icons/spl-leadx-icon-192.png"
                alt="SPL LEADX"
                width="48"
                height="48"
                className="h-12 w-12 rounded-full object-contain"
              />
            </div>

            <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
              Welcome <span className="gold-text">Back</span>
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              Sign in using your Password or 6-Digit PIN.
            </p>
          </div>

          {/* LOGIN MODE SWITCHER */}

          <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-sky-400/25 bg-[#040d1d]/90 p-1.5">
            <button
              type="button"
              onClick={() => {
                setLoginMode("password");
                setError("");
              }}
              className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                loginMode === "password"
                  ? "bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-950 shadow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Password Login
            </button>

            <button
              type="button"
              onClick={() => {
                setLoginMode("pin");
                setError("");
              }}
              className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                loginMode === "pin"
                  ? "bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-950 shadow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              6-Digit PIN Login
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* EMAIL */}

            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-sm font-semibold text-slate-200"
              >
                Email Address
              </label>

              <div className="group relative">
                <Mail
                  size={19}
                  className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-sky-300 transition group-focus-within:text-amber-300"
                />

                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) setError("");
                  }}
                  className="spl-login-input block w-full rounded-2xl border border-blue-400/35 bg-[#061326]/90 py-[15px] pl-12 pr-4 text-sm outline-none transition-colors duration-150 placeholder:text-slate-500 focus:border-sky-300 focus:ring-2 focus:ring-sky-400/20"
                  required
                />
              </div>
            </div>

            {/* PASSWORD OR PIN */}

            {loginMode === "password" ? (
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor="login-password"
                    className="text-sm font-semibold text-slate-200"
                  >
                    Password
                  </label>

                  <button
                    type="button"
                    onClick={() => navigate("/forgot-password")}
                    className="text-xs font-semibold text-amber-300 transition hover:text-sky-300"
                  >
                    Forgot Password?
                  </button>
                </div>

                <div className="group relative">
                  <LockKeyhole
                    size={19}
                    className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-sky-300 transition group-focus-within:text-amber-300"
                  />

                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (error) setError("");
                    }}
                    className="spl-login-input block w-full rounded-2xl border border-blue-400/35 bg-[#061326]/90 py-[15px] pl-12 pr-12 text-sm outline-none transition-colors duration-150 placeholder:text-slate-500 focus:border-sky-300 focus:ring-2 focus:ring-sky-400/20"
                    required
                  />

                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 transition hover:text-amber-300"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="login-pin"
                  className="mb-2 block text-sm font-semibold text-slate-200"
                >
                  6-Digit PIN
                </label>

                <div className="group relative">
                  <KeyRound
                    size={19}
                    className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-amber-300"
                  />

                  <input
                    id="login-pin"
                    name="pin"
                    type={showPin ? "text" : "password"}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Enter 6-digit PIN"
                    value={pin}
                    onChange={(event) => {
                      setPin(
                        event.target.value.replace(/\D/g, "").slice(0, 6)
                      );
                      if (error) setError("");
                    }}
                    maxLength={6}
                    className="spl-login-input block w-full rounded-2xl border border-blue-400/35 bg-[#061326]/90 py-[15px] pl-12 pr-12 font-mono text-sm tracking-[0.35em] outline-none transition-colors duration-150 placeholder:tracking-normal placeholder:text-slate-500 focus:border-sky-300 focus:ring-2 focus:ring-sky-400/20"
                    required
                  />

                  <button
                    type="button"
                    aria-label={showPin ? "Hide PIN" : "Show PIN"}
                    onClick={() => setShowPin((value) => !value)}
                    className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 transition hover:text-amber-300"
                  >
                    {showPin ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>
            )}

            {/* ERROR MESSAGE */}

            <AnimatePresence initial={false}>
              {error && (
                <motion.div
                  key={errorKey}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  role="alert"
                  aria-live="polite"
                  className="spl-login-error-shake overflow-hidden rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* SUBMIT */}

            <button
              type="submit"
              disabled={loading}
              className="spl-login-gold-button flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-base font-extrabold"
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  {loginMode === "pin" ? "Sign In with PIN" : "Sign In"}

                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-950 text-amber-300">
                    <CheckCircle2 size={17} />
                  </span>
                </>
              )}
            </button>
          </form>

          {/* REGISTER LINK */}

          <div className="my-7 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />

            <span className="text-[10px] font-semibold tracking-[0.2em] text-slate-500">
              NEW TO SPL LEADX?
            </span>

            <div className="h-px flex-1 bg-white/10" />
          </div>

          <Link
            to="/register"
            className="flex w-full items-center justify-center rounded-full border border-amber-300/50 bg-white/[0.025] py-3.5 text-sm font-semibold text-white transition-colors hover:border-sky-300 hover:bg-sky-400/10"
          >
            Create New Account
            <span className="ml-2 font-bold text-sky-300">›</span>
          </Link>

          {/* SECURITY FEATURES */}

          <div className="mt-7 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[0.025] py-4">
            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <ShieldCheck size={22} className="text-amber-300" />
              <span className="text-[10px] leading-4 text-slate-300">
                Secure
                <br />
                Access
              </span>
            </div>

            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <Zap size={22} className="text-amber-300" />
              <span className="text-[10px] leading-4 text-slate-300">
                Quick
                <br />
                Login
              </span>
            </div>

            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <Sparkles size={22} className="text-amber-300" />
              <span className="text-[10px] leading-4 text-slate-300">
                Premium
                <br />
                Experience
              </span>
            </div>
          </div>
        </section>

        {/* DOWNLOAD APP */}

        <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 pb-3">
          <p className="text-center text-[10px] font-bold tracking-[0.25em] text-slate-500">
            GET THE ANDROID APP
          </p>

          <div className="w-full max-w-[260px]">
            <DownloadAppButton />
          </div>
        </div>
      </motion.div>
    </main>
  );
}
