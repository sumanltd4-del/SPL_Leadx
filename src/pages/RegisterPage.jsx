
import { useState,useRef,useEffect } from "react";
import {usePublishedPolicies} from "../hooks/usePublishedPolicies";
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
  Zap,
  Handshake,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Waves,
} from "lucide-react";

import DownloadAppButton from "../components/ui/DownloadAppButton";
import { useAuth } from "../context/AuthContext.jsx";
import { supabase } from "../lib/supabase.js";
import { readPlatformAccess, platformAccessMessage } from "../lib/platformAccess.js";
import { recordUserPolicyAcceptances } from "../components/legal/RegistrationLegalConsent";

const bubbles = Array.from({ length: 24 }, (_, index) => ({
  id: index,
  left: `${(index * 43 + 7) % 100}%`,
  size: 5 + ((index * 7) % 13),
  delay: `${(index % 8) * -1.7}s`,
  duration: `${8 + (index % 7)}s`,
}));

const STEPS = [
  { id: 1, title: "Details & Terms", badge: "STEP 01 / 04" },
  { id: 2, title: "Verify Code", badge: "STEP 02 / 04" },
  { id: 3, title: "Create Password", badge: "STEP 03 / 04" },
  { id: 4, title: "Create 6-Digit PIN", badge: "STEP 04 / 04" },
];

function WaterWaves() {
  return (
    <>
      <div className="spl-water-top" aria-hidden="true">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none">
          <defs>
            <linearGradient
              id="splRegisterWaveGradient"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#00c8ff" stopOpacity=".75" />
              <stop offset="100%" stopColor="#006cff" stopOpacity=".05" />
            </linearGradient>
          </defs>

          <path
            fill="url(#splRegisterWaveGradient)"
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
  const {data:publishedPolicies,loading:policyLoading,error:policyError,refresh:refreshPolicies}=usePublishedPolicies();
  const termsRevision=publishedPolicies.find(p=>p.slug==="terms")?.revision;
  const privacyRevision=publishedPolicies.find(p=>p.slug==="privacy")?.revision;
  const acceptedRevisions=useRef(null);
  useEffect(()=>{if(!acceptedRevisions.current){setTermsAccepted(false);setPrivacyAccepted(false);}},[termsRevision,privacyRevision]);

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
    setErrorKey((previous) => previous + 1);
  }

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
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
        termsRevision:acceptedRevisions.current?.terms,
        privacyRevision:acceptedRevisions.current?.privacy,
      });
    } catch {
      // Keep registration running if policy logging fails.
    }
  }

  // STEP 1: DETAILS + CONSENT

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

    if(!termsRevision||!privacyRevision){showFormError("Published policies are unavailable. Reload the policies before continuing.");return;}
    if (!termsAccepted) {
      showFormError(
        "Please agree to the Terms & Conditions to continue."
      );
      return;
    }

    if (!privacyAccepted) {
      showFormError(
        "Please acknowledge the Privacy Policy to continue."
      );
      return;
    }

    if (
      !isSupabaseConfigured ||
      typeof startRegistration !== "function"
    ) {
      showFormError(
        "Registration service is not available. Please refresh and try again."
      );
      return;
    }

    acceptedRevisions.current={terms:termsRevision,privacy:privacyRevision};
    setLoading(true);

    try {
      const blocked=platformAccessMessage(await readPlatformAccess(supabase),"register");
      if(blocked){showFormError(blocked);return;}
      const { data: regData, error: regError } =
        await startRegistration({
          name: cleanName,
          email: cleanEmail,
          referralCode: form.referralCode.trim().toUpperCase(),
          agreedTerms: true,
          agreedPrivacy: true,
        });

      if (regError) {
        const message = (regError.message || "").toLowerCase();

        if (
          message.includes("already registered") ||
          message.includes("already exists") ||
          message.includes("already been registered")
        ) {
          showFormError(
            "This email is already registered. Please login instead."
          );
        } else {
          showFormError(
            regError.message ||
              "Could not send verification code. Try again."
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
      showFormError(
        err?.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // STEP 2: VERIFY EMAIL OTP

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
      const { data: otpData, error: otpError } =
        await verifyEmailOtp(cleanEmail, cleanOtp);

      if (otpError) {
        showFormError(
          otpError.message ||
            "Invalid verification code. Please try again."
        );
        return;
      }

      await savePolicyAcceptancesSafely(otpData?.user?.id);

      setInfoMessage(
        "Email verified! Now create your account password."
      );

      setStep(3);
    } catch (err) {
      showFormError(
        err?.message || "Verification failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // RESEND OTP

  async function handleResendOtp() {
    setError("");
    setInfoMessage("");

    const cleanEmail = form.email.trim().toLowerCase();

    if (
      !cleanEmail ||
      typeof resendVerificationEmail !== "function"
    ) {
      showFormError("Unable to resend verification code.");
      return;
    }

    setResending(true);

    try {
      const { error: resendError } =
        await resendVerificationEmail(cleanEmail);

      if (resendError) {
        showFormError(
          resendError.message || "Could not resend code."
        );
      } else {
        setInfoMessage(
          `Fresh verification code sent to ${cleanEmail}.`
        );
      }
    } catch (err) {
      showFormError(
        err?.message || "Failed to resend code."
      );
    } finally {
      setResending(false);
    }
  }

  // STEP 3: CREATE PASSWORD

  async function handleStepThreeSubmit(event) {
    event.preventDefault();
    setError("");
    setInfoMessage("");

    if (form.password.length < 8) {
      showFormError(
        "Password must be at least 8 characters long."
      );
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
      const { error: passwordError } =
        await updatePassword(form.password);

      if (passwordError) {
        showFormError(
          passwordError.message || "Could not set password."
        );
        return;
      }

      setInfoMessage(
        "Password saved! Now create your 6-Digit PIN."
      );

      setStep(4);
    } catch (err) {
      showFormError(
        err?.message || "Failed to save password."
      );
    } finally {
      setLoading(false);
    }
  }

  // STEP 4: CREATE PIN

  async function handleStepFourSubmit(event) {
    event.preventDefault();
    setError("");
    setInfoMessage("");

    if (!/^\d{6}$/.test(form.pin)) {
      showFormError(
        "Please enter a valid 6-digit numeric PIN."
      );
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
        showFormError(
          pinError.message || "Could not save 6-digit PIN."
        );
        return;
      }

      await savePolicyAcceptancesSafely();

      navigate("/dashboard", { replace: true });
    } catch (err) {
      showFormError(
        err?.message || "Failed to complete registration."
      );
    } finally {
      setLoading(false);
    }
  }

  const progressPercent = (step / STEPS.length) * 100;

  const isBusy = loading || resending;

  return (
    <main className="spl-ocean-register relative min-h-[100svh] overflow-hidden px-4 pb-8 pt-5 sm:px-6">
      <style>{`
        .spl-ocean-register {
          isolation: isolate;
          background:
            radial-gradient(ellipse at 50% 5%, rgba(0, 135, 255, .30), transparent 40%),
            radial-gradient(ellipse at 0% 55%, rgba(0, 170, 255, .15), transparent 40%),
            radial-gradient(ellipse at 100% 80%, rgba(0, 95, 255, .18), transparent 42%),
            linear-gradient(180deg, #02091c 0%, #03152f 48%, #02091b 100%);
          color: #fff;
        }

        .spl-ocean-register::before {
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
          animation: splRegisterOceanLight 18s linear infinite;
        }

        @keyframes splRegisterOceanLight {
          to { transform: rotate(360deg); }
        }

        .spl-ocean-register .spl-water-top,
        .spl-ocean-register .spl-water-bottom {
          position: absolute;
          z-index: -1;
          left: -15%;
          width: 130%;
          pointer-events: none;
          filter: drop-shadow(0 0 12px rgba(0, 180, 255, .5));
        }

        .spl-ocean-register .spl-water-top {
          top: 80px;
          opacity: .85;
          animation: splRegisterWaveMove 12s ease-in-out infinite alternate;
        }

        .spl-ocean-register .spl-water-bottom {
          bottom: -20px;
          opacity: .8;
          animation: splRegisterWaveMoveReverse 10s ease-in-out infinite alternate;
        }

        .spl-ocean-register .spl-water-top svg,
        .spl-ocean-register .spl-water-bottom svg {
          width: 100%;
          height: 170px;
          display: block;
        }

        @keyframes splRegisterWaveMove {
          from { transform: translateX(-4%) translateY(0) scaleY(1); }
          to { transform: translateX(4%) translateY(12px) scaleY(1.12); }
        }

        @keyframes splRegisterWaveMoveReverse {
          from { transform: translateX(4%) translateY(8px); }
          to { transform: translateX(-4%) translateY(-8px); }
        }

        .spl-ocean-register .spl-bubble {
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
          animation: splRegisterBubbleRise linear infinite;
        }

        @keyframes splRegisterBubbleRise {
          0% { transform: translate3d(0, 0, 0) scale(.7); opacity: 0; }
          12% { opacity: .8; }
          85% { opacity: .55; }
          100% { transform: translate3d(30px, -115vh, 0) scale(1.15); opacity: 0; }
        }

        .spl-ocean-register .spl-glass-card {
          position: relative;
          isolation: isolate;
          border: 1px solid rgba(54, 187, 255, .62);
          background:
            linear-gradient(145deg, rgba(3, 24, 55, .88), rgba(2, 11, 30, .94));
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          box-shadow:
            0 0 12px rgba(0, 153, 255, .25),
            0 0 35px rgba(0, 112, 255, .20),
            inset 0 0 25px rgba(0, 139, 255, .06),
            0 25px 70px rgba(0, 0, 0, .42);
        }

        .spl-ocean-register .spl-glass-card::before {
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

        .spl-ocean-register .spl-ocean-input {
          color: #fff;
          color-scheme: dark;
          -webkit-text-fill-color: #fff;
          background: rgba(1, 16, 37, .88);
          border: 1px solid rgba(65, 177, 255, .4);
          box-shadow: inset 0 0 12px rgba(0, 95, 190, .12);
        }

        .spl-ocean-register .spl-ocean-input::placeholder {
          color: #8da5c0;
          opacity: 1;
          -webkit-text-fill-color: #8da5c0;
        }

        .spl-ocean-register .spl-ocean-input:focus {
          outline: none;
          border-color: #36d8ff;
          box-shadow:
            0 0 0 3px rgba(0, 190, 255, .12),
            0 0 18px rgba(0, 174, 255, .17);
        }

        .spl-ocean-register .spl-ocean-input:-webkit-autofill,
        .spl-ocean-register .spl-ocean-input:-webkit-autofill:hover,
        .spl-ocean-register .spl-ocean-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #fff !important;
          caret-color: white;
          -webkit-box-shadow: 0 0 0 1000px #03152e inset !important;
          transition: background-color 99999s ease-out;
        }

        .spl-ocean-register .spl-liquid-button {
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

        .spl-ocean-register .spl-liquid-button::before {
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
          animation: splRegisterLiquidShine 4s ease-in-out infinite;
        }

        .spl-ocean-register .spl-liquid-button::after {
          content: "";
          position: absolute;
          z-index: -1;
          width: 150%;
          height: 100%;
          left: -25%;
          bottom: -78%;
          border-radius: 50%;
          background: rgba(255,255,255,.23);
          animation: splRegisterLiquidFlow 5s ease-in-out infinite alternate;
        }

        @keyframes splRegisterLiquidShine {
          0%, 35% { left: -80%; }
          75%, 100% { left: 130%; }
        }

        @keyframes splRegisterLiquidFlow {
          from { transform: translateX(-8%) rotate(-5deg); }
          to { transform: translateX(8%) rotate(5deg); }
        }

        .spl-ocean-register .spl-liquid-button:active {
          transform: scale(.985);
        }

        .spl-ocean-register .spl-liquid-button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .spl-ocean-register .spl-ocean-logo {
          filter: drop-shadow(0 0 14px rgba(0, 174, 255, .42));
        }

        .spl-ocean-register .spl-ocean-logo-ring {
          position: absolute;
          inset: -10px;
          border: 1px solid transparent;
          border-top-color: #00d9ff;
          border-bottom-color: #087dff;
          border-radius: 50%;
          animation: splRegisterLogoSpin 12s linear infinite;
        }

        @keyframes splRegisterLogoSpin {
          to { transform: rotate(360deg); }
        }

        .spl-ocean-register .spl-ocean-error {
          animation: splRegisterShake .3s ease;
        }

        @keyframes splRegisterShake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }

        @media (max-width: 380px) {
          .spl-ocean-register .spl-glass-card {
            padding: 19px !important;
          }

          .spl-ocean-register .spl-register-heading {
            font-size: 31px !important;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .spl-ocean-register *,
          .spl-ocean-register *::before,
          .spl-ocean-register *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      {/* ANIMATED OCEAN BACKGROUND */}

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
              animationDuration: bubble.duration,
            }}
          />
        ))}

        <div className="absolute -left-32 top-1/4 h-72 w-72 rounded-full bg-blue-600/20 blur-[100px]" />

        <div className="absolute -right-32 top-1/2 h-72 w-72 rounded-full bg-cyan-400/10 blur-[100px]" />

        <WaterWaves />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[480px]">

        {/* BACK TO HOME + PREVIOUS STEP */}

        <div className="mb-7 flex items-center justify-between gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-sky-400/50 bg-[#03162e]/80 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_15px_rgba(0,160,255,.18)] backdrop-blur-md transition hover:border-cyan-300 hover:text-cyan-200"
          >
            <ArrowLeft size={18} />
            Back to Home
          </Link>

          {step > 1 && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setError("");
                setInfoMessage("");
                setStep((previous) => Math.max(1, previous - 1));
              }}
              className="inline-flex items-center gap-2 rounded-full border border-sky-400/40 bg-[#03162e]/80 px-3 py-2.5 text-xs font-bold text-slate-200 backdrop-blur-md transition hover:border-cyan-300 hover:text-cyan-200 disabled:opacity-50"
            >
              <ArrowLeft size={15} />
              Previous
            </button>
          )}
        </div>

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

          <h1 className="spl-register-heading text-4xl font-black tracking-tight text-white sm:text-5xl">
            SPL{" "}
            <span className="text-cyan-300 drop-shadow-[0_0_12px_rgba(0,200,255,.35)]">
              LEADX
            </span>
          </h1>

          <p className="mt-3 text-[11px] font-bold uppercase tracking-[.35em] text-sky-300">
            LEAD <span className="mx-2 text-cyan-300">•</span>
            EARN <span className="mx-2 text-cyan-300">•</span>
            GROW
          </p>

          <p className="mt-3 text-sm font-medium text-slate-300">
            Create Your SPL LEADX Account
          </p>
        </motion.header>

        {/* REGISTRATION CARD */}

        <motion.section
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .55, delay: .12 }}
          className="spl-glass-card rounded-[30px] p-6 sm:p-8"
        >
          {/* CARD ICON */}

          <div className="relative mx-auto -mt-12 mb-4 flex h-[76px] w-[76px] items-center justify-center rounded-full border-2 border-cyan-300 bg-[#031a39] text-cyan-300 shadow-[0_0_25px_rgba(0,190,255,.5)]">
            <User size={34} />
            <span className="absolute inset-[-7px] rounded-full border border-sky-400/50" />
          </div>

          {/* CARD HEADING */}

          <div className="mb-6 text-center">
            <h2 className="text-2xl font-black text-white sm:text-3xl">
              Create Your{" "}
              <span className="text-cyan-300">Account</span>
            </h2>

            <p className="mt-2 text-sm text-slate-300">
              Complete these steps to join SPL LEADX
            </p>
          </div>

          {/* STEP PROGRESS */}

          <div className="mb-7 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-[10px] font-extrabold tracking-[.16em] text-cyan-300">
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
                transition={{ duration: .3 }}
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-sky-400 to-cyan-300 shadow-[0_0_12px_rgba(0,200,255,.5)]"
              />
            </div>

            <div className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Details</span>
              <span>Verification</span>
              <span>Password</span>
              <span>PIN</span>
            </div>
          </div>

          {/* STATUS MESSAGES */}

          <AnimatePresence initial={false}>
            {infoMessage && (
              <motion.div
                key={infoMessage}
                initial={{ opacity: 0, height: 0, y: -5 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-5 overflow-hidden rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs leading-5 text-emerald-300"
              >
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                  <span>{infoMessage}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait" initial={false}>

            {/* STEP 1: DETAILS + CONSENT */}

            {step === 1 && (
              <motion.form
                key="step-1"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: .2 }}
                onSubmit={handleStepOneSubmit}
                className="space-y-5"
              >
                <div className="mb-4 text-center">
                  <h3 className="text-xl font-extrabold text-white">
                    Account <span className="text-cyan-300">Details</span>
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-slate-400">
                    Enter your details to receive an email verification code.
                  </p>
                </div>

                {/* FULL NAME */}

                <div>
                  <label
                    htmlFor="reg-name"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Full Name
                  </label>

                  <div className="relative">
                    <User
                      size={21}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-cyan-300"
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
                      className="spl-ocean-input block w-full rounded-2xl py-4 pl-12 pr-4 text-sm transition"
                      required
                    />
                  </div>
                </div>

                {/* EMAIL */}

                <div>
                  <label
                    htmlFor="reg-email"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Email Address
                  </label>

                  <div className="relative">
                    <Mail
                      size={21}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-cyan-300"
                    />

                    <input
                      id="reg-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="Enter your email address"
                      value={form.email}
                      onChange={updateField}
                      className="spl-ocean-input block w-full rounded-2xl py-4 pl-12 pr-4 text-sm transition"
                      required
                    />
                  </div>
                </div>

                {/* REFERRAL CODE */}

                <div>
                  <label
                    htmlFor="reg-referral"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Referral Code{" "}
                    <span className="text-slate-500">(Optional)</span>
                  </label>

                  <div className="relative">
                    <Gift
                      size={21}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-cyan-300"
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
                      className="spl-ocean-input block w-full rounded-2xl py-4 pl-12 pr-4 text-sm uppercase transition"
                    />
                  </div>
                </div>

                {/* TERMS + PRIVACY */}
                {policyError&&<button type="button" className="text-sm text-amber-200 underline" onClick={refreshPolicies}>Policies could not be loaded. Retry.</button>}

                <div className="space-y-3 rounded-2xl border border-sky-400/25 bg-[#03152c]/65 p-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={termsAccepted} disabled={!termsRevision||policyLoading}
                      onChange={(event) => {
                        setTermsAccepted(event.target.checked);
                        if (error) setError("");
                      }}
                      className="mt-1 h-4 w-4 shrink-0 accent-cyan-400"
                    />

                    <span className="text-xs leading-6 text-slate-300">
                      I agree to the{" "}
                      <Link
                        to={"/legal/terms?revision="+termsRevision} target="_blank" rel="noopener noreferrer"
                        className="font-semibold text-cyan-300 hover:underline"
                      >
                        SPL Leadx Terms &amp; Conditions (revision {termsRevision||"—"})
                      </Link>
                      .
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={privacyAccepted} disabled={!privacyRevision||policyLoading}
                      onChange={(event) => {
                        setPrivacyAccepted(event.target.checked);
                        if (error) setError("");
                      }}
                      className="mt-1 h-4 w-4 shrink-0 accent-cyan-400"
                    />

                    <span className="text-xs leading-6 text-slate-300">
                      I acknowledge the{" "}
                      <Link
                        to={"/legal/privacy?revision="+privacyRevision} target="_blank" rel="noopener noreferrer"
                        className="font-semibold text-cyan-300 hover:underline"
                      >
                        Privacy Policy (revision {privacyRevision||"—"})
                      </Link>{" "}
                      for account &amp; service processing.
                    </span>
                  </label>
                </div>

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

                <button
                  type="submit"
                  disabled={isBusy}
                  className="spl-liquid-button flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-base font-black"
                >
                  {loading ? (
                    <>
                      <Loader2 size={21} className="animate-spin" />
                      Sending Code...
                    </>
                  ) : (
                    <>
                      Continue &amp; Send Code
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#001b34]/40 bg-[#001b34]/10">
                        <ArrowRight size={21} />
                      </span>
                    </>
                  )}
                </button>
              </motion.form>
            )}

            {/* STEP 2: EMAIL VERIFICATION */}

            {step === 2 && (
              <motion.form
                key="step-2"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: .2 }}
                onSubmit={handleStepTwoSubmit}
                className="space-y-5"
              >
                <div className="text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-cyan-300/50 bg-cyan-400/10 text-cyan-300 shadow-[0_0_22px_rgba(0,190,255,.2)]">
                    <MailCheck size={30} />
                  </div>

                  <h3 className="text-2xl font-black text-white">
                    Verify <span className="text-cyan-300">Email</span>
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-slate-300">
                    Enter the 8-digit verification code sent to
                  </p>

                  <p className="mt-1 break-all text-sm font-bold text-cyan-300">
                    {form.email}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="reg-otp"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Verification Code (8 Digits)
                  </label>

                  <div className="relative">
                    <ShieldCheck
                      size={21}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-cyan-300"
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
                      className="spl-ocean-input block w-full rounded-2xl py-4 pl-12 pr-4 font-mono text-center text-lg tracking-[.35em] transition"
                      required
                    />
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {error && (
                    <motion.div
                      key={errorKey}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      role="alert"
                      className="spl-ocean-error overflow-hidden rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                    >
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="spl-liquid-button flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-base font-black"
                >
                  {loading ? (
                    <>
                      <Loader2 size={21} className="animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Verify Code
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#001b34]/40 bg-[#001b34]/10">
                        <CheckCircle2 size={21} />
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={isBusy}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/50 bg-[#03172f]/90 py-4 text-sm font-bold text-white shadow-[0_0_16px_rgba(0,150,255,.12)] transition hover:border-cyan-200 hover:bg-sky-400/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw
                    size={17}
                    className={resending ? "animate-spin" : ""}
                  />

                  {resending
                    ? "Resending Code..."
                    : "Resend Verification Code"}
                </button>
              </motion.form>
            )}

            {/* STEP 3: CREATE PASSWORD */}

            {step === 3 && (
              <motion.form
                key="step-3"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: .2 }}
                onSubmit={handleStepThreeSubmit}
                className="space-y-5"
              >
                <div className="text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-cyan-300/50 bg-cyan-400/10 text-cyan-300 shadow-[0_0_22px_rgba(0,190,255,.2)]">
                    <LockKeyhole size={30} />
                  </div>

                  <h3 className="text-2xl font-black text-white">
                    Create <span className="text-cyan-300">Password</span>
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-slate-300">
                    Create a strong password with at least 8 characters.
                  </p>
                </div>

                {/* PASSWORD */}

                <div>
                  <label
                    htmlFor="reg-password"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Create Password
                  </label>

                  <div className="relative">
                    <LockKeyhole
                      size={21}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-cyan-300"
                    />

                    <input
                      id="reg-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Minimum 8 characters"
                      value={form.password}
                      onChange={updateField}
                      className="spl-ocean-input block w-full rounded-2xl py-4 pl-12 pr-12 text-sm transition"
                      required
                    />

                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 transition hover:text-cyan-300"
                    >
                      {showPassword ? (
                        <EyeOff size={21} />
                      ) : (
                        <Eye size={21} />
                      )}
                    </button>
                  </div>
                </div>

                {/* CONFIRM PASSWORD */}

                <div>
                  <label
                    htmlFor="reg-confirm-password"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Confirm Password
                  </label>

                  <div className="relative">
                    <LockKeyhole
                      size={21}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-cyan-300"
                    />

                    <input
                      id="reg-confirm-password"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={form.confirmPassword}
                      onChange={updateField}
                      className="spl-ocean-input block w-full rounded-2xl py-4 pl-12 pr-12 text-sm transition"
                      required
                    />

                    <button
                      type="button"
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      onClick={() =>
                        setShowConfirmPassword((value) => !value)
                      }
                      className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 transition hover:text-cyan-300"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={21} />
                      ) : (
                        <Eye size={21} />
                      )}
                    </button>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {error && (
                    <motion.div
                      key={errorKey}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      role="alert"
                      className="spl-ocean-error overflow-hidden rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                    >
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="spl-liquid-button flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-base font-black"
                >
                  {loading ? (
                    <>
                      <Loader2 size={21} className="animate-spin" />
                      Saving Password...
                    </>
                  ) : (
                    <>
                      Save Password &amp; Continue
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#001b34]/40 bg-[#001b34]/10">
                        <ArrowRight size={21} />
                      </span>
                    </>
                  )}
                </button>
              </motion.form>
            )}

            {/* STEP 4: CREATE PIN */}

            {step === 4 && (
              <motion.form
                key="step-4"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: .2 }}
                onSubmit={handleStepFourSubmit}
                className="space-y-5"
              >
                <div className="text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-cyan-300/50 bg-cyan-400/10 text-cyan-300 shadow-[0_0_22px_rgba(0,190,255,.2)]">
                    <KeyRound size={30} />
                  </div>

                  <h3 className="text-2xl font-black text-white">
                    Create <span className="text-cyan-300">6-Digit PIN</span>
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-slate-300">
                    Set a 6-digit PIN for convenient access to your account.
                  </p>
                </div>

                {/* CREATE PIN */}

                <div>
                  <label
                    htmlFor="reg-pin"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Create 6-Digit PIN
                  </label>

                  <div className="relative">
                    <KeyRound
                      size={21}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-cyan-300"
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
                      className="spl-ocean-input block w-full rounded-2xl py-4 pl-12 pr-12 font-mono text-sm tracking-[.35em] transition"
                      required
                    />

                    <button
                      type="button"
                      aria-label={showPin ? "Hide PIN" : "Show PIN"}
                      onClick={() => setShowPin((value) => !value)}
                      className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 transition hover:text-cyan-300"
                    >
                      {showPin ? (
                        <EyeOff size={21} />
                      ) : (
                        <Eye size={21} />
                      )}
                    </button>
                  </div>
                </div>

                {/* CONFIRM PIN */}

                <div>
                  <label
                    htmlFor="reg-confirm-pin"
                    className="mb-2 block text-sm font-semibold text-slate-200"
                  >
                    Confirm 6-Digit PIN
                  </label>

                  <div className="relative">
                    <KeyRound
                      size={21}
                      className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-cyan-300"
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
                      className="spl-ocean-input block w-full rounded-2xl py-4 pl-12 pr-12 font-mono text-sm tracking-[.35em] transition"
                      required
                    />

                    <button
                      type="button"
                      aria-label={showConfirmPin ? "Hide PIN" : "Show PIN"}
                      onClick={() =>
                        setShowConfirmPin((value) => !value)
                      }
                      className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 transition hover:text-cyan-300"
                    >
                      {showConfirmPin ? (
                        <EyeOff size={21} />
                      ) : (
                        <Eye size={21} />
                      )}
                    </button>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {error && (
                    <motion.div
                      key={errorKey}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      role="alert"
                      className="spl-ocean-error overflow-hidden rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                    >
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="spl-liquid-button flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-base font-black"
                >
                  {loading ? (
                    <>
                      <Loader2 size={21} className="animate-spin" />
                      Completing Setup...
                    </>
                  ) : (
                    <>
                      Complete Registration
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#001b34]/40 bg-[#001b34]/10">
                        <CheckCircle2 size={21} />
                      </span>
                    </>
                  )}
                </button>
              </motion.form>
            )}

          </AnimatePresence>

          {/* DIVIDER */}

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-sky-400/50" />

            <span className="text-xs font-bold tracking-[.18em] text-slate-300">
              OR
            </span>

            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-sky-400/50" />
          </div>

          {/* LOGIN LINK */}

          <Link
            to="/login"
            className="flex w-full items-center justify-center gap-2 rounded-full border border-sky-400/45 bg-[#03172e]/70 px-4 py-4 text-sm font-semibold text-white transition hover:border-cyan-300 hover:bg-cyan-400/10"
          >
            Already have an account?
            <span className="font-black text-cyan-300">
              Login →
            </span>
          </Link>

          {/* TRUST FEATURES */}

          <div className="mt-7 grid grid-cols-3 divide-x divide-sky-300/20 rounded-2xl border border-sky-400/20 bg-[#03152c]/65 py-4">
            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <ShieldCheck size={25} className="text-yellow-300" />

              <span className="text-[10px] leading-4 text-slate-300">
                Secure
                <br />
                Registration
              </span>
            </div>

            <div className="flex flex-col items-center gap-2 px-2 text-center">
              <Zap size={25} className="text-yellow-300" />

              <span className="text-[10px] leading-4 text-slate-300">
                Fast &amp; Easy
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
