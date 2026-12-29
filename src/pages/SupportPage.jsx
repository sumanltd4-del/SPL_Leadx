
import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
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
  RefreshCw,
  ArrowLeft,
  Ticket,
  AlertCircle,
} from "lucide-react";

import supabase, { isSupabaseConfigured } from "../lib/supabase";

const supportTopics = [
  { id: "account", label: "Account & Login", icon: UserRound },
  { id: "wallet", label: "Wallet & Withdrawal", icon: Wallet },
  { id: "task", label: "Task & Lead", icon: FileText },
  { id: "other", label: "Other Issue", icon: HelpCircle },
];

const containerStagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
};

const inputClass =
  "w-full rounded-xl border border-sky-300/15 bg-black/35 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-300/45";

const statusLabels = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

const statusStyles = {
  open: "border-sky-300/25 bg-sky-400/10 text-sky-300",
  in_progress: "border-amber-300/25 bg-amber-400/10 text-amber-300",
  resolved: "border-emerald-300/25 bg-emerald-400/10 text-emerald-300",
  closed: "border-slate-300/20 bg-slate-400/10 text-slate-300",
};

function formatDate(value) {
  if (!value) return "";

  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function SupportPage() {
  const {state,pathname}=useLocation();
  const navigate=useNavigate();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [topic, setTopic] = useState("account");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState("");

  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadTickets = useCallback(async (userId) => {
    if (!supabase || !userId) return;

    setLoadingTickets(true);

    const { data, error: queryError } = await supabase
      .from("support_tickets")
      .select(
        "id, category, subject, status, priority, last_message_at, created_at"
      )
      .eq("created_by", userId)
      .order("last_message_at", { ascending: false });

    setLoadingTickets(false);

    if (queryError) {
      setError(queryError.message);
      return;
    }

    setTickets(data || []);
  }, []);

  const loadMessages = useCallback(async (ticketId) => {
    if (!supabase || !ticketId) return;

    setLoadingMessages(true);

    const { data, error: queryError } = await supabase
      .from("support_messages")
      .select("id, ticket_id, sender_id, message, created_at")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true });

    setLoadingMessages(false);

    if (queryError) {
      setError(queryError.message);
      return;
    }

    setMessages(data || []);
  }, []);

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      if (!isSupabaseConfigured || !supabase) {
        setError("Supabase is not configured. Please contact support.");
        setAuthLoading(false);
        return;
      }

      const { data, error: authError } = await supabase.auth.getUser();

      if (!mounted) return;

      if (authError || !data?.user) {
        setError("Please sign in to access Support Center.");
        setAuthLoading(false);
        return;
      }

      setUser(data.user);
      setAuthLoading(false);

      await loadTickets(data.user.id);
    };

    initialize();

    return () => {
      mounted = false;
    };
  }, [loadTickets]);

  useEffect(()=>{
    const id=state?.disputeId;
    if(!user?.id || !id || !supabase) return;
    let active=true;
    async function prepare(){
      try {
        const {data,error}=await supabase.rpc("spl_wallet_transaction_detail",{p_id:id});
        if(!active) return;
        const status=data?.source?.state || data?.status;
        if(error || data?.id!==id || !["failed","rejected"].includes(status)) throw Error();
        const title="Wallet dispute · "+id;
        const existing=tickets.find(t=>t.subject===title && ["open","in_progress"].includes(t.status));
        if(existing){
          setSelectedTicket(existing);
          setSuccess("You already have an open ticket for this transaction.");
          loadMessages(existing.id);
        } else {
          setTopic("wallet");
          setSubject(title);
          setMessage("Please review my "+status+" wallet transaction.\nTransaction ID: "+id+"\n\nIssue: ");
        }
      } catch {if(active) setError("Unable to verify the disputed transaction. Please reopen it from your wallet.");}
      finally {if(active) navigate(pathname,{replace:true,state:null});}
    }
    if(!loadingTickets) prepare();
    return ()=>{active=false;};
  },[user?.id,state,pathname,navigate,loadingTickets,tickets,loadMessages]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!user || !supabase) {
      setError("Please sign in before submitting a support request.");
      return;
    }

    if(subject.startsWith("Wallet dispute · ") && message.trim().endsWith("Issue:")){setError("Describe what went wrong before sending.");return;}
    if (subject.trim().length < 3 || !message.trim()) {
      setError("Enter a subject of at least 3 characters and your message.");
      return;
    }

    setSubmitting(true);

    try {
      const { data: ticket, error: ticketError } = await supabase
        .from("support_tickets")
        .insert({
          created_by: user.id,
          category: topic,
          subject: subject.trim(),
        })
        .select("id, category, subject, status, priority, last_message_at, created_at")
        .single();

      if (ticketError) throw ticketError;

      const { error: messageError } = await supabase
        .from("support_messages")
        .insert({
          ticket_id: ticket.id,
          sender_id: user.id,
          message: message.trim(),
        });

      if (messageError) {
        await loadTickets(user.id);
        setError(
          "Ticket created, but the first message could not be sent. Open the ticket and try again."
        );
        return;
      }

      setSubject("");
      setMessage("");
      setTopic("account");

      setSelectedTicket(ticket);
      await Promise.all([
        loadTickets(user.id),
        loadMessages(ticket.id),
      ]);

      setSuccess("Your support request has been submitted successfully.");
    } catch (err) {
      setError(err.message || "Unable to submit your support request.");
    } finally {
      setSubmitting(false);
    }
  };

  const openTicket = async (ticket) => {
    setError("");
    setSuccess("");
    setSelectedTicket(ticket);
    setMessages([]);
    await loadMessages(ticket.id);
  };

  const handleReply = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!user || !supabase || !selectedTicket) return;

    if (!reply.trim()) {
      setError("Please enter a message.");
      return;
    }

    if (["resolved", "closed"].includes(selectedTicket.status)) {
      setError("This ticket is closed for replies.");
      return;
    }

    setSendingReply(true);

    try {
      const { error: insertError } = await supabase
        .from("support_messages")
        .insert({
          ticket_id: selectedTicket.id,
          sender_id: user.id,
          message: reply.trim(),
        });

      if (insertError) throw insertError;

      setReply("");
      await Promise.all([
        loadMessages(selectedTicket.id),
        loadTickets(user.id),
      ]);

      setSuccess("Message sent successfully.");
    } catch (err) {
      setError(err.message || "Unable to send message.");
    } finally {
      setSendingReply(false);
    }
  };

  const refreshSupport = async () => {
    if (!user) return;

    setError("");
    await loadTickets(user.id);

    if (selectedTicket) {
      await loadMessages(selectedTicket.id);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-300">
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
        Loading Support Center...
      </div>
    );
  }

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-5xl space-y-5 pb-20 text-white"
    >
      {/* Hero */}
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

            <h1 className="text-xl font-black tracking-tight sm:text-3xl">
              How can we <span className="text-green-400">help?</span>
            </h1>
          </div>
        </div>

        <p className="relative z-10 mt-3 max-w-xl text-xs leading-relaxed text-slate-300/85 sm:text-sm">
          Send a private support request and communicate directly with our
          authorised support team.
        </p>

        <div className="relative z-10 mt-4 flex flex-wrap gap-2.5">
          <div className="flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-bold text-emerald-300">
            <ShieldCheck size={14} />
            Private Support
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-400/10 px-3 py-1.5 text-[11px] font-bold text-sky-200">
            <Ticket size={14} />
            Ticket Tracking
          </div>
        </div>
      </motion.div>

      {/* Notifications */}
      <AnimatePresence>
        {(error || success) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`flex items-start gap-3 rounded-2xl border p-4 ${
              error
                ? "border-red-400/30 bg-red-400/10"
                : "border-emerald-400/30 bg-emerald-400/10"
            }`}
          >
            {error ? (
              <AlertCircle className="h-5 w-5 shrink-0 text-red-300" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
            )}

            <p className={`text-xs leading-relaxed ${
              error ? "text-red-200" : "text-emerald-200"
            }`}>
              {error || success}
            </p>

            <button
              type="button"
              onClick={() => {
                setError("");
                setSuccess("");
              }}
              className="ml-auto text-xs text-slate-400"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {!user ? (
        <div className="spl-panel rounded-3xl p-6 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-amber-300" />
          <h2 className="mt-3 font-bold">Login Required</h2>
          <p className="mt-2 text-xs text-slate-400">
            Please sign in to create or view your support requests.
          </p>
        </div>
      ) : (
        <>
          {/* Ticket conversation */}
          {selectedTicket && (
            <motion.section
              variants={itemFadeUp}
              className="spl-panel rounded-3xl p-4 sm:p-6"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTicket(null);
                      setMessages([]);
                      setError("");
                      setSuccess("");
                    }}
                    className="rounded-xl border border-sky-300/20 bg-black/30 p-2 text-sky-200"
                    aria-label="Back to support tickets"
                  >
                    <ArrowLeft size={18} />
                  </button>

                  <div>
                    <h2 className="text-sm font-extrabold">
                      Support Conversation
                    </h2>
                    <p className="text-[10px] text-slate-400">
                      Ticket #{selectedTicket.id.slice(0, 8)}
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full border px-3 py-1 text-[10px] font-bold ${
                    statusStyles[selectedTicket.status] || statusStyles.open
                  }`}
                >
                  {statusLabels[selectedTicket.status] || selectedTicket.status}
                </span>
              </div>

              <div className="mb-4 rounded-xl border border-sky-300/15 bg-black/25 p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-500">
                  Subject
                </p>
                <p className="mt-1 text-sm font-bold">
                  {selectedTicket.subject}
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  Created {formatDate(selectedTicket.created_at)}
                </p>
              </div>

              <div className="max-h-[430px] min-h-[180px] space-y-3 overflow-y-auto rounded-2xl border border-sky-300/10 bg-black/20 p-3">
                {loadingMessages ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    Loading conversation...
                  </p>
                ) : messages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    No messages yet.
                  </p>
                ) : (
                  messages.map((item) => {
                    const ownMessage = item.sender_id === user.id;

                    return (
                      <div
                        key={item.id}
                        className={`flex ${
                          ownMessage ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl border p-3 ${
                            ownMessage
                              ? "border-emerald-300/20 bg-emerald-400/10"
                              : "border-sky-300/20 bg-sky-400/10"
                          }`}
                        >
                          <p className="mb-1 text-[10px] font-bold text-slate-300">
                            {ownMessage ? "You" : "SPL LEADX Support"}
                          </p>
                          <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-white">
                            {item.message}
                          </p>
                          <p className="mt-2 text-right text-[9px] text-slate-500">
                            {formatDate(item.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {["resolved", "closed"].includes(selectedTicket.status) ? (
                <p className="mt-4 rounded-xl border border-slate-300/15 bg-slate-400/5 p-3 text-center text-xs text-slate-400">
                  This ticket is {selectedTicket.status}. Replies are disabled.
                </p>
              ) : (
                <form onSubmit={handleReply} className="mt-4 space-y-2">
                  <textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    rows={3}
                    maxLength={5000}
                    placeholder="Write your reply..."
                    className={`${inputClass} resize-none`}
                  />

                  <button
                    type="submit"
                    disabled={sendingReply || !reply.trim()}
                    className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sendingReply ? "Sending..." : "Send Message"}
                    <Send size={16} />
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={refreshSupport}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-sky-300/15 bg-black/20 py-2.5 text-xs font-bold text-sky-200"
              >
                <RefreshCw size={14} />
                Refresh Conversation
              </button>
            </motion.section>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Create ticket */}
            {!selectedTicket && (
              <motion.section
                variants={itemFadeUp}
                className="spl-panel rounded-3xl p-4 sm:p-6"
              >
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold sm:text-base">
                      Create Support Request
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Tell us what you need help with
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {subject.startsWith("Wallet dispute · ") && <p className="rounded-xl bg-sky-400/10 p-3 text-sm text-sky-200">Describe the issue before sending. Never include PINs, OTPs or full bank details.</p>}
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
                                ? "border-amber-300/50 bg-amber-400/15 text-amber-200"
                                : "border-sky-300/15 bg-black/25 text-slate-300"
                            }`}
                          >
                            <Icon size={16} />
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
                      minLength={3}
                      required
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
                      maxLength={5000}
                      required
                      className={`${inputClass} resize-none`}
                    />
                    <p className="mt-1 text-right text-[11px] text-slate-400">
                      {message.length}/5000
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-black disabled:opacity-50"
                  >
                    {submitting ? "Submitting..." : "Submit Request"}
                    <Send size={16} />
                  </button>
                </form>
              </motion.section>
            )}

            {/* My tickets */}
            <motion.section
              variants={itemFadeUp}
              className="spl-panel rounded-3xl p-4 sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-400/10 text-sky-300">
                    <LifeBuoy className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold sm:text-base">
                      My Support Tickets
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Your private conversations
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={refreshSupport}
                  disabled={loadingTickets}
                  className="rounded-xl border border-sky-300/20 bg-black/25 p-2 text-sky-200 disabled:opacity-50"
                  aria-label="Refresh tickets"
                >
                  <RefreshCw
                    size={16}
                    className={loadingTickets ? "animate-spin" : ""}
                  />
                </button>
              </div>

              {loadingTickets ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  Loading your tickets...
                </p>
              ) : tickets.length === 0 ? (
                <div className="rounded-2xl border border-sky-300/15 bg-black/25 p-6 text-center">
                  <Ticket className="mx-auto h-9 w-9 text-slate-500" />
                  <p className="mt-3 text-sm font-bold text-slate-200">
                    No support tickets yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Your submitted requests will appear here.
                  </p>
                </div>
              ) : (
                <div className="max-h-[420px] space-y-2 overflow-y-auto">
                  {tickets.map((ticket) => (
                    <button
                      type="button"
                      key={ticket.id}
                      onClick={() => openTicket(ticket)}
                      className="flex w-full items-center gap-3 rounded-2xl border border-sky-300/15 bg-black/25 p-3 text-left transition hover:border-emerald-300/30"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-400/10 text-sky-300">
                        <MessageCircle size={18} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-white">
                          {ticket.subject}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {ticket.category} • {formatDate(ticket.last_message_at)}
                        </p>
                        <span
                          className={`mt-2 inline-flex rounded-full border px-2 py-0.5 text-[9px] font-bold ${
                            statusStyles[ticket.status] || statusStyles.open
                          }`}
                        >
                          {statusLabels[ticket.status] || ticket.status}
                        </span>
                      </div>

                      <ChevronRight
                        size={17}
                        className="shrink-0 text-slate-500"
                      />
                    </button>
                  ))}
                </div>
              )}
            </motion.section>
          </div>

          {/* Guidelines */}
          <motion.section
            variants={itemFadeUp}
            className="spl-panel rounded-3xl p-4 sm:p-6"
          >
            <h2 className="text-sm font-extrabold sm:text-base">
              Before contacting support
            </h2>

            <div className="mt-3.5 grid gap-3 sm:grid-cols-3">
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
        </>
      )}
    </motion.div>
  );
}
