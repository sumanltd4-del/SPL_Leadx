
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Loader2,
  Crown,
  Zap,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import DownloadAppButton from "../components/ui/DownloadAppButton";

const particles = Array.from({ length: 24 }, (_, index) => ({
  id: index,
  left: `${(index * 37 + 11) % 100}%`,
  top: `${(index * 53 + 7) % 100}%`,
  delay: `${(index % 8) * 0.45}s`,
  duration: `${5 + (index % 6)}s`,
  size: index % 4 === 0 ? "4px" : "2px",
}));

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isSupabaseConfigured } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

    if (!cleanEmail || !password) {
      showLoginError("Please enter your email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showLoginError("Please enter a valid email address.");
      return;
    }

    if (!isSupabaseConfigured) {
      showLoginError(
        "SPL LEADX authentication is not configured. Please try again later."
      );
      return;
    }

    if (typeof login !== "function") {
      showLoginError(
        "Login service is not available. Please refresh and try again."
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
        const message = loginError.message || "";
        const lowerMessage = message.toLowerCase();

        if (
          lowerMessage.includes("email not confirmed") ||
          lowerMessage.includes("email_not_confirmed")
        ) {
          showLoginError(
            "Please verify your email address before signing in."
          );
        } else if (
          lowerMessage.includes("invalid login credentials")
        ) {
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
      showLoginError(
        err?.message || "Something went wrong. Please try again."
      );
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
            radial-gradient(ellipse at 50% 0%, rgba(0, 91, 210, .22), transparent 43%),
            radial-gradient(ellipse at 0% 65%, rgba(0, 111, 255, .13), transparent 38%),
            radial-gradient(ellipse at 100% 75%, rgba(255, 174, 0, .10), transparent 38%),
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
          border-radius: 999px;
          background: #5bcaff;
          box-shadow: 0 0 12px #168dff, 0 0 22px rgba(0,130,255,.5);
          animation: splLoginFloat 7s ease-in-out infinite;
          pointer-events: none;
        }

        .spl-login-particle.gold {
          background: #ffd45c;
          box-shadow: 0 0 12px #ffbd28, 0 0 22px rgba(255,177,0,.5);
        }

        @keyframes splLoginFloat {
          0%, 100% {
            transform: translate3d(0, 0, 0);
            opacity: .25;
          }
          50% {
            transform: translate3d(12px, -24px, 0);
            opacity: 1;
          }
        }

        .spl-login-ring {
          position: absolute;
          inset: -9px;
          border: 2px solid transparent;
          border-top-color: rgba(255,202,65,.95);
          border-bottom-color: rgba(0,157,255,.9);
          border-radius: 50%;
          filter: drop-shadow(0 0 8px rgba(0,145,255,.65));
          animation: splLoginSpin 7s linear infinite;
        }

        .spl-login-ring.ring-two {
          inset: -16px;
          border-width: 1px;
          border-left-color: rgba(255,195,48,.85);
          border-right-color: rgba(0,145,255,.8);
          animation-direction: reverse;
          animation-duration: 10s;
        }

        @keyframes splLoginSpin {
          to { transform: rotate(360deg); }
        }

        .spl-login-logo-glow {
          animation: splLoginGlow 3s ease-in-out infinite;
        }

        @keyframes splLoginGlow {
          0%, 100% {
            filter: drop-shadow(0 0 7px rgba(255,190,40,.25));
          }
          50% {
            filter: drop-shadow(0 0 19px rgba(255,190,40,.75));
          }
        }

        .spl-login-crown {
          animation: splLoginCrown 3s ease-in-out infinite;
          transform-origin: center bottom;
        }

        @keyframes splLoginCrown {
          0%, 100% { transform: translateY(0) rotate(-5deg); }
          50% { transform: translateY(-5px) rotate(5deg); }
        }

        .spl-login-card {
          position: relative;
          isolation: isolate;
          background: linear-gradient(145deg, rgba(8,27,57,.94), rgba(3,12,29,.94));
          border: 1px solid rgba(54,169,255,.65);
          box-shadow:
            0 0 0 1px rgba(255,190,40,.10),
            0 0 28px rgba(0,119,255,.22),
            0 20px 70px rgba(0,0,0,.55),
            inset 0 0 35px rgba(0,94,190,.10);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
        }

        .spl-login-card::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(
            135deg,
            rgba(0,183,255,.85),
            transparent 35%,
            rgba(255,193,48,.7) 72%,
            rgba(0,140,255,.8)
          );
          -webkit-mask:
            linear-gradient(#fff 0 0) content-box,
            linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
          z-index: -1;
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
          box-shadow:
            0 0 16px rgba(255,183,0,.35),
            0 0 34px rgba(255,183,0,.18);
          transition:
            transform .25s ease,
            box-shadow .25s ease,
            filter .25s ease;
        }

        .spl-login-gold-button::before {
          content: "";
          position: absolute;
          top: -60%;
          left: -40%;
          width: 30%;
          height: 220%;
          transform: rotate(25deg);
          background: rgba(255,255,255,.55);
          filter: blur(9px);
          animation: splLoginShine 4s ease-in-out infinite;
        }

        @keyframes splLoginShine {
          0%, 45% { left: -45%; }
          75%, 100% { left: 125%; }
        }

        .spl-login-gold-button:hover {
          transform: translateY(-2px);
          filter: brightness(1.08);
          box-shadow:
            0 0 24px rgba(255,190,30,.55),
            0 0 48px rgba(255,183,0,.22);
        }

        .spl-login-gold-button:active {
          transform: scale(.985);
        }

        .spl-login-error-shake {
          animation: splLoginShake .38s ease-in-out;
        }

        @keyframes splLoginShake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-5px); }
          40%, 80% { transform: translateX(5px); }
        }

        .spl-login-wave {
          position: absolute;
          left: -20%;
          width: 140%;
          height: 90px;
          border-top: 2px solid rgba(0,145,255,.55);
          border-radius: 50%;
          filter: drop-shadow(0 0 9px rgba(0,139,255,.65));
          transform: rotate(-5deg);
          pointer-events: none;
          animation: splLoginWave 8s ease-in-out infinite alternate;
        }

        .spl-login-wave.gold-wave {
          border-color: rgba(255,190,40,.65);
          filter: drop-shadow(0 0 9px rgba(255,180,0,.55));
          animation-delay: -3s;
          transform: rotate(5deg);
        }

        @keyframes splLoginWave {
          from { translate: -2% 0; }
          to { translate: 2% -12px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .spl-login-particle,
          .spl-login-ring,
          .spl-login-logo-glow,
          .spl-login-crown,
          .spl-login-gold-button::before,
          .spl-login-wave {
            animation: none !important;
          }
        }
      `}</style>

      {/* Background animation */}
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
              width: particle.size,
              height: particle.size,
              animationDelay: particle.delay,
              animationDuration: particle.duration,
            }}
          />
        ))}

        <div className="absolute -left-32 top-32 h-80 w-80 rounded-full bg-blue-600/15 blur-[110px]" />
        <div className="absolute -right-32 bottom-28 h-80 w-80 rounded-full bg-amber-500/10 blur-[110px]" />

        <div className="spl-login-wave top-[24%]" />
        <div className="spl-login-wave gold-wave top-[26%]" />
        <div className="spl-login-wave bottom-[8%]" />
        <div className="spl-login-wave gold-wave bottom-[10%]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md"
      >
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-amber-300"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        {/* SPL LEADX animated branding */}
        <div className="relative mb-9 flex flex-col items-center text-center">
          <div className="relative mb-3 flex h-32 w-32 items-center justify-center">
            <div className="spl-login-ring" />
            <div className="spl-login-ring ring-two" />

            <div className="absolute inset-3 rounded-full bg-blue-500/10 blur-xl" />

            <motion.div
              initial={{ scale: 0.45, opacity: 0, rotate: -18 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{
                duration: 0.85,
                type: "spring",
                stiffness: 120,
              }}
              className="spl-login-logo-glow relative z-10 flex h-24 w-24 items-center justify-center rounded-full border border-amber-300/70 bg-gradient-to-br from-[#10284d] via-[#050c1c] to-[#2b1b08] shadow-[0_0_30px_rgba(255,188,40,.25)]"
            >
              <img
                src="/icons/spl-leadx-icon-192.png"
                alt="SPL LEADX Logo"
                className="h-[78px] w-[78px] rounded-full object-contain"
              />
            </motion.div>

            <motion.div
              className="spl-login-crown absolute -top-5 z-20 text-amber-300"
              initial={{ opacity: 0, y: -15, scale: 0.5 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.5, duration: 0.6 }}
            >
              <Crown size={30} fill="currentColor" strokeWidth={1.4} />
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.6 }}
          >
            <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl">
              SPL <span className="gold-text">LEADX</span>
            </h1>

            <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.35em] text-sky-300">
              Lead <span className="mx-2 text-amber-300">•</span>
              Earn <span className="mx-2 text-amber-300">•</span>
              Grow
            </p>
          </motion.div>
        </div>

        {/* Glass login card */}
        <motion.section
          initial={{ opacity: 0, y: 35, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.7 }}
          className="spl-login-card overflow-hidden rounded-[28px] p-6 sm:p-8"
        >
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-amber-300/60 bg-[#09162c] shadow-[0_0_22px_rgba(255,190,40,.25)]">
              <img
                src="/icons/spl-leadx-icon-192.png"
                alt="SPL LEADX"
                className="h-12 w-12 rounded-full object-contain"
              />
            </div>

            <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
              Welcome <span className="gold-text">Back</span>
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              Sign in to continue your SPL LEADX journey.
            </p>
          </div>

          {/* Welcome panel */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-7 rounded-2xl border border-amber-400/20 bg-amber-400/[0.055] p-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
              <Sparkles size={17} />
              Your Journey Continues
            </div>

            <p className="mt-2 text-xs leading-6 text-slate-400">
              Access your campaigns, leads, rewards and account dashboard.
              Your next opportunity is waiting.
            </p>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.48, duration: 0.5 }}
            >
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
                  className="spl-login-input block w-full rounded-2xl border border-blue-400/35 bg-[#061326]/90 py-[15px] pl-12 pr-4 text-sm outline-none transition-all duration-300 placeholder:text-slate-500 focus:border-sky-300 focus:ring-2 focus:ring-sky-400/20 focus:shadow-[0_0_20px_rgba(0,153,255,.20)]"
                  required
                />
              </div>
            </motion.div>

            {/* Password */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.58, duration: 0.5 }}
            >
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
                  className="spl-login-input block w-full rounded-2xl border border-blue-400/35 bg-[#061326]/90 py-[15px] pl-12 pr-12 text-sm outline-none transition-all duration-300 placeholder:text-slate-500 focus:border-sky-300 focus:ring-2 focus:ring-sky-400/20 focus:shadow-[0_0_20px_rgba(0,153,255,.20)]"
                  required
                />

                <button
                  type="button"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 transition hover:text-amber-300"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={showPassword ? "visible" : "hidden"}
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                    >
                      {showPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </motion.span>
                  </AnimatePresence>
                </button>
              </div>
            </motion.div>

            {/* Error message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  key={errorKey}
                  initial={{ opacity: 0, height: 0, y: -8 }}
                  animate={{ opacity: 1, height: "auto", y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -8 }}
                  role="alert"
                  aria-live="polite"
                  className="spl-login-error-shake overflow-hidden rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Login button */}
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="spl-login-gold-button flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-base font-extrabold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-950 text-amber-300">
                    <CheckCircle2 size={17} />
                  </span>
                </>
              )}
            </motion.button>
          </form>

          {/* Register link */}
          <div className="my-7 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-[10px] font-semibold tracking-[0.2em] text-slate-500">
              NEW TO SPL LEADX?
            </span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <Link
            to="/register"
            className="flex w-full items-center justify-center rounded-full border border-amber-300/50 bg-white/[0.025] py-3.5 text-sm font-semibold text-white transition hover:border-sky-300 hover:bg-sky-400/10"
          >
            Create New Account
            <span className="ml-2 font-bold text-sky-300">›</span>
          </Link>

          {/* Security indicators */}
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

          <p className="mt-6 text-center text-xs leading-6 text-slate-500">
            <ShieldCheck size={14} className="mr-1 inline text-emerald-400" />
            Your account security matters to us.
          </p>
        </motion.section>

        {/* Android download */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="mt-8 flex w-full flex-col items-center justify-center gap-3 pb-3"
        >
          <p className="text-center text-[10px] font-bold tracking-[0.25em] text-slate-500">
            GET THE ANDROID APP
          </p>

          <div className="w-full max-w-[260px]">
            <DownloadAppButton />
          </div>

          <div className="mt-2 text-center">
            <p className="font-bold tracking-wide text-amber-300">
              ♛ SPL LEADX
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Your Success, Our Mission
            </p>
          </div>
        </motion.div>

        <p className="mt-6 text-center text-xs text-slate-600">
          © {new Date().getFullYear()} SPL LEADX. All rights reserved.
        </p>
      </motion.div>
    </main>
  );
}
