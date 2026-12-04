
import React, { useState } from "react";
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
} from "lucide-react";

const supportTopics = [
  { id: "account", label: "Account & Login", icon: UserRound },
  { id: "wallet", label: "Wallet & Withdrawal", icon: Wallet },
  { id: "task", label: "Task & Lead", icon: FileText },
  { id: "other", label: "Other Issue", icon: HelpCircle },
];

export default function SupportPage() {
  const [topic, setTopic] = useState("account");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [ticketSent, setTicketSent] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!subject.trim() || !message.trim()) {
      alert("Please enter subject and message.");
      return;
    }

    // Backend ticket submission will be connected with Supabase later.
    setTicketSent(true);
    setSubject("");
    setMessage("");
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-10 text-white">
      <div className="relative overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-[#142b4d] via-[#101d35] to-[#101323] p-6 sm:p-8">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-300/20 bg-blue-400/10">
            <Headset className="h-7 w-7 text-blue-300" />
          </div>

          <div>
            <p className="text-sm text-blue-200">SPL LEADX Help Center</p>
            <h1 className="text-2xl font-bold sm:text-3xl">
              How can we help?
            </h1>
          </div>
        </div>

        <p className="relative z-10 mt-4 max-w-xl text-sm leading-6 text-slate-300">
          Need assistance with your account, tasks or payments?
          Send us a support request and our team will assist you.
        </p>

        <div className="relative z-10 mt-6 flex flex-wrap gap-3">
          <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-300">
            <ShieldCheck size={15} />
            Secure Support
          </div>
          <div className="flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-2 text-xs text-blue-200">
            <Clock size={15} />
            Support Requests
          </div>
        </div>
      </div>

      {ticketSent && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div>
            <p className="font-semibold text-amber-200">
              Request form completed
            </p>
            <p className="mt-1 text-sm text-slate-300">
              Backend connection is pending. Your request has not yet been
              sent to the support team.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-amber-400/10 p-3">
              <MessageCircle className="h-5 w-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-bold">Create Support Request</h2>
              <p className="text-xs text-slate-400">
                Tell us what you need help with
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-3 block text-sm font-medium text-slate-300">
                Select issue category
              </label>

              <div className="grid grid-cols-2 gap-3">
                {supportTopics.map((item) => {
                  const Icon = item.icon;
                  const active = topic === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTopic(item.id)}
                      className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs transition-all duration-300 ${
                        active
                          ? "border-amber-400/50 bg-amber-400/10 text-amber-200"
                          : "border-white/10 bg-white/[0.025] text-slate-300 hover:border-white/20"
                      }`}
                    >
                      <Icon size={17} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Subject
              </label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter your issue subject"
                maxLength={100}
                className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none transition focus:border-amber-400/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Describe your issue
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Explain your issue in detail..."
                rows={5}
                maxLength={1500}
                className="w-full resize-none rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none transition focus:border-amber-400/50"
              />
              <p className="mt-1 text-right text-xs text-slate-500">
                {message.length}/1500
              </p>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-3.5 font-bold text-slate-950 shadow-lg shadow-amber-500/10 transition hover:brightness-110"
            >
              Submit Request
              <Send size={17} />
            </button>
          </form>
        </section>

        <div className="space-y-5">
          <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-400/10 p-3">
                <LifeBuoy className="h-5 w-5 text-blue-300" />
              </div>
              <div>
                <h2 className="font-bold">Live Support Chat</h2>
                <p className="text-xs text-slate-400">
                  Chat directly with the SPL LEADX team
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-[#0b1220] p-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-400/10">
                <MessageCircle className="h-7 w-7 text-blue-300" />
              </div>

              <h3 className="mt-4 font-semibold">One-to-One Support</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Get help through a private conversation between you and
                an authorised support administrator.
              </p>

              <button
                type="button"
                disabled
                className="mt-5 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-blue-400/20 bg-blue-400/10 px-4 py-3 text-sm font-semibold text-blue-200 opacity-70"
              >
                Chat Coming Soon
                <ChevronRight size={17} />
              </button>
            </div>
          </section>

          <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:p-6">
            <h2 className="font-bold">Before contacting support</h2>

            <div className="mt-4 space-y-4">
              {[
                "Never share your password or OTP.",
                "For payment issues, keep your transaction reference ready.",
                "For task issues, keep your campaign details ready.",
              ].map((item, index) => (
                <div key={index} className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <p className="text-sm leading-5 text-slate-300">{item}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
