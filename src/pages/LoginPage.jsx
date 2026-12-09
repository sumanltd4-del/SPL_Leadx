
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
  Zap,
  Sparkles,
  Loader2,
  CheckCircle2,
  Waves,
  Handshake,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import DownloadAppButton from "../components/ui/DownloadAppButton";

const bubbles = Array.from({ length: 24 }, (_, index) => ({
  id: index,
  left: `${(index * 43 + 7) % 100}%`,
  size: 5 + ((index * 7) % 13),
  delay: `${(index % 8) * -1.7}s`,
  duration: `${8 + (index % 7)}s`,
}));

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-6 w-6" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4.1 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.3A20 20 0 0 0 24 44Z"
      />
      <path
        fill="#EA4335"
        d="M12.8 27.8a12 12 0 0 1 0-7.6v-5.3H5.9a20 20 0 0 0 0 18.2l6.9-5.3Z"
      />
      <path
        fill="#4285F4"
        d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.9 14.9l6.9 5.3c1.6-4.7 6-8.1 11.2-8.1Z"
      />
    </svg>
  );
}

function WaterWaves() {
  return (
    <>
      <div className="spl-water-top" aria-hidden="true">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none">
          <defs>
            <linearGradient id="splWaveGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00c8ff" stopOpacity=".75" />
              <stop offset="100%" stopColor="#006cff" stopOpacity=".05" />
            </linearGradient>
          </defs>
          <path
            fill="url(#splWaveGradient)"
            d="M0,160 C180,260 250,40 430,120 C610,210 700,290 900,140 C1080,0 1250,80 1440,150 L1440,320 L0,320Z"
          />
          <path
            d="M0 160 C180 260 250 40 430 120 C610 210 700 290 900 140 C1080 0 1250 80 1440 150"
            fill="none"
            stroke="#28d8ff"
            strokeWidth="5"
          />
          <path
            d="M0 185 C180 285 250 65 430 145 C610 235 700 315 900 165 C1080 25 1250 105 1440 175"
            fill="none"
            stroke="#007bff"
            strokeWidth="3"
          />
        </svg>
      </div>

      <div className="spl-water-bottom" aria-hidden="true">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path
            d="M0 150 C180 40 300 270 480 170 C680 55 760 30 940 160 C1120 290 1280 100 1440 150"
            fill="none"
            stroke="#009dff"
            strokeWidth="7"
          />
          <path
            d="M0 175 C180 65 300 295 480 195 C680 80 760 55 940 185 C1120 315 1280 125 1440 175"
            fill="none"
            stroke="#42e5ff"
            strokeWidth="3"
          />
          <path
            d="M0 195 C180 85 300 315 480 215 C680 100 760 75 940 205 C1120 335 1280 145 1440 195"
            fill="none"
            stroke="#005eff"
            strokeWidth="2"
          />
        </svg>
      </div>
    </>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();

  const {
    login,
    loginWithPin,
    loginWithGoogle,
    isSupabaseConfigured,
  } = useAuth();

  const [loginMode, setLoginMode] = useState("password");
  const [showPassword, setShowPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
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
      showLoginError("Authentication is not configured. Please try again later.");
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
        showLoginError("Login service is unavailable. Please refresh.");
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
          showLoginError("Incorrect email or password. Please check your details.");
        } else {
          showLoginError(message || "Login failed. Please try again.");
        }

        return;
      }

      if (!data?.session) {
        showLoginError("Login session was not created. Please verify your email.");
        return;
      }

      navigate("/dashboard", { replace: true });
    } catch (err) {
      showLoginError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");

    if (!isSupabaseConfigured) {
      showLoginError("Authentication is not configured. Please try again later.");
      return;
    }

    if (typeof loginWithGoogle !== "function") {
      showLoginError("Google Login is unavailable. Please refresh and try again.");
      return;
    }

    setGoogleLoading(true);

    try {
      const { error: googleError } = await loginWithGoogle();

      if (googleError) {
        const message = googleError.message || "";
        const lowerMessage = message.toLowerCase();

        if (
          lowerMessage.includes("provider is not enabled") ||
          lowerMessage.includes("unsupported provider")
        ) {
          showLoginError("Google Login is not enabled in Supabase.");
        } else {
          showLoginError(message || "Google Login failed. Please try again.");
        }

        setGoogleLoading(false);
      }
    } catch (err) {
      showLoginError(err?.message || "Google Login failed. Please try again.");
      setGoogleLoading(false);
    }
  }

  const isBusy = loading || googleLoading;

  return (
    <main className="spl-ocean-login relative min-h-[100svh] overflow-hidden px-4 pb-8 pt-5 sm:px-6">
      <style>{`
        .spl-ocean-login {
          isolation: isolate;
          background:
            radial-gradient(ellipse at 50% 5%, rgba(0, 135, 255, .30), transparent 40%),
            radial-gradient(ellipse at 0% 55%, rgba(0, 170, 255, .15), transparent 40%),
            radial-gradient(ellipse at 100% 80%, rgba(0, 95, 255, .18), transparent 42%),
            linear-gradient(180deg, #02091c 0%, #03152f 48%, #02091b 100%);
          color: #fff;
        }

        .spl-ocean-login::before {
          content: "";
          position: absolute;
          inset: -30%;
          z-index: -3;
          pointer-events: none;
          background: conic-gradient(
            from 0deg,
            transparent,
            rgba(0, 120, 255, .13),
            transparent,
            rgba(0, 213, 255, .12),
            transparent
          );
          filter: blur(65px);
          animation: splOceanLight 18s linear infinite;
        }

        @keyframes splOceanLight {
          to { transform: rotate(360deg); }
        }

        .spl-water-top,
        .spl-water-bottom {
          position: absolute;
          z-index: -1;
          left: -15%;
          width: 130%;
          pointer-events: none;
          filter: drop-shadow(0 0 12px rgba(0, 180, 255, .5));
        }

        .spl-water-top {
          top: 80px;
          opacity: .85;
          animation: splWaveMove 12s ease-in-out infinite alternate;
        }

        .spl-water-bottom {
          bottom: -20px;
          opacity: .8;
          animation: splWaveMoveReverse 10s ease-in-out infinite alternate;
        }

        .spl-water-top svg,
        .spl-water-bottom svg {
          width: 100%;
          height: 170px;
          display: block;
        }

        @keyframes splWaveMove {
          from { transform: translateX(-4%) translateY(0) scaleY(1); }
          to { transform: translateX(4%) translateY(12px) scaleY(1.12); }
        }

        @keyframes splWaveMoveReverse {
          from { transform: translateX(4%) translateY(8px); }
          to { transform: translateX(-4%) translateY(-8px); }
        }

        .spl-bubble {
          position: absolute;
          bottom: -40px;
          border: 1px solid rgba(100, 220, 255, .75);
          border-radius: 50%;
          background: radial-gradient(
            circle at 30% 25%,
            rgba(255,255,255,.8),
            rgba(0,190,255,.12) 35%,
            rgba(0,100,255,.04) 70%
          );
          box-shadow:
            inset -2px -3px 7px rgba(0,130,255,.3),
            0 0 9px rgba(0,190,255,.4);
          pointer-events: none;
          animation: splBubbleRise linear infinite;
        }

        @keyframes splBubbleRise {
          0% { transform: translate3d(0, 0, 0) scale(.7); opacity: 0; }
          12% { opacity: .8; }
          85% { opacity: .55; }
          100% { transform: translate3d(30px, -115vh, 0) scale(1.15); opacity: 0; }
        }

        .spl-glass-card {
          position: relative;
          isolation: isolate;
          border: 1px solid rgba(54, 187, 255, .62);
          background:
            linear-gradient(145deg, rgba(3, 24, 55, .88), rgba(2, 11, 30, .94));
          backdrop-filter: blur(20px);
          box-shadow:
            0 0 12px rgba(0, 153, 255, .25),
            0 0 35px rgba(0, 112, 255, .20),
            inset 0 0 25px rgba(0, 139, 255, .06),
            0 25px 70px rgba(0, 0, 0, .42);
        }

        .spl-glass-card::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(
            135deg,
            rgba(0, 225, 255, .75),
            transparent 35%,
            rgba(0, 100, 255, .5),
            transparent 75%,
            rgba(0, 225, 255, .65)
          );
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }

        .spl-ocean-input {
          color: #fff;
          color-scheme: dark;
          -webkit-text-fill-color: #fff;
          background: rgba(1, 16, 37, .88);
          border: 1px solid rgba(65, 177, 255, .4);
          box-shadow: inset 0 0 12px rgba(0, 95, 190, .12);
        }

        .spl-ocean-input::placeholder {
          color: #8da5c0;
          opacity: 1;
          -webkit-text-fill-color: #8da5c0;
        }

        .spl-ocean-input:focus {
          outline: none;
          border-color: #36d8ff;
          box-shadow: 0 0 0 3px rgba(0, 190, 255, .12), 0 0 18px rgba(0, 174, 255, .17);
        }

        .spl-ocean-input:-webkit-autofill,
        .spl-ocean-input:-webkit-autofill:hover,
        .spl-ocean-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #fff !important;
          caret-color: white;
          -webkit-box-shadow: 0 0 0 1000px #03152e inset !important;
          transition: background-color 99999s ease-out;
        }

        .spl-liquid-button {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          color: #00152a;
          border: 1px solid rgba(119, 235, 255, .9);
          background: linear-gradient(110deg, #008dff, #32dfff 45%, #007bff);
          box-shadow:
            0 0 15px rgba(0, 190, 255, .45),
            0 0 32px rgba(0, 115, 255, .25),
            inset 0 1px 3px rgba(255,255,255,.65);
          transition: transform .2s ease, filter .2s ease;
        }

        .spl-liquid-button::before {
          content: "";
          position: absolute;
          z-index: -1;
          width: 65%;
          height: 180%;
          top: -40%;
          left: -80%;
          transform: rotate(22deg);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255,255,255,.55),
            transparent
          );
          animation: splLiquidShine 4s ease-in-out infinite;
        }

        .spl-liquid-button::after {
          content: "";
          position: absolute;
          z-index: -1;
          width: 150%;
          height: 100%;
          left: -25%;
          bottom: -78%;
          border-radius: 50%;
          background: rgba(255,255,255,.23);
          animation: splLiquidFlow 5s ease-in-out infinite alternate;
        }

        @keyframes splLiquidShine {
          0%, 35% { left: -80%; }
          75%, 100% { left: 130%; }
        }

        @keyframes splLiquidFlow {
          from { transform: translateX(-8%) rotate(-5deg); }
          to { transform: translateX(8%) rotate(5deg); }
        }

        .spl-liquid-button:active {
          transform: scale(.985);
        }

        .spl-liquid-button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .spl-ocean-error {
          animation: splOceanShake .3s ease;
        }

        @keyframes splOceanShake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }

        .spl-ocean-logo {
          filter: drop-shadow(0 0 14px rgba(0, 174, 255, .42));
        }

        .spl-ocean-logo-ring {
          position: absolute;
          inset: -10px;
          border: 1px solid transparent;
          border-top-color: #00d9ff;
          border-bottom-color: #087dff;
          border-radius: 50%;
          animation: splLogoSpin 12s linear infinite;
        }

        @keyframes splLogoSpin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 380px) {
          .spl-glass-card { padding: 19px !important; }
          .spl-login-heading { font-size: 31px !important; }
        }

        @media (prefers-reduced-motion: reduce) {
          .spl-ocean-login *,
          .spl-ocean-login *::before,
          .spl-ocean-login *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      {/* ANIMATED BACKGROUND */}

      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {bubbles.map((bubble) => (
          <span
            key={bubble.id}
            className="spl-bubble"
            style={{
              left: bubble.left,
              width: bubble.size,
              height: bubble.size,
              animationDelay: bubble.delay,
              animationDuration: `${bubble.duration}`,
            }}
          />
        ))}

        <div className="absolute -left-32 top-1/4 h-72 w-72 rounded-full bg-blue-600/20 blur-[100px]" />
        <div className="absolute -right-32 top-1/2 h-72 w-72 rounded-full bg-cyan-400/10 blur-[100px]" />

        <WaterWaves />
      </div>

      {/* BACK TO HOME */}

      <div className="relative z-10 mx-auto w-full max-w-[480px]">
        <Link
          to="/"
          className="mb-7 inline-flex items-center gap-2 rounded-full border border-sky-400/50 bg-[#03162e]/80 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_15px_rgba(0,160,255,.18)] backdrop-blur-md transition hover:border-cyan-300 hover:text-cyan-200"
        >
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        {/* BRANDING */}

        <motion.header
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .55 }}
          className="mb-9 flex flex-col items-center text-center"
        >
          <div className="relative mb-5 flex h-32 w-32 items-center justify-center">
            <div className="spl-ocean-logo-ring" />

            <div className="spl-ocean-logo relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-sky-300/80 bg-gradient-to-br from-[#061b39] via-[#020816] to-[#073b62] shadow-[0_0_35px_rgba(0,170,255,.4)]">
              <img
                src="/icons/spl-leadx-icon-192.png"
                alt="SPL LEADX Logo"
                width="96"
                height="96"
                fetchPriority="high"
                className="h-24 w-24 rounded-full object-contain"
              />
            </div>

            <div className="absolute -top-4 z-20 text-cyan-300 drop-shadow-[0_0_10px_rgba(0,210,255,.8)]">
              <Sparkles size={29} />
            </div>

            <div className="absolute -bottom-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-cyan-300/60 bg-[#03172f] text-cyan-300 shadow-[0_0_15px_rgba(0,190,255,.5)]">
              <Waves size={19} />
            </div>
          </div>

          <h1 className="spl-login-heading text-4xl font-black tracking-tight text-white sm:text-5xl">
            SPL <span className="text-cyan-300 drop-shadow-[0_0_12px_rgba(0,200,255,.35)]">LEADX</span>
          </h1>

          <p className="mt-3 text-[11px] font-bold uppercase tracking-[.35em] text-sky-300">
            LEAD <span className="mx-2 text-cyan-300">•</span>
            EARN <span className="mx-2 text-cyan-300">•</span>
            GROW
          </p>

          <p className="mt-3 text-sm font-medium text-slate-300">
            Login to Continue Your Journey
          </p>
        </motion.header>

        {/* LOGIN CARD */}

        <motion.section
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .55, delay: .12 }}
          className="spl-glass-card rounded-[30px] p-6 sm:p-8"
        >
          {/* CARD ICON */}

          <div className="relative mx-auto -mt-12 mb-4 flex h-[76px] w-[76px] items-center justify-center rounded-full border-2 border-cyan-300 bg-[#031a39] text-cyan-300 shadow-[0_0_25px_rgba(0,190,255,.5)]">
            <LockKeyhole size={34} />
            <span className="absolute inset-[-7px] rounded-full border border-sky-400/50" />
          </div>

          <div className="mb-7 text-center">
            <h2 className="text-2xl font-black text-white sm:text-3xl">
              Welcome <span className="text-cyan-300">Back</span>
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Sign in to your SPL LEADX account
            </p>
          </div>

          {/* LOGIN MODE */}

          <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-sky-400/30 bg-[#020c1d]/90 p-1.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setLoginMode("password");
                setError("");
              }}
              className={`rounded-xl py-3 text-xs font-bold transition ${
                loginMode === "password"
                  ? "bg-gradient-to-r from-sky-400 to-cyan-300 text-[#001529] shadow-[0_0_18px_rgba(0,190,255,.35)]"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Password Login
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setLoginMode("pin");
                setError("");
              }}
              className={`rounded-xl py-3 text-xs font-bold transition ${
                loginMode === "pin"
                  ? "bg-gradient-to-r from-sky-400 to-cyan-300 text-[#001529] shadow-[0_0_18px_rgba(0,190,255,.35)]"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              6-Digit PIN Login
            </button>
          </div>

          {/* LOGIN FORM */}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* EMAIL */}

            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-sm font-semibold text-slate-200"
              >
                Email Address
              </label>

              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-300" size={21} />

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
                  className="spl-ocean-input block w-full rounded-2xl py-4 pl-12 pr-4 text-sm transition"
                  required
                />
              </div>
            </div>

            {/* PASSWORD */}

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
                    disabled={isBusy}
                    onClick={() => navigate("/forgot-password")}
                    className="text-xs font-bold text-yellow-300 transition hover:text-cyan-300"
                  >
                    Forgot Password?
                  </button>
                </div>

                <div className="relative">
                  <LockKeyhole className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-300" size={21} />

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
                    className="spl-ocean-input block w-full rounded-2xl py-4 pl-12 pr-12 text-sm transition"
                    required
                  />

                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-cyan-300"
                  >
                    {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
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

                <div className="relative">
                  <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-300" size={21} />

                  <input
                    id="login-pin"
                    name="pin"
                    type={showPin ? "text" : "password"}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Enter 6-digit PIN"
                    value={pin}
                    onChange={(event) => {
                      setPin(event.target.value.replace(/\D/g, "").slice(0, 6));
                      if (error) setError("");
                    }}
                    maxLength={6}
                    className="spl-ocean-input block w-full rounded-2xl py-4 pl-12 pr-12 font-mono text-sm tracking-[.35em] transition"
                    required
                  />

                  <button
                    type="button"
                    aria-label={showPin ? "Hide PIN" : "Show PIN"}
                    onClick={() => setShowPin((value) => !value)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-cyan-300"
                  >
                    {showPin ? <EyeOff size={21} /> : <Eye size={21} />}
                  </button>
                </div>
              </div>
            )}

            {/* ERROR */}

            <AnimatePresence initial={false}>
              {error && (
                <motion.div
                  key={errorKey}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  role="alert"
                  aria-live="polite"
                  className="spl-ocean-error overflow-hidden rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* LIQUID LOGIN BUTTON */}

            <button
              type="submit"
              disabled={isBusy}
              className="spl-liquid-button flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-base font-black"
            >
              {loading ? (
                <>
                  <Loader2 size={21} className="animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  {loginMode === "pin" ? "Login with PIN" : "Login"}
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#001b34]/40 bg-[#001b34]/10">
                    <CheckCircle2 size={22} />
                  </span>
                </>
              )}
            </button>
          </form>

          {/* DIVIDER */}

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-sky-400/50" />
            <span className="text-xs font-bold tracking-[.18em] text-slate-300">
              OR
            </span>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-sky-400/50" />
          </div>

          {/* GOOGLE */}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isBusy}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-cyan-400/60 bg-[#03172f]/90 py-4 text-sm font-bold text-white shadow-[0_0_16px_rgba(0,150,255,.15)] transition hover:border-cyan-200 hover:bg-sky-400/10 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {googleLoading ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                Connecting to Google...
              </>
            ) : (
              <>
                <GoogleIcon />
                Continue with Google
              </>
            )}
          </button>

          {/* REGISTER */}

          <Link
            to="/register"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-sky-400/45 bg-[#03172e]/70 px-4 py-4 text-sm font-semibold text-white transition hover:border-cyan-300 hover:bg-cyan-400/10"
          >
            Don't have an account?
            <span className="font-black text-cyan-300">Create Account →</span>
          </Link>

          {/* TRUST FEATURES */}

          <div className="mt-7 grid grid-cols-3 divide-x divide-sky-300/20 rounded-2xl border border-sky-400/20 bg-[#03152c]/65 py-4">
            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <ShieldCheck size={25} className="text-yellow-300" />
              <span className="text-[10px] leading-4 text-slate-300">
                Secure
                <br />
                Access
              </span>
            </div>

            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <Zap size={25} className="text-yellow-300" />
              <span className="text-[10px] leading-4 text-slate-300">
                Fast & Easy
                <br />
                Access
              </span>
            </div>

            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <Handshake size={25} className="text-yellow-300" />
              <span className="text-[10px] leading-4 text-slate-300">
                Trusted
                <br />
                Platform
              </span>
            </div>
          </div>
        </motion.section>

        {/* FOOTER */}

        <footer className="relative z-10 mt-9 flex flex-col items-center gap-3 pb-8 text-center">
          <div className="flex w-full items-center gap-4">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-sky-400/50" />
            <span className="text-sm font-black tracking-[.35em] text-white">
              SPL LEADX
            </span>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-sky-400/50" />
          </div>

          <p className="text-[10px] font-bold tracking-[.3em] text-cyan-300">
            LEAD • EARN • GROW
          </p>

          <div className="mt-3 w-full max-w-[260px]">
            <DownloadAppButton />
          </div>
        </footer>
      </div>
    </main>
  );
}
