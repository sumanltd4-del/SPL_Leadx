import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  ShieldCheck,
  Wallet,
  LineChart,
  Compass,
  FileSearch,
  Send,
  BadgeCheck,
  Rocket,
  LogIn,
  FastForward,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const ONBOARDING_STORAGE_KEY = "spl_leadx_onboarding_done_v1";
const MASCOT_IMAGE_SRC = "/file_000000003a448211b3b796ba16d3c244.png";

const screens = [
  {
    id: "welcome",
    indicator: "01/03",
    badge: "STEP 01 · WELCOME",
    heading: "Hi! Main hoon aapki SPL LEADX Guide 👋",
    description:
      "Namaste! Main aapko SPL LEADX par genuine campaigns explore karne aur tasks complete karne mein help karungi.",
    supportingBadge: "Aasan, Transparent aur Simple Shuruaat",
    pose: "wave",
    primaryLabel: "NEXT",
    showBack: false,
    showSkip: true,
  },
  {
    id: "how-it-works",
    indicator: "02/03",
    badge: "STEP 02 · HOW IT WORKS",
    heading: "Tasks Complete Karein, Rewards Paayein!",
    description: "",
    pose: "checklist",
    steps: [
      {
        num: "01",
        title: "Explore Campaigns",
        desc: "Apni pasand ka campaign select karein.",
        icon: Compass,
      },
      {
        num: "02",
        title: "Check Instructions",
        desc: "Eligibility aur campaign terms dhyan se padhein.",
        icon: FileSearch,
      },
      {
        num: "03",
        title: "Complete Your Task",
        desc: "Campaign ke required steps follow karke lead submit karein.",
        icon: Send,
      },
      {
        num: "04",
        title: "Verification",
        desc: "Apne submitted lead ka verification status track karein.",
        icon: BadgeCheck,
      },
    ],
    primaryLabel: "NEXT",
    showBack: true,
    showSkip: true,
  },
  {
    id: "earnings-trust",
    indicator: "03/03",
    badge: "STEP 03 · EARNINGS & TRUST",
    heading: "Har Progress Par Rahegi Nazar!",
    description: "",
    pose: "reward-shield",
    features: [
      {
        title: "Lead Tracking",
        desc: "Submitted leads ka status dekhein.",
        icon: LineChart,
      },
      {
        title: "Verified Rewards",
        desc: "Approved leads par applicable rewards paayein.",
        icon: Coins,
      },
      {
        title: "Smart Wallet",
        desc: "Earnings aur transaction history track karein.",
        icon: Wallet,
      },
      {
        title: "Easy Withdrawals",
        desc: "Eligible balance ke liye withdrawal request karein.",
        icon: ShieldCheck,
      },
    ],
    supportingNote:
      "Rewards campaign terms, verification aur withdrawal eligibility ke according milenge.",
    primaryLabel: "CONTINUE",
    showBack: true,
    showSkip: true,
  },
  {
    id: "ready",
    indicator: "READY",
    badge: "ONBOARDING COMPLETED",
    heading: "You're Ready to Lead! 🚀",
    description:
      "Ab aap ready hain SPL LEADX ki journey shuru karne ke liye. Explore campaigns, complete genuine tasks aur apni progress track karein.",
    highlight: "LET'S GROW TOGETHER!",
    pose: "celebrate",
    primaryLabel: "START NOW",
    showBack: true,
    showSkip: false,
  },
];

const particles = [
  { left: "10%", top: "18%", size: 5, delay: 0, duration: 4.5 },
  { left: "86%", top: "14%", size: 6, delay: 0.8, duration: 5.2 },
  { left: "22%", top: "76%", size: 4, delay: 1.4, duration: 4.8 },
  { left: "78%", top: "72%", size: 5, delay: 0.5, duration: 5.5 },
  { left: "50%", top: "9%", size: 4, delay: 1.1, duration: 4.2 },
];

function MascotShowcase({ pose, stepIndex }) {
  const poseMeta = useMemo(() => {
    switch (pose) {
      case "checklist":
        return {
          tag: "Task Checklist Ready",
          Icon: ClipboardCheck,
          accent: "text-emerald-300 border-emerald-400/35 bg-emerald-500/15",
        };
      case "reward-shield":
        return {
          tag: "Reward + Shield Protected",
          Icon: ShieldCheck,
          accent: "text-amber-300 border-amber-400/35 bg-amber-500/15",
        };
      case "celebrate":
        return {
          tag: "Pointing to Start Now ↓",
          Icon: Rocket,
          accent: "text-cyan-300 border-cyan-400/35 bg-cyan-500/15",
        };
      case "wave":
      default:
        return {
          tag: "Waving Hello!",
          Icon: Sparkles,
          accent: "text-emerald-300 border-emerald-400/35 bg-emerald-500/15",
        };
    }
  }, [pose]);

  const PoseIcon = poseMeta.Icon;

  return (
    <div className="relative mx-auto flex w-full max-w-[270px] flex-col items-center justify-center sm:max-w-[300px]">
      <motion.div
        animate={{
          scale: [1, 1.08, 1],
          opacity: [0.45, 0.75, 0.45],
        }}
        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-sky-500/25 via-emerald-400/20 to-cyan-300/20 blur-2xl"
      />

      <motion.div
        key={`mascot-${stepIndex}`}
        initial={{ opacity: 0.85, scale: 0.95, y: 8 }}
        animate={{
          opacity: 1,
          scale: [1, 1.018, 1],
          y: [0, -6, 0],
        }}
        transition={{
          opacity: { duration: 0.25 },
          scale: { duration: 2.6, repeat: Infinity, ease: "easeInOut" },
          y: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
        }}
        className="relative z-10 flex h-40 w-40 items-center justify-center overflow-hidden rounded-3xl border border-sky-300/25 bg-gradient-to-b from-[#0b1f3a]/90 to-[#050d1c]/95 p-1.5 shadow-[0_18px_40px_rgba(2,132,199,0.22)] sm:h-44 sm:w-44"
      >
        <img
          src={MASCOT_IMAGE_SRC}
          alt="SPL LEADX Cute Girl Guide Mascot"
          className="h-full w-full rounded-2xl object-cover object-top select-none"
          draggable={false}
        />

        <motion.div
          animate={{ opacity: [0, 0.14, 0, 0, 0.1, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-tr from-transparent via-cyan-300/20 to-emerald-300/20"
        />
      </motion.div>

      <motion.div
        key={`pose-${pose}`}
        initial={{ opacity: 0, y: 6, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28 }}
        className={`relative z-20 -mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold shadow-lg backdrop-blur-md ${poseMeta.accent}`}
      >
        {pose === "reward-shield" ? (
          <motion.span
            animate={{ rotate: [-6, 6, -6] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            className="inline-flex items-center gap-1"
          >
            <Coins size={13} className="text-amber-300" />
            <ShieldCheck size={13} className="text-emerald-300" />
          </motion.span>
        ) : (
          <motion.span
            animate={
              pose === "wave" || pose === "celebrate"
                ? { rotate: [0, 12, -8, 12, 0] }
                : { scale: [1, 1.12, 1] }
            }
            transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 1 }}
          >
            <PoseIcon size={13} />
          </motion.span>
        )}
        <span>{poseMeta.tag}</span>
      </motion.div>
    </div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const navigatingRef = useRef(false);

  const current = screens[step];
  const isFinalStep = step === screens.length - 1;
  const progressPercent = ((step + 1) / screens.length) * 100;

  useEffect(() => {
    try {
      const completed = localStorage.getItem(ONBOARDING_STORAGE_KEY);
      if (completed === "true" && !loading && user) {
        navigate("/app", { replace: true });
      }
    } catch {
      // Ignore storage read issues
    }
  }, [user, loading, navigate]);

  const finishAndNavigate = (targetOverride) => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;

    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, "true");
    } catch {
      // Ignore storage write issues
    }

    const destination = targetOverride || (user ? "/app" : "/register");
    navigate(destination);
  };

  const handleNext = () => {
    if (navigatingRef.current) return;
    if (isFinalStep) {
      finishAndNavigate();
      return;
    }
    setDirection(1);
    setStep((prev) => Math.min(prev + 1, screens.length - 1));
  };

  const handleBack = () => {
    if (navigatingRef.current || step === 0) return;
    setDirection(-1);
    setStep((prev) => Math.max(prev - 1, 0));
  };

  const handleSkip = () => {
    if (navigatingRef.current) return;
    finishAndNavigate(user ? "/app" : "/register");
  };

  const handleLoginClick = () => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    navigate("/login");
  };

  return (
    <main className="relative flex min-h-[100dvh] flex-col justify-between overflow-x-clip bg-[#040914] px-3.5 py-3.5 pb-[max(16px,env(safe-area-inset-bottom))] text-white sm:px-6 sm:py-5">
      <div className="pointer-events-none fixed -left-24 top-10 h-72 w-72 rounded-full bg-sky-500/15 blur-[110px]" />
      <div className="pointer-events-none fixed -right-24 bottom-12 h-72 w-72 rounded-full bg-emerald-500/15 blur-[110px]" />
      <div className="pointer-events-none fixed left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-cyan-400/10 blur-[120px]" />

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {particles.map((p, idx) => (
          <motion.span
            key={idx}
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
            }}
            animate={{
              y: [0, -14, 0],
              opacity: [0.2, 0.65, 0.2],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute rounded-full bg-emerald-300/60 shadow-[0_0_10px_rgba(52,211,153,0.6)]"
          />
        ))}
      </div>

      <header className="relative z-20 mx-auto flex w-full max-w-2xl items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/35 bg-gradient-to-br from-emerald-400/20 via-sky-500/20 to-teal-400/15 text-lg font-black italic text-emerald-300 shadow-[0_0_20px_rgba(14,165,233,0.2)]">
            S
          </div>
          <div>
            <p className="text-sm font-black tracking-wide text-white">
              SPL <span className="text-emerald-400">LEADX</span>
            </p>
            <p className="text-[9px] font-bold tracking-[0.2em] text-sky-300/75">
              INTERACTIVE GUIDE
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {current.showSkip && (
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-sky-300/30 hover:text-white"
            >
              <FastForward size={13} className="text-sky-300" />
              Skip
            </button>
          )}

          <button
            type="button"
            onClick={handleLoginClick}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-2 text-xs font-bold text-emerald-300 transition hover:border-emerald-300/50 hover:bg-emerald-400/15"
          >
            <LogIn size={14} />
            Login
          </button>
        </div>
      </header>

      <section className="relative z-10 mx-auto my-auto w-full max-w-2xl py-2 sm:py-3">
        <div className="relative overflow-hidden rounded-3xl border border-sky-300/20 bg-[#071122]/80 p-4 shadow-[0_24px_64px_rgba(0,0,0,0.65)] backdrop-blur-2xl sm:p-6">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent" />

          <div className="mb-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-300">
                <Sparkles size={12} />
                {current.badge}
              </span>

              <motion.span
                key={current.indicator}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg border border-sky-300/25 bg-sky-400/10 px-2.5 py-1 font-mono text-xs font-extrabold text-sky-200"
              >
                {current.indicator}
              </motion.span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
              <motion.div
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-sky-400 shadow-[0_0_12px_rgba(52,211,153,0.65)]"
              />
            </div>
          </div>

          <MascotShowcase pose={current.pose} stepIndex={step} />

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={current.id}
              custom={direction}
              initial={{ opacity: 0, x: direction * 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -28 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4"
            >
              <h1 className="text-center text-xl font-black leading-snug tracking-tight text-white sm:text-2xl">
                {current.heading}
              </h1>

              {current.id === "welcome" && (
                <div className="mt-2.5 text-center">
                  <p className="mx-auto max-w-lg text-xs leading-6 text-slate-300 sm:text-sm">
                    {current.description}
                  </p>
                  <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-400/10 px-3.5 py-1.5 text-xs font-bold text-sky-200">
                    <CheckCircle2 size={14} className="text-emerald-400" />
                    {current.supportingBadge}
                  </div>
                </div>
              )}

              {current.id === "how-it-works" && (
                <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {current.steps.map((item) => {
                    const StepIcon = item.icon;
                    return (
                      <div
                        key={item.num}
                        className="flex items-start gap-3 rounded-2xl border border-sky-300/15 bg-white/[0.035] p-3 transition hover:border-emerald-400/35"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-400/15 text-xs font-black text-emerald-300">
                          {item.num}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <StepIcon
                              size={13}
                              className="shrink-0 text-sky-300"
                            />
                            <p className="truncate text-xs font-extrabold text-white sm:text-sm">
                              {item.title}
                            </p>
                          </div>
                          <p className="mt-0.5 text-[11px] leading-4 text-slate-400 sm:text-xs">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {current.id === "earnings-trust" && (
                <div className="mt-3.5 space-y-2.5">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {current.features.map((feat) => {
                      const FeatIcon = feat.icon;
                      return (
                        <div
                          key={feat.title}
                          className="flex items-start gap-3 rounded-2xl border border-sky-300/15 bg-white/[0.035] p-3 transition hover:border-emerald-400/35"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-400/10 text-emerald-300">
                            <FeatIcon size={16} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-extrabold text-white sm:text-sm">
                              {feat.title}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-4 text-slate-400 sm:text-xs">
                              {feat.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="rounded-xl border border-amber-300/20 bg-amber-400/[0.06] px-3 py-2 text-center text-[11px] leading-4 text-amber-200/90">
                    {current.supportingNote}
                  </p>
                </div>
              )}

              {current.id === "ready" && (
                <div className="mt-2.5 text-center">
                  <p className="mx-auto max-w-lg text-xs leading-6 text-slate-300 sm:text-sm">
                    {current.description}
                  </p>
                  <motion.div
                    animate={{ scale: [1, 1.03, 1] }}
                    transition={{ duration: 2.2, repeat: Infinity }}
                    className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-gradient-to-r from-emerald-400/15 to-cyan-400/15 px-4 py-1.5 text-xs font-black tracking-wider text-emerald-300"
                  >
                    <Rocket size={14} />
                    {current.highlight}
                  </motion.div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-5 flex items-center gap-2.5">
            {current.showBack && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleBack}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-sky-300/20 bg-white/[0.04] px-4 py-3.5 text-xs font-extrabold tracking-wide text-slate-200 transition hover:border-sky-300/40 hover:bg-white/[0.08] sm:px-5 sm:text-sm"
              >
                <ArrowLeft size={16} />
                BACK
              </motion.button>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={handleNext}
              className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-xs font-black tracking-wider transition sm:text-sm ${
                isFinalStep
                  ? "border border-emerald-200/40 bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 text-slate-950 shadow-[0_12px_30px_rgba(45,212,191,0.28)] hover:brightness-105"
                  : "border border-emerald-300/35 bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow-[0_10px_26px_rgba(52,211,153,0.22)] hover:brightness-105"
              }`}
            >
              <span>{current.primaryLabel}</span>
              <ArrowRight size={17} />
            </motion.button>
          </div>
        </div>
      </section>

      <footer className="relative z-10 mx-auto mt-6 w-full max-w-2xl border-t border-white/10 pt-3 text-center">
        <nav aria-label="Policies and support" className="flex flex-wrap justify-center gap-x-4">
          {[
            ["/legal/terms", "Terms & Conditions"],
            ["/legal/privacy", "Privacy Policy"],
            ["/legal/refunds", "Refunds & Cancellation"],
            ["/legal/grievance", "Contact & Grievances"],
            ["/legal", "All Policies"],
          ].map(([to, label]) => (
            <Link key={to} to={to} className="inline-flex min-h-11 items-center rounded text-xs font-medium text-slate-300 underline-offset-4 hover:text-emerald-300 hover:underline focus-visible:outline focus-visible:outline-emerald-300">
              {label}
            </Link>
          ))}
        </nav>
        <p className="mt-1 text-[10px] tracking-wider text-slate-400">SPL LEADX · FINTECH PARTNER ONBOARDING</p>
      </footer>
    </main>
  );
}
