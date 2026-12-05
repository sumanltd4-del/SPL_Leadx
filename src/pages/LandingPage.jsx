import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Sparkles, CheckCircle2, LogIn } from "lucide-react";

const guideSteps = [
  {
    badge: "STEP 01 · WELCOME",
    title: "Hi! Main Hoon Aapki SPL LEADX Guide",
    message:
      "Yahan hum aapko simple campaigns, genuine tasks aur clear progress tracking ke saath aage badhne mein help karte hain.",
    highlight: "Aasan & Transparent Shuruat",
    buttonLabel: "Next",
  },
  {
    badge: "STEP 02 · SMART WORKFLOW",
    title: "Ek Hi Jagah Tasks, Leads Aur Wallet",
    message:
      "Har campaign ki details, status aur rewards ko clean aur organized tareeke se track karo—bina kisi confusion ke.",
    highlight: "Clean & Fast Experience",
    buttonLabel: "Next",
  },
  {
    badge: "STEP 03 · READY TO BEGIN",
    title: "Apna Account Aur 6-Digit PIN Set Karo",
    message:
      "Ab bas kuch aasan steps mein account banao, email verify karo, password aur 6-digit PIN set karo aur shuru ho jao!",
    highlight: "Quick & Secure Setup",
    buttonLabel: "Start Now",
  },
];

function CuteGirlAvatar({ stepIndex }) {
  return (
    <motion.div
      key={stepIndex}
      initial={{ scale: 0.92, opacity: 0, y: 8 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto flex h-36 w-36 items-center justify-center sm:h-40 sm:w-40"
    >
      {/* Soft ambient glow */}
      <div className="pointer-events-none absolute inset-2 rounded-full bg-gradient-to-tr from-emerald-400/20 via-sky-400/15 to-amber-300/20 blur-xl" />

      <motion.svg
        viewBox="0 0 180 180"
        className="relative z-10 h-full w-full drop-shadow-[0_14px_28px_rgba(0,0,0,0.55)]"
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* Outer subtle ring */}
        <circle
          cx="90"
          cy="90"
          r="80"
          fill="rgba(10, 25, 47, 0.75)"
          stroke="rgba(125, 211, 252, 0.28)"
          strokeWidth="2"
        />

        {/* Back hair */}
        <path
          d="M46 92 C44 48, 70 28, 90 28 C110 28, 136 48, 134 92 C136 116, 128 130, 118 134 L62 134 C52 130, 44 116, 46 92 Z"
          fill="#1e1b4b"
        />

        {/* Cute hair buns / clips */}
        <circle cx="48" cy="64" r="11" fill="#312e81" />
        <circle cx="132" cy="64" r="11" fill="#312e81" />
        <circle cx="55" cy="54" r="4.5" fill="#fbbf24" />
        <circle cx="125" cy="54" r="4.5" fill="#fbbf24" />

        {/* Shoulders & outfit */}
        <path
          d="M52 152 C56 128, 72 120, 90 120 C108 120, 124 128, 128 152 Z"
          fill="url(#outfitGrad)"
        />
        {/* Collar accent */}
        <path
          d="M76 121 L90 135 L104 121"
          fill="none"
          stroke="#4ade80"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Neck */}
        <rect x="81" y="104" width="18" height="20" rx="8" fill="#fdba74" />

        {/* Face */}
        <rect
          x="56"
          y="48"
          width="68"
          height="64"
          rx="32"
          fill="#fed7aa"
        />

        {/* Rosy cheeks */}
        <ellipse cx="69" cy="86" rx="7" ry="4" fill="#fb7185" opacity="0.45" />
        <ellipse cx="111" cy="86" rx="7" ry="4" fill="#fb7185" opacity="0.45" />

        {/* Cute eyes with gentle blink */}
        <motion.g
          animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
          transition={{ duration: 4.2, repeat: Infinity, times: [0, 0.45, 0.48, 0.51, 1] }}
          style={{ transformOrigin: "90px 76px" }}
        >
          <circle cx="75" cy="76" r="6.5" fill="#0f172a" />
          <circle cx="73" cy="73.5" r="2.3" fill="#ffffff" />
          <circle cx="77.5" cy="78" r="1.2" fill="#7dd3fc" />

          <circle cx="105" cy="76" r="6.5" fill="#0f172a" />
          <circle cx="103" cy="73.5" r="2.3" fill="#ffffff" />
          <circle cx="107.5" cy="78" r="1.2" fill="#7dd3fc" />
        </motion.g>

        {/* Eyebrows */}
        <path
          d="M68 65 Q75 61 81 65"
          fill="none"
          stroke="#1e1b4b"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M99 65 Q105 61 112 65"
          fill="none"
          stroke="#1e1b4b"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Sweet smile */}
        <path
          d="M82 91 Q90 98 98 91"
          fill="none"
          stroke="#be123c"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Front bangs */}
        <path
          d="M56 72 C58 44, 80 36, 92 38 C108 36, 122 46, 124 72 C116 58, 105 53, 95 62 C89 54, 74 54, 56 72 Z"
          fill="#1e1b4b"
        />

        {/* Waving hand on step 0 & 2 */}
        <motion.g
          animate={
            stepIndex !== 1
              ? { rotate: [0, 14, -8, 14, 0] }
              : { rotate: [0, 4, 0] }
          }
          transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 1.2 }}
          style={{ transformOrigin: "126px 132px" }}
        >
          <path
            d="M124 134 C136 126, 145 114, 148 103"
            fill="none"
            stroke="#fed7aa"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <circle cx="149" cy="101" r="6" fill="#fed7aa" />
        </motion.g>

        <defs>
          <linearGradient id="outfitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
        </defs>
      </motion.svg>
    </motion.div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const [stepIndex, setStepIndex] = useState(0);

  const current = guideSteps[stepIndex];
  const isLastStep = stepIndex === guideSteps.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      navigate("/register");
      return;
    }
    setStepIndex((prev) => prev + 1);
  };

  return (
    <main className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#040914] px-4 py-6 text-white sm:px-6">
      {/* Background glows */}
      <div className="pointer-events-none absolute -left-24 top-12 h-72 w-72 rounded-full bg-emerald-500/10 blur-[110px]" />
      <div className="pointer-events-none absolute -right-24 bottom-12 h-72 w-72 rounded-full bg-sky-500/10 blur-[110px]" />

      {/* Minimal Top Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/30 bg-gradient-to-br from-emerald-400/20 via-sky-500/20 to-amber-300/20 text-lg font-black italic text-emerald-300">
            S
          </div>
          <div>
            <p className="text-sm font-black tracking-wide text-white">
              SPL <span className="text-green-400">LEADX</span>
            </p>
            <p className="text-[9px] font-bold tracking-[0.2em] text-slate-400">
              ONBOARDING GUIDE
            </p>
          </div>
        </div>

        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-300/35 hover:text-white"
        >
          <LogIn size={14} className="text-emerald-300" />
          Login
        </Link>
      </header>

      {/* Center Guide Card */}
      <section className="relative z-10 mx-auto my-auto w-full max-w-xl py-6">
        <div className="rounded-3xl border border-sky-300/15 bg-gradient-to-b from-[#09182e]/95 via-[#071222]/95 to-[#040a14]/95 p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8">
          {/* Step Dots */}
          <div className="mb-5 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-amber-200">
              <Sparkles size={12} className="text-amber-300" />
              {current.badge}
            </span>

            <div className="flex items-center gap-1.5">
              {guideSteps.map((s, idx) => (
                <span
                  key={s.badge}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === stepIndex
                      ? "w-6 bg-emerald-400 shadow-[0_0_10px_rgba(74,222,128,0.7)]"
                      : idx < stepIndex
                      ? "w-2 bg-emerald-400/50"
                      : "w-2 bg-slate-700"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Cute Girl Avatar */}
          <CuteGirlAvatar stepIndex={stepIndex} />

          {/* Instruction Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={stepIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 text-center"
            >
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
                <CheckCircle2 size={13} />
                {current.highlight}
              </div>

              <h1 className="mt-1 text-xl font-black leading-snug text-white sm:text-2xl">
                {current.title}
              </h1>

              <p className="mx-auto mt-3 max-w-md text-xs leading-6 text-slate-300/90 sm:text-sm">
                {current.message}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Action Button */}
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => prev - 1)}
                className="rounded-2xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-xs font-bold text-slate-300 transition hover:bg-white/[0.08] hover:text-white sm:text-sm"
              >
                Back
              </button>
            )}

            <motion.button
              whileTap={{ scale: 0.985 }}
              type="button"
              onClick={handleNext}
              className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-black transition ${
                isLastStep
                  ? "border border-amber-200/40 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 shadow-[0_10px_28px_rgba(245,196,81,0.22)] hover:brightness-105"
                  : "border border-emerald-300/35 bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow-[0_10px_28px_rgba(52,211,153,0.22)] hover:brightness-105"
              }`}
            >
              {current.buttonLabel}
              <ArrowRight size={18} />
            </motion.button>
          </div>
        </div>
      </section>

      {/* Footer Note */}
      <footer className="relative z-10 text-center text-[11px] text-slate-500">
        SPL LEADX · Simple, Guided & Secure Onboarding
      </footer>
    </main>
  );
}
