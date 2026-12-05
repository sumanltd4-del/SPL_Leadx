import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Mail,
  LockKeyhole,
  KeyRound,
  Eye,
  EyeOff,
  Gift,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  Loader2,
  MailCheck,
  Crown,
  Zap,
  Handshake,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import DownloadAppButton from "../components/ui/DownloadAppButton";
import { useAuth } from "../context/AuthContext.jsx";
import { recordUserPolicyAcceptances } from "../components/legal/RegistrationLegalConsent";

const particles = Array.from({ length: 24 }, (_, index) => ({
  id: index,
  left: `${(index * 37 + 11) % 100}%`,
  top: `${(index * 53 + 7) % 100}%`,
  delay: `${(index % 8) * 0.45}s`,
  duration: `${5 + (index % 6)}s`,
  size: index % 4 === 0 ? "4px" : "2px",
}));

const STEPS = [
  { id: 1, title: "Details & Terms", badge: "STEP 01 / 04" },
  { id: 2, title: "Verify Code", badge: "STEP 02 / 04" },
  { id: 3, title: "Create Password", badge: "STEP 03 / 04" },
  { id: 4, title: "Create 6-Digit PIN", badge: "STEP 04 / 04" },
];

export default function RegisterPage() {
  const {
    user,
    startRegistration,
    verifyEmailOtp,
    resendVerificationEmail,
    updatePassword,
    setSixDigitPin,
    isSupabaseConfigured,
  } = useAuth();

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [infoMessage, setInfoMessage] = useState("");
  const [error, setError] = useState("");
  const [errorKey, setErrorKey] = useState(0);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    referralCode: searchParams.get("ref")?.toUpperCase() || "",
    otp: "",
    password: "",
    confirmPassword: "",
    pin: "",
    confirmPin: "",
  });

  function showFormError(message) {
    setInfoMessage("");
    setError(message);
    setErrorKey((prev) => prev + 1);
  }

  function updateField(event) {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        name === "referralCode"
          ? value.toUpperCase()
          : name === "otp"
            ? value.replace(/\D/g, "").slice(0, 8)
            : name === "pin" || name === "confirmPin"
              ? value.replace(/\D/g, "").slice(0, 6)
              : value,
    }));

    if (error) setError("");
  }

  async function savePolicyAcceptancesSafely(targetUserId) {
    const uid = targetUserId || user?.id;
    if (!uid) return;
    try {
      await recordUserPolicyAcceptances({
        userId: uid,
        acceptedTerms: termsAccepted,
        acceptedPrivacy: privacyAccepted,
      });
    } catch {
      // Do not interrupt registration flow if logging fails
    }
  }

  // STEP 1: Name + Email + Separate Terms & Privacy Consent -> Send Verification Code
  async function handleStepOneSubmit(event) {
    event.preventDefault();
    setError("");
    setInfoMessage("");

    const cleanName = form.name.trim();
    const cleanEmail = form.email.trim().toLowerCase();

    if (!cleanName) {
      showFormError("Please enter your full name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showFormError("Please enter a valid email address.");
      return;
    }

    if (!termsAccepted) {
      showFormError("Please agree to the Terms & Conditions to continue.");
      return;
    }

    if (!privacyAccepted) {
      showFormError("Please acknowledge the Privacy Policy to continue.");
      return;
    }

    if (!isSupabaseConfigured || typeof startRegistration !== "function") {
      showFormError(
        "Registration service is not available. Please refresh and try again."
      );
      return;
    }

    setLoading(true);
    try {
      const { data: regData, error: regError } = await startRegistration({
        name: cleanName,
        email: cleanEmail,
        referralCode: form.referralCode.trim().toUpperCase(),
        agreedTerms: true,
        agreedPrivacy: true,
      });

      if (regError) {
        const msg = (regError.message || "").toLowerCase();
        if (
          msg.includes("already registered") ||
          msg.includes("already exists") ||
          msg.includes("already been registered")
        ) {
          showFormError(
            "This email is already registered. Please login instead."
          );
        } else {
          showFormError(
            regError.message || "Could not send verification code. Try again."
          );
        }
        return;
      }

      if (regData?.user?.id) {
        await savePolicyAcceptancesSafely(regData.user.id);
      }

      setInfoMessage(`Verification code sent to ${cleanEmail}.`);
      setStep(2);
    } catch (err) {
      showFormError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // STEP 2: Verify Code
  async function handleStepTwoSubmit(event) {
    event.preventDefault();
    setError("");
    setInfoMessage("");

    const cleanEmail = form.email.trim().toLowerCase();
    const cleanOtp = form.otp.trim();

    if (!/^\d{8}$/.test(cleanOtp)) {
      showFormError("Please enter the 8-digit verification code.");
      return;
    }

    if (typeof verifyEmailOtp !== "function") {
      showFormError("Verification service is unavailable.");
      return;
    }

    setLoading(true);
    try {
      const { data: otpData, error: otpError } = await verifyEmailOtp(
        cleanEmail,
        cleanOtp
      );

      if (otpError) {
        showFormError(
          otpError.message || "Invalid verification code. Please try again."
        );
        return;
      }

      await savePolicyAcceptancesSafely(otpData?.user?.id);
      setInfoMessage("Email verified! Now create your account password.");
      setStep(3);
    } catch (err) {
      showFormError(err?.message || "Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    setError("");
    setInfoMessage("");
    const cleanEmail = form.email.trim().toLowerCase();

    if (!cleanEmail || typeof resendVerificationEmail !== "function") {
      showFormError("Unable to resend verification code.");
      return;
    }

    setResending(true);
    try {
      const { error: resendErr } = await resendVerificationEmail(cleanEmail);
      if (resendErr) {
        showFormError(resendErr.message || "Could not resend code.");
      } else {
        setInfoMessage(`Fresh verification code sent to ${cleanEmail}.`);
      }
    } catch (err) {
      showFormError(err?.message || "Failed to resend code.");
    } finally {
      setResending(false);
    }
  }

  // STEP 3: Create Password
  async function handleStepThreeSubmit(event) {
    event.preventDefault();
    setError("");
    setInfoMessage("");

    if (form.password.length < 8) {
      showFormError("Password must be at least 8 characters long.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      showFormError("Passwords do not match.");
      return;
    }

    if (typeof updatePassword !== "function") {
      showFormError("Password setup service is unavailable.");
      return;
    }

    setLoading(true);
    try {
      const { error: pwError } = await updatePassword(form.password);

      if (pwError) {
        showFormError(pwError.message || "Could not set password.");
        return;
      }

      setInfoMessage("Password saved! Now create your 6-Digit PIN.");
      setStep(4);
    } catch (err) {
      showFormError(err?.message || "Failed to save password.");
    } finally {
      setLoading(false);
    }
  }

  // STEP 4: Create 6-Digit PIN -> Complete Registration
  async function handleStepFourSubmit(event) {
    event.preventDefault();
    setError("");
    setInfoMessage("");

    if (!/^\d{6}$/.test(form.pin)) {
      showFormError("Please enter a valid 6-digit numeric PIN.");
      return;
    }

    if (form.pin !== form.confirmPin) {
      showFormError("6-Digit PINs do not match.");
      return;
    }

    if (typeof setSixDigitPin !== "function") {
      showFormError("PIN setup service is unavailable.");
      return;
    }

    setLoading(true);
    try {
      const { error: pinError } = await setSixDigitPin(
        form.pin,
        form.email.trim().toLowerCase()
      );

      if (pinError) {
        showFormError(pinError.message || "Could not save 6-digit PIN.");
        return;
      }

      await savePolicyAcceptancesSafely();
      navigate("/dashboard", { replace: true });
    } catch (err) {
      showFormError(err?.message || "Failed to complete registration.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "spl-register-input block w-full min-w-0 rounded-2xl border border-blue-400/35 bg-[#061326]/90 py-[15px] pl-12 pr-4 text-[14px] text-white outline-none transition-all duration-300 placeholder:text-slate-500 focus:border-sky-300 focus:ring-2 focus:ring-sky-400/20 focus:shadow-[0_0_20px_rgba(0,153,255,0.20),0_0_28px_rgba(255,190,40,0.08)]";

  const progressPercent = (step / STEPS.length) * 100;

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
      `}</style>

      {/* Background particles & glow */}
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
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-10 w-full max-w-lg"
      >
        <div className="mb-5 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-yellow-300"
          >
            <ArrowLeft size={17} />
            Back to Home
          </Link>

          {step > 1 && (
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep((prev) => Math.max(1, prev - 1));
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-amber-300/40 hover:text-amber-300"
            >
              <ArrowLeft size={14} />
              Previous Step
            </button>
          )}
        </div>

        {/* SPL LEADX Branding */}
        <div className="relative mb-8 flex flex-col items-center text-center">
          <div className="relative mb-3 flex h-28 w-28 items-center justify-center">
            <div className="spl-energy-ring" />
            <div className="spl-energy-ring ring-two" />
            <div className="spl-logo-glow relative z-10 flex h-20 w-20 items-center justify-center rounded-full border border-amber-300/70 bg-gradient-to-br from-[#10284d] via-[#050c1c] to-[#2b1b08] shadow-[0_0_30px_rgba(255,188,40,.25)]">
              <img
                src="/icons/spl-leadx-icon-192.png"
                alt="SPL LEADX"
                className="h-16 w-16 rounded-full object-contain"
              />
            </div>
            <div className="spl-crown absolute -top-4 z-20 text-amber-300">
              <Crown size={26} fill="currentColor" strokeWidth={1.4} />
            </div>
          </div>

          <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
            SPL <span className="gold-text">LEADX</span>
          </h2>
          <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.35em] text-sky-300">
            Lead <span className="mx-1.5 text-amber-300">•</span>
            Earn <span className="mx-1.5 text-amber-300">•</span>
            Grow
          </p>
        </div>

        {/* Glass Card */}
        <section className="spl-glass-card rounded-[28px] p-5 sm:p-8">
          {/* Step Indicator & Progress */}
          <div className="mb-6 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-amber-300/40 bg-amber-400/10 px-3 py-1 text-[10px] font-extrabold tracking-[0.16em] text-amber-300">
                {STEPS[step - 1].badge}
              </span>
              <span className="text-xs font-bold text-sky-300">
                {STEPS[step - 1].title}
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
              <motion.div
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.35 }}
                className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-sky-400"
              />
            </div>
          </div>

          <AnimatePresence mode="wait">
            {/* STEP 1: Name + Email + Separate Terms & Privacy Consent */}
            {step === 1 && (
              <motion.form
                key="step-1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                onSubmit={handleStepOneSubmit}
                className="space-y-4"
              >
                <div className="mb-4 text-center">
                  <h1 className="text-2xl font-extrabold text-white">
                    Create Your <span className="gold-text">Account</span>
                  </h1>
                  <p className="mt-1.5 text-xs leading-6 text-slate-400 sm:text-sm">
                    Enter your name, email, and review policies to receive a verification code.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="reg-name"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Full Name
                  </label>
                  <div className="group relative">
                    <User
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-sky-300 transition group-focus-within:text-amber-300"
                    />
                    <input
                      id="reg-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      autoCapitalize="words"
                      placeholder="Enter your full name"
                      value={form.name}
                      onChange={updateField}
                      className={inputClass}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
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
                      id="reg-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="eg. user@example.com"
                      value={form.email}
                      onChange={updateField}
                      className={inputClass}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-referral"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Referral Code <span className="text-slate-500">(Optional)</span>
                  </label>
                  <div className="group relative">
                    <Gift
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-amber-300"
                    />
                    <input
                      id="reg-referral"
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
                </div>

                <div className="space-y-2.5 rounded-2xl border border-sky-400/20 bg-white/[0.035] p-4">
                  <label className="flex cursor-pointer items-start gap-3 transition">
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => {
                        setTermsAccepted(e.target.checked);
                        if (error) setError("");
                      }}
                      className="mt-1 h-4 w-4 shrink-0 accent-yellow-400"
                    />
                    <span className="text-xs leading-6 text-slate-400">
                      I agree to the{" "}
                      <Link
                        to="/app/legal/terms"
                        className="font-semibold text-amber-300 hover:underline"
                      >
                        SPL Leadx Terms &amp; Conditions
                      </Link>
                      .
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-3 transition">
                    <input
                      type="checkbox"
                      checked={privacyAccepted}
                      onChange={(e) => {
                        setPrivacyAccepted(e.target.checked);
                        if (error) setError("");
                      }}
                      className="mt-1 h-4 w-4 shrink-0 accent-yellow-400"
                    />
                    <span className="text-xs leading-6 text-slate-400">
                      I acknowledge the{" "}
                      <Link
                        to="/app/legal/privacy"
                        className="font-semibold text-sky-300 hover:underline"
                      >
                        Privacy Policy
                      </Link>{" "}
                      for account &amp; service processing.
                    </span>
                  </label>
                </div>

                {error && (
                  <div
                    key={errorKey}
                    role="alert"
                    className="spl-error-shake rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="spl-gold-button flex w-full items-center justify-center gap-2.5 rounded-2xl py-4 text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                >
                  {loading ? (
                    <>
                      <Loader2 size={19} className="animate-spin" />
                      Sending Code...
                    </>
                  ) : (
                    <>
                      Continue &amp; Send Code
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </motion.form>
            )}

            {/* STEP 2: Verification Code */}
            {step === 2 && (
              <motion.form
                key="step-2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                onSubmit={handleStepTwoSubmit}
                className="space-y-4"
              >
                <div className="text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-300/40 bg-emerald-400/10">
                    <MailCheck size={28} className="text-emerald-300" />
                  </div>
                  <h1 className="text-2xl font-extrabold text-white">
                    Verify <span className="gold-text">Code</span>
                  </h1>
                  <p className="mt-1.5 text-xs leading-6 text-slate-400">
                    Enter the 8-digit verification code sent to{" "}
                    <span className="font-semibold text-amber-300">
                      {form.email}
                    </span>
                  </p>
                </div>

                {infoMessage && (
                  <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                    {infoMessage}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reg-otp"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Verification Code (8 Digits)
                  </label>
                  <div className="group relative">
                    <ShieldCheck
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-sky-300"
                    />
                    <input
                      id="reg-otp"
                      name="otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="Enter 8-digit code"
                      value={form.otp}
                      onChange={updateField}
                      maxLength={8}
                      className={`${inputClass} tracking-[0.25em] font-mono`}
                      required
                    />
                  </div>
                </div>

                {error && (
                  <div
                    key={errorKey}
                    role="alert"
                    className="spl-error-shake rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="spl-gold-button flex w-full items-center justify-center gap-2.5 rounded-2xl py-4 text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                >
                  {loading ? (
                    <>
                      <Loader2 size={19} className="animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Verify Code
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resending}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] py-3 text-xs font-semibold text-slate-300 transition hover:border-sky-300/40 hover:text-sky-300 disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={resending ? "animate-spin" : ""}
                  />
                  {resending ? "Resending Code..." : "Resend Verification Code"}
                </button>
              </motion.form>
            )}

            {/* STEP 3: Create Password */}
            {step === 3 && (
              <motion.form
                key="step-3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                onSubmit={handleStepThreeSubmit}
                className="space-y-4"
              >
                <div className="text-center">
                  <h1 className="text-2xl font-extrabold text-white">
                    Create <span className="gold-text">Password</span>
                  </h1>
                  <p className="mt-1.5 text-xs leading-6 text-slate-400 sm:text-sm">
                    Set a strong password (minimum 8 characters) for your account.
                  </p>
                </div>

                {infoMessage && (
                  <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                    {infoMessage}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reg-password"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Create Password
                  </label>
                  <div className="group relative">
                    <LockKeyhole
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-sky-300"
                    />
                    <input
                      id="reg-password"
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
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 hover:text-amber-300"
                    >
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm-password"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Confirm Password
                  </label>
                  <div className="group relative">
                    <LockKeyhole
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-sky-300"
                    />
                    <input
                      id="reg-confirm-password"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={form.confirmPassword}
                      onChange={updateField}
                      className={`${inputClass} !pr-12`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 hover:text-amber-300"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    key={errorKey}
                    role="alert"
                    className="spl-error-shake rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="spl-gold-button flex w-full items-center justify-center gap-2.5 rounded-2xl py-4 text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                >
                  {loading ? (
                    <>
                      <Loader2 size={19} className="animate-spin" />
                      Saving Password...
                    </>
                  ) : (
                    <>
                      Save Password &amp; Continue
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </motion.form>
            )}

            {/* STEP 4: Create 6-Digit PIN */}
            {step === 4 && (
              <motion.form
                key="step-4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                onSubmit={handleStepFourSubmit}
                className="space-y-4"
              >
                <div className="text-center">
                  <h1 className="text-2xl font-extrabold text-white">
                    Create <span className="gold-text">6-Digit PIN</span>
                  </h1>
                  <p className="mt-1.5 text-xs leading-6 text-slate-400 sm:text-sm">
                    Set a 6-digit numeric PIN for fast and secure login access.
                  </p>
                </div>

                {infoMessage && (
                  <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                    {infoMessage}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reg-pin"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Create 6-Digit PIN
                  </label>
                  <div className="group relative">
                    <KeyRound
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-amber-300"
                    />
                    <input
                      id="reg-pin"
                      name="pin"
                      type={showPin ? "text" : "password"}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="Enter 6-digit PIN"
                      value={form.pin}
                      onChange={updateField}
                      maxLength={6}
                      className={`${inputClass} !pr-12 font-mono tracking-[0.35em]`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((v) => !v)}
                      className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 hover:text-amber-300"
                    >
                      {showPin ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm-pin"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Confirm 6-Digit PIN
                  </label>
                  <div className="group relative">
                    <KeyRound
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-amber-300"
                    />
                    <input
                      id="reg-confirm-pin"
                      name="confirmPin"
                      type={showConfirmPin ? "text" : "password"}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="Re-enter 6-digit PIN"
                      value={form.confirmPin}
                      onChange={updateField}
                      maxLength={6}
                      className={`${inputClass} !pr-12 font-mono tracking-[0.35em]`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPin((v) => !v)}
                      className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 hover:text-amber-300"
                    >
                      {showConfirmPin ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    key={errorKey}
                    role="alert"
                    className="spl-error-shake rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="spl-gold-button flex w-full items-center justify-center gap-2.5 rounded-2xl py-4 text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                >
                  {loading ? (
                    <>
                      <Loader2 size={19} className="animate-spin" />
                      Completing Setup...
                    </>
                  ) : (
                    <>
                      Complete Registration
                      <CheckCircle2 size={18} />
                    </>
                  )}
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Login Link */}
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

          {/* Trust Indicators */}
          <div className="mt-7 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[0.025] py-4">
            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <ShieldCheck size={23} className="text-amber-300" />
              <span className="text-[10px] leading-4 text-slate-300">
                100% Secure
                <br />
                &amp; Trusted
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
        </section>

        {/* Android App Download */}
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
