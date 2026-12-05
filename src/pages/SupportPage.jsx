import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Headset,
  MessageCircle,
  Send,
  Clock,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  ShieldCheck,
  Wallet,
  UserRound,
  FileText,
  LifeBuoy,
  Sparkles,
} from "lucide-react";

const supportTopics = [
  { id: "account", label: "Account & Login", icon: UserRound },
  { id: "wallet", label: "Wallet & Withdrawal", icon: Wallet },
  { id: "task", label: "Task & Lead", icon: FileText },
  { id: "other", label: "Other Issue", icon: HelpCircle },
];

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function SupportPage() {
  const [topic, setTopic] = useState("account");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [ticketSent, setTicketSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");

    if (!subject.trim() || !message.trim()) {
      setError("Please enter subject and message.");
      return;
    }

    // Backend ticket submission will be connected with Supabase later.
    setTicketSent(true);
    setSubject("");
    setMessage("");
  };

  const inputClass =
    "w-full rounded-xl border border-sky-300/15 bg-black/35 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-300/45";

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-5xl space-y-5 pb-20 text-white"
    >
      {/* Hero Banner */}
      <motion.div
        variants={itemFadeUp}
        className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#092c27] via-[#081933] to-[#040b17] p-4 shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:p-7"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-400/15 blur-2xl" />

        <div className="relative z-10 flex items-center gap-3.5 sm:gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/10 text-amber-300 sm:h-14 sm:w-14">
            <Headset className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>

          <div className="min-w-0">
            <div className="mb-1 inline-flex items-center gap-1 rounded-full border border-amber-300/25 bg-amber-400/10 px-2 py-0.5">
              <Sparkles size={10} className="text-amber-300" />
              <span className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-amber-200">
                SPL LEADX Help Center
              </span>
            </div>

            <h1 className="text-xl font-black tracking-tight text-white sm:text-3xl">
              How can we <span className="text-green-400">help?</span>
            </h1>
          </div>
        </div>

        <p className="relative z-10 mt-3 max-w-xl text-xs leading-relaxed text-slate-300/85 sm:text-sm">
          Need assistance with your account, tasks or payments? Send us a support
          request and our team will assist you.
        </p>

        <div className="relative z-10 mt-4 flex flex-wrap gap-2.5">
          <div className="flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-bold text-emerald-300">
            <ShieldCheck size={14} />
            Secure Support
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-400/10 px-3 py-1.5 text-[11px] font-bold text-sky-200">
            <Clock size={14} />
            Support Requests
          </div>
        </div>
      </motion.div>

      {/* Ticket Submitted Confirmation */}
      <AnimatePresence>
        {ticketSent && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="flex items-start gap-3 rounded-2xl border border-amber-300/30 bg-amber-400/10 p-4"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div>
              <p className="text-xs font-extrabold text-amber-200 sm:text-sm">
                Request form completed
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Backend connection is pending. Your request has not yet been sent
                to the support team.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Create Support Request Form */}
        <motion.section
          variants={itemFadeUp}
          className="spl-panel rounded-3xl p-4 sm:p-6"
        >
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-white sm:text-base">
                Create Support Request
              </h2>
              <p className="text-[11px] text-slate-400">
                Tell us what you need help with
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-bold text-slate-200">
                Select issue category
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                {supportTopics.map((item) => {
                  const Icon = item.icon;
                  const active = topic === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTopic(item.id)}
                      className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-bold transition ${
                        active
                          ? "border-amber-300/50 bg-amber-400/15 text-amber-200 shadow-[0_0_14px_rgba(245,196,81,0.14)]"
                          : "border-sky-300/15 bg-black/25 text-slate-300 hover:border-emerald-300/30 hover:text-white"
                      }`}
                    >
                      <Icon
                        size={16}
                        className={active ? "text-amber-300" : "text-sky-300"}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-200">
                Subject
              </label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter your issue subject"
                maxLength={100}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-200">
                Describe your issue
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Explain your issue in detail..."
                rows={4}
                maxLength={1500}
                className={`${inputClass} resize-none`}
              />
              <p className="mt-1 text-right text-[11px] text-slate-400">
                {message.length}/1500
              </p>
            </div>

            {error && (
              <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-300">
                {error}
              </p>
            )}

            <motion.button
              whileTap={{ scale: 0.985 }}
              type="submit"
              className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-black"
            >
              Submit Request
              <Send size={16} />
            </motion.button>
          </form>
        </motion.section>

        {/* Live Support Chat + Guidelines */}
        <div className="space-y-5">
          <motion.section
            variants={itemFadeUp}
            className="spl-panel rounded-3xl p-4 sm:p-6"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-400/10 text-sky-300">
                <LifeBuoy className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-white sm:text-base">
                  Live Support Chat
                </h2>
                <p className="text-[11px] text-slate-400">
                  Chat directly with the SPL LEADX team
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-sky-300/15 bg-black/30 p-4 text-center sm:p-5">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-sky-300/25 bg-sky-400/10 text-sky-300">
                <MessageCircle className="h-6 w-6" />
              </div>

              <h3 className="mt-3 text-sm font-extrabold text-white">
                One-to-One Support
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Get help through a private conversation between you and an
                authorised support administrator.
              </p>

              <button
                type="button"
                disabled
                className="mt-4 flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-sky-300/20 bg-sky-400/10 px-4 py-3 text-xs font-bold text-sky-200 opacity-65"
              >
                Chat Coming Soon
                <ChevronRight size={16} />
              </button>
            </div>
          </motion.section>

          <motion.section
            variants={itemFadeUp}
            className="spl-panel rounded-3xl p-4 sm:p-6"
          >
            <h2 className="text-sm font-extrabold text-white sm:text-base">
              Before contacting support
            </h2>

            <div className="mt-3.5 space-y-3">
              {[
                "Never share your password or OTP.",
                "For payment issues, keep your transaction reference ready.",
                "For task issues, keep your campaign details ready.",
              ].map((item, index) => (
                <div key={index} className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <p className="text-xs leading-relaxed text-slate-300">
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </motion.section>
        </div>
      </div>
    </motion.div>
  );
}
