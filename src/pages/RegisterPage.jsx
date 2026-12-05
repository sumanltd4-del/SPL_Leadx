
import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  Gift,
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MailCheck,
  Crown,
  Zap,
  Handshake,
} from "lucide-react";

import DownloadAppButton from "../components/ui/DownloadAppButton";
import { useAuth } from "../context/AuthContext.jsx";

const particles = Array.from({ length: 24 }, (_, index) => ({
  id: index,
  left: `${(index * 37 + 11) % 100}%`,
  top: `${(index * 53 + 7) % 100}%`,
  delay: `${(index % 8) * 0.45}s`,
  duration: `${5 + (index % 6)}s`,
  size: index % 4 === 0 ? "4px" : "2px",
}));

const fieldVariants = {
  hidden: { opacity: 0, y: 22 },
  visible: (index) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: 0.12 + index * 0.09,
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
    },
  }),
};

export default function RegisterPage() {
  const { register } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [error, setError] = useState("");
  const [errorKey, setErrorKey] = useState(0);

  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    referralCode: searchParams.get("ref")?.toUpperCase() || "",
  });

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]:
        name === "referralCode"
          ? value.toUpperCase()
          : name === "mobile"
            ? value.replace(/\D/g, "").slice(0, 10)
            : value,
    }));

    if (error) setError("");
  }

  function showFormError(message) {
    setError(message);
    setErrorKey((previous) => previous + 1);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.name.trim()) {
      showFormError("Please enter your full name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      showFormError("Please enter a valid email address.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.mobile)) {
      showFormError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (form.password.length < 8) {
      showFormError("Password must contain at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      showFormError("Passwords do not match.");
      return;
    }

    if (!accepted) {
      showFormError("Please accept the Terms & Conditions.");
      return;
    }

    if (typeof register !== "function") {
      showFormError(
        "Registration service is not available. Please refresh and try again."
      );
      return;
    }

    setLoading(true);

    try {
      const { data, error: signupError } = await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.mobile,
        referralCode: form.referralCode.trim().toUpperCase(),
      });

      if (signupError) {
        const message = signupError.message || "";
        const lowerMessage = message.toLowerCase();

        if (
          lowerMessage.includes("already registered") ||
          lowerMessage.includes("already exists") ||
          lowerMessage.includes("already been registered")
        ) {
          showFormError(
            "This email is already registered. Please sign in instead."
          );
        } else if (lowerMessage.includes("password")) {
          showFormError("Please check your password and try again.");
        } else {
          showFormError(message || "Registration failed. Please try again.");
        }

        return;
      }

      if (!data?.user) {
        showFormError(
          "Account creation could not be confirmed. Please try again or contact support."
        );
        return;
      }

      const cleanEmail = form.email.trim().toLowerCase();

      setRegisteredEmail(cleanEmail);
      setSuccess(true);
    } catch (err) {
      showFormError(
        err?.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const fields = [
    {
      name: "name",
      label: "Full Name",
      placeholder: "Enter your full name",
      type: "text",
      icon: User,
      autoComplete: "name",
    },
    {
      name: "email",
      label: "Email Address",
      placeholder: "eg. user@example.com",
      type: "email",
      icon: Mail,
      autoComplete: "email",
    },
    {
      name: "mobile",
      label: "Mobile Number",
      placeholder: "Enter 10-digit mobile number",
      type: "tel",
      icon: Phone,
      autoComplete: "tel",
      inputMode: "numeric",
    },
  ];

  const inputClass =
    "spl-register-input block w-full min-w-0 rounded-2xl border border-blue-400/35 bg-[#061326]/90 py-[15px] pl-12 pr-4 text-[14px] text-white outline-none transition-all duration-300 placeholder:text-slate-500 focus:border-sky-300 focus:ring-2 focus:ring-sky-400/20 focus:shadow-[0_0_20px_rgba(0,153,255,0.20),0_0_28px_rgba(255,190,40,0.08)]";

  return (
    <main className="spl-register-page relative flex min-h-screen flex-col items-center overflow-hidden px-4 py-7 sm:py-10">
      <style>{`
        .spl-register-page {
          isolation: isolate;
          background:
            radial-gradient(ellipse at 50% 0%, rgba(0, 91, 210, 0.22), transparent 43%),
            radial-gradient(ellipse at 0% 65%, rgba(0, 111, 255, 0.13), transparent 38%),
            radial-gradient(ellipse at 100% 75%, rgba(255, 174, 0, 0.10), transparent 38%),
            linear-gradient(145deg, #020714 0%, #06152d 48%, #020713 100%);
        }

        .spl-register-input {
          color-scheme: dark;
          -webkit-text-fill-color: #f8fafc;
        }

        .spl-register-input::placeholder {
          color: #718096;
          opacity: 1;
        }

        .spl-register-input:-webkit-autofill,
        .spl-register-input:-webkit-autofill:hover,
        .spl-register-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #f8fafc !important;
          caret-color: white !important;
          -webkit-box-shadow: 0 0 0 1000px #061326 inset !important;
          transition: background-color 99999s ease-out;
        }

        .spl-particle {
          position: absolute;
          border-radius: 999px;
          background: #5bcaff;
          box-shadow: 0 0 12px #168dff, 0 0 22px rgba(0,130,255,.5);
          animation: splFloat 7s ease-in-out infinite;
          pointer-events: none;
        }

        .spl-particle.gold {
          background: #ffd45c;
          box-shadow: 0 0 12px #ffbd28, 0 0 22px rgba(255,177,0,.5);
        }

        @keyframes splFloat {
          0%, 100% { transform: translate3d(0, 0, 0); opacity: .25; }
          50% { transform: translate3d(12px, -24px, 0); opacity: 1; }
        }

        .spl-energy-ring {
          position: absolute;
          inset: -9px;
          border: 2px solid transparent;
          border-top-color: rgba(255, 202, 65, .95);
          border-bottom-color: rgba(0, 157, 255, .9);
          border-radius: 50%;
          filter: drop-shadow(0 0 8px rgba(0,145,255,.65));
          animation: splSpin 7s linear infinite;
        }

        .spl-energy-ring.ring-two {
          inset: -16px;
          border-width: 1px;
          border-left-color: rgba(255, 195, 48, .85);
          border-right-color: rgba(0, 145, 255, .8);
          animation-direction: reverse;
          animation-duration: 10s;
        }

        @keyframes splSpin {
          to { transform: rotate(360deg); }
        }

        .spl-logo-glow {
          animation: splLogoGlow 3s ease-in-out infinite;
        }

        @keyframes splLogoGlow {
          0%, 100% { filter: drop-shadow(0 0 7px rgba(255,190,40,.25)); }
          50% { filter: drop-shadow(0 0 19px rgba(255,190,40,.75)); }
        }

        .spl-crown {
          animation: splCrown 3s ease-in-out infinite;
          transform-origin: center bottom;
        }

        @keyframes splCrown {
          0%, 100% { transform: translateY(0) rotate(-5deg); }
          50% { transform: translateY(-5px) rotate(5deg); }
        }

        .spl-glass-card {
          position: relative;
          isolation: isolate;
          background: linear-gradient(145deg, rgba(8, 27, 57, .94), rgba(3, 12, 29, .94));
          border: 1px solid rgba(54, 169, 255, .65);
          box-shadow:
            0 0 0 1px rgba(255, 190, 40, .10),
            0 0 28px rgba(0, 119, 255, .22),
            0 20px 70px rgba(0,0,0,.55),
            inset 0 0 35px rgba(0, 94, 190, .10);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
        }

        .spl-glass-card::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(135deg, rgba(0,183,255,.85), transparent 35%, rgba(255,193,48,.7) 72%, rgba(0,140,255,.8));
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
          z-index: -1;
        }

        .spl-gold-button {
          position: relative;
          overflow: hidden;
          color: #101827;
          background: linear-gradient(110deg, #ffcf43 0%, #fff0a5 23%, #f8b900 53%, #ffe17a 78%, #e99a00 100%);
          box-shadow: 0 0 16px rgba(255, 183, 0, .35), 0 0 34px rgba(255, 183, 0, .18);
          transition: transform .25s ease, box-shadow .25s ease, filter .25s ease;
        }

        .spl-gold-button::before {
          content: "";
          position: absolute;
          top: -60%;
          left: -40%;
          width: 30%;
          height: 220%;
          transform: rotate(25deg);
          background: rgba(255,255,255,.55);
          filter: blur(9px);
          animation: splButtonShine 4s ease-in-out infinite;
        }

        @keyframes splButtonShine {
          0%, 45% { left: -45%; }
          75%, 100% { left: 125%; }
        }

        .spl-gold-button:hover {
          transform: translateY(-2px);
          filter: brightness(1.08);
          box-shadow: 0 0 24px rgba(255, 190, 30, .55), 0 0 48px rgba(255, 183, 0, .22);
        }

        .spl-gold-button:active {
          transform: scale(.985);
        }

        .spl-error-shake {
          animation: splShake .38s ease-in-out;
        }

        @keyframes splShake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-5px); }
          40%, 80% { transform: translateX(5px); }
        }

        .spl-wave {
          position: absolute;
          left: -20%;
          width: 140%;
          height: 90px;
          border-top: 2px solid rgba(0, 145, 255, .55);
          border-radius: 50%;
          filter: drop-shadow(0 0 9px rgba(0, 139, 255, .65));
          transform: rotate(-5deg);
          pointer-events: none;
          animation: splWave 8s ease-in-out infinite alternate;
        }

        .spl-wave.gold-wave {
          border-color: rgba(255, 190, 40, .65);
          filter: drop-shadow(0 0 9px rgba(255, 180, 0, .55));
          animation-delay: -3s;
          transform: rotate(5deg);
        }

        @keyframes splWave {
          from { translate: -2% 0; }
          to { translate: 2% -12px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .spl-particle,
          .spl-energy-ring,
          .spl-logo-glow,
          .spl-crown,
          .spl-gold-button::before,
          .spl-wave {
            animation: none !important;
          }
        }
      `}</style>

      {/* Animated background particles */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {particles.map((particle) => (
          <span
            key={particle.id}
            className={`spl-particle ${particle.id % 3 === 0 ? "gold" : ""}`}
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
        <div className="spl-wave top-[24%]" />
        <div className="spl-wave gold-wave top-[26%]" />
        <div className="spl-wave bottom-[8%]" />
        <div className="spl-wave gold-wave bottom-[10%]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="relative z-10 w-full max-w-lg"
      >
        <Link
          to="/"
          className="mb-5 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-yellow-300"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        {/* Animated SPL LEADX branding */}
        <div className="relative mb-9 flex flex-col items-center text-center">
          <div className="relative mb-3 flex h-32 w-32 items-center justify-center">
            <div className="spl-energy-ring" />
            <div className="spl-energy-ring ring-two" />

            <div className="absolute inset-3 rounded-full bg-blue-500/10 blur-xl" />

            <motion.div
              initial={{ scale: 0.45, opacity: 0, rotate: -18 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ duration: 0.85, type: "spring", stiffness: 120 }}
              className="spl-logo-glow relative z-10 flex h-24 w-24 items-center justify-center rounded-full border border-amber-300/70 bg-gradient-to-br from-[#10284d] via-[#050c1c] to-[#2b1b08] shadow-[0_0_30px_rgba(255,188,40,.25)]"
            >
              <img
                src="/icons/spl-leadx-icon-192.png"
                alt="SPL LEADX"
                className="h-[78px] w-[78px] rounded-full object-contain"
              />
            </motion.div>

            <motion.div
              className="spl-crown absolute -top-5 z-20 text-amber-300"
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
            <h2 className="text-4xl font-black tracking-tight text-white sm:text-5xl">
              SPL <span className="gold-text">LEADX</span>
            </h2>

            <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.35em] text-sky-300">
              Lead <span className="mx-2 text-amber-300">•</span>
              Earn <span className="mx-2 text-amber-300">•</span>
              Grow
            </p>
          </motion.div>
        </div>

        {/* Registration glass card */}
        <motion.section
          initial={{ opacity: 0, y: 35, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.7 }}
          className="spl-glass-card rounded-[28px] p-5 sm:p-8"
        >
          {/* Card top logo */}
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-amber-300/60 bg-[#09162c] shadow-[0_0_22px_rgba(255,190,40,.25)]">
              <div className="spl-energy-ring" />
              <img
                src="/icons/spl-leadx-icon-192.png"
                alt="SPL LEADX Logo"
                className="h-12 w-12 rounded-full object-contain"
              />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={success ? "verify-title" : "register-title"}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
              >
                <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
                  {success ? (
                    <>
                      Verify Your <span className="gold-text">Email</span>
                    </>
                  ) : (
                    <>
                      Create Your <span className="gold-text">Account</span>
                    </>
                  )}
                </h1>

                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {success
                    ? "One more step to activate your SPL LEADX account."
                    : "Join SPL LEADX and start your earning journey today!"}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            {success ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: 25, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.5 }}
                className="space-y-5 py-3 text-center"
              >
                <motion.div
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 150, delay: 0.15 }}
                  className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-emerald-300/40 bg-emerald-400/10 shadow-[0_0_30px_rgba(16,185,129,.15)]"
                >
                  <MailCheck size={43} className="text-emerald-300" />
                </motion.div>

                <div>
                  <h2 className="text-xl font-bold text-white">
                    Account Created Successfully!
                  </h2>

                  <p className="mt-3 text-sm leading-6 text-slate-400">
                    Verification instructions have been requested for:
                  </p>

                  <p className="mt-2 break-all font-semibold text-amber-300">
                    {registeredEmail}
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4 text-left text-xs leading-6 text-amber-100/80">
                  Please check your inbox and spam folder. Enter the
                  verification code sent to your registered email to activate
                  your account.
                </div>

                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/verify-email?email=${encodeURIComponent(registeredEmail)}`
                    )
                  }
                  className="spl-gold-button flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-extrabold"
                >
                  Verify Email with OTP
                  <ArrowLeft className="rotate-180" size={18} />
                </button>

                <p className="text-xs leading-5 text-slate-500">
                  Didn't receive an email? You can request another
                  verification email from the OTP page.
                </p>
              </motion.div>
            ) : (
              <motion.form
                key="register-form"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                onSubmit={handleSubmit}
                className="space-y-4"
              >
                {fields.map((field, index) => {
                  const Icon = field.icon;

                  return (
                    <motion.div
                      key={field.name}
                      custom={index}
                      variants={fieldVariants}
                      initial="hidden"
                      animate="visible"
                    >
                      <label
                        htmlFor={field.name}
                        className="mb-2 block text-sm font-semibold text-slate-200"
                      >
                        {field.label}
                      </label>

                      <div className="group relative">
                        <Icon
                          size={19}
                          aria-hidden="true"
                          className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-sky-300 transition group-focus-within:text-amber-300"
                        />

                        {field.name === "mobile" && (
                          <span className="pointer-events-none absolute right-4 top-1/2 z-10 -translate-y-1/2 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs text-slate-300">
                            🇮🇳 +91
                          </span>
                        )}

                        <input
                          id={field.name}
                          name={field.name}
                          type={field.type}
                          inputMode={field.inputMode}
                          autoComplete={field.autoComplete}
                          autoCapitalize={
                            field.name === "name" ? "words" : "none"
                          }
                          spellCheck={false}
                          placeholder={field.placeholder}
                          value={form[field.name]}
                          onChange={updateField}
                          maxLength={field.name === "mobile" ? 10 : undefined}
                          className={`${inputClass} ${field.name === "mobile" ? "!pr-20" : ""}`}
                          required
                        />
                      </div>
                    </motion.div>
                  );
                })}

                {/* Password */}
                <motion.div
                  custom={3}
                  variants={fieldVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Create Password
                  </label>

                  <div className="group relative">
                    <LockKeyhole
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-sky-300 transition group-focus-within:text-amber-300"
                    />

                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Minimum 8 characters"
                      value={form.password}
                      onChange={updateField}
                      className={`${inputClass} !pr-12`}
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

                {/* Confirm Password */}
                <motion.div
                  custom={4}
                  variants={fieldVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <label
                    htmlFor="confirmPassword"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Confirm Password
                  </label>

                  <div className="group relative">
                    <LockKeyhole
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-sky-300 transition group-focus-within:text-amber-300"
                    />

                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirm ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={form.confirmPassword}
                      onChange={updateField}
                      className={`${inputClass} !pr-12`}
                      required
                    />

                    <button
                      type="button"
                      aria-label={
                        showConfirm
                          ? "Hide confirm password"
                          : "Show confirm password"
                      }
                      onClick={() => setShowConfirm((value) => !value)}
                      className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 transition hover:text-amber-300"
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={showConfirm ? "visible" : "hidden"}
                          initial={{ opacity: 0, scale: 0.6 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.6 }}
                        >
                          {showConfirm ? (
                            <EyeOff size={19} />
                          ) : (
                            <Eye size={19} />
                          )}
                        </motion.span>
                      </AnimatePresence>
                    </button>
                  </div>
                </motion.div>

                {/* Referral */}
                <motion.div
                  custom={5}
                  variants={fieldVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <label
                    htmlFor="referralCode"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Referral Code{" "}
                    <span className="text-slate-500">(Optional)</span>
                  </label>

                  <div className="group relative">
                    <Gift
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-amber-300"
                    />

                    <input
                      id="referralCode"
                      name="referralCode"
                      type="text"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      placeholder="Enter referral code"
                      value={form.referralCode}
                      onChange={updateField}
                      className={`${inputClass} uppercase`}
                    />
                  </div>
                </motion.div>

                {/* Terms */}
                <motion.label
                  custom={6}
                  variants={fieldVariants}
                  initial="hidden"
                  animate="visible"
                  className="flex cursor-pointer items-start gap-3 rounded-2xl border border-sky-400/20 bg-white/[0.035] p-4 transition hover:border-amber-300/35"
                >
                  <input
                    type="checkbox"
                    checked={accepted}
                    onChange={(event) => setAccepted(event.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-yellow-400"
                  />

                  <span className="text-xs leading-6 text-slate-400">
                    I agree to the{" "}
                    <Link
                      to="/terms"
                      className="font-semibold text-amber-300 hover:underline"
                    >
                      SPL Leadx Terms & Conditions
                    </Link>
                    {" "}and{" "}
                    <Link
                      to="/privacy"
                      className="font-semibold text-amber-300 hover:underline"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </motion.label>

                {/* Error */}
                <AnimatePresence>
                  {error && (
                    <motion.div
                      key={errorKey}
                      initial={{ opacity: 0, height: 0, y: -8 }}
                      animate={{ opacity: 1, height: "auto", y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -8 }}
                      role="alert"
                      aria-live="polite"
                      className="spl-error-shake overflow-hidden rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                    >
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit */}
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={loading}
                  className="spl-gold-button flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-base font-extrabold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 size={19} className="animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      Create Account
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-950 text-amber-300">
                        <ArrowLeft size={17} className="rotate-180" />
                      </span>
                    </>
                  )}
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Login link */}
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-[10px] font-semibold tracking-[0.2em] text-slate-500">
              OR
            </span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <Link
            to="/login"
            className="flex w-full items-center justify-center rounded-full border border-amber-300/50 bg-white/[0.025] py-3.5 text-sm font-semibold text-white transition hover:border-sky-300 hover:bg-sky-400/10"
          >
            Already have an account?
            <span className="ml-2 font-bold text-sky-300">Login ›</span>
          </Link>

          {/* Trust indicators */}
          <div className="mt-7 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[0.025] py-4">
            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <ShieldCheck size={23} className="text-amber-300" />
              <span className="text-[10px] leading-4 text-slate-300">
                100% Secure
                <br />
                & Trusted
              </span>
            </div>

            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <Zap size={23} className="text-amber-300" />
              <span className="text-[10px] leading-4 text-slate-300">
                Quick
                <br />
                Access
              </span>
            </div>

            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <Handshake size={23} className="text-amber-300" />
              <span className="text-[10px] leading-4 text-slate-300">
                Grow
                <br />
                Together
              </span>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-slate-500">
            <ShieldCheck size={14} className="mr-1 inline text-emerald-400" />
            Your information is protected.
          </p>
        </motion.section>

        {/* Android App Download */}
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
      </motion.div>
    </main>
  );
}
