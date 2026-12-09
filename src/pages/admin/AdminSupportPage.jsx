
import { useCallback, useEffect, useState } from "react";
import {
  MessageCircle,
  Send,
  RefreshCw,
  UserRound,
  Clock3,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import supabase, { isSupabaseConfigured } from "../../lib/supabase";

const statusOptions = ["open", "in_progress", "resolved", "closed"];
const priorityOptions = ["low", "normal", "high", "urgent"];

const statusLabel = (status) =>
  ({
    open: "Open",
    in_progress: "In Progress",
    resolved: "Resolved",
    closed: "Closed",
  })[status] || status;

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState([]);
  const [activeTicket, setActiveTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadTickets = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      setError("Supabase is not configured.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData?.user) throw new Error("Admin session not found.");

      setUserId(authData.user.id);

      const { data, error: queryError } = await supabase
        .from("support_tickets")
        .select("*")
        .order("last_message_at", { ascending: false });

      if (queryError) throw queryError;

      setTickets(data || []);

      if (activeTicket) {
        const updatedActive = (data || []).find(
          (ticket) => ticket.id === activeTicket.id
        );

        if (updatedActive) setActiveTicket(updatedActive);
        else {
          setActiveTicket(null);
          setMessages([]);
        }
      }
    } catch (err) {
      setError(err.message || "Unable to load support tickets.");
    } finally {
      setLoading(false);
    }
  }, [activeTicket]);

  const loadMessages = useCallback(async (ticketId) => {
    if (!supabase) return;

    setMessagesLoading(true);
    setError("");

    try {
      const { data, error: queryError } = await supabase
        .from("support_messages")
        .select("*")
        .eq("ticket_id", ticketId)
        .order("created_at", { ascending: true });

      if (queryError) throw queryError;

      setMessages(data || []);
    } catch (err) {
      setError(err.message || "Unable to load conversation.");
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, []);

  const openTicket = async (ticket) => {
    setActiveTicket(ticket);
    setMessages([]);
    await loadMessages(ticket.id);
  };

  const updateTicket = async (field, value) => {
    if (!activeTicket || !supabase) return;

    setUpdating(true);
    setError("");
    setNotice("");

    try {
      const { error: updateError } = await supabase
        .from("support_tickets")
        .update({
          [field]: value,
          assigned_admin: userId,
        })
        .eq("id", activeTicket.id);

      if (updateError) throw updateError;

      setActiveTicket((previous) => ({
        ...previous,
        [field]: value,
        assigned_admin: userId,
      }));

      setTickets((previous) =>
        previous.map((ticket) =>
          ticket.id === activeTicket.id
            ? {
                ...ticket,
                [field]: value,
                assigned_admin: userId,
              }
            : ticket
        )
      );

      setNotice("Ticket updated successfully.");
    } catch (err) {
      setError(err.message || "Ticket update failed.");
    } finally {
      setUpdating(false);
    }
  };

  const sendReply = async (event) => {
    event.preventDefault();

    const cleanMessage = message.trim();

    if (!cleanMessage || !activeTicket || !userId || !supabase) return;

    if (["resolved", "closed"].includes(activeTicket.status)) {
      setError("Reopen this ticket before sending a reply.");
      return;
    }

    setSending(true);
    setError("");
    setNotice("");

    try {
      const { error: insertError } = await supabase
        .from("support_messages")
        .insert({
          ticket_id: activeTicket.id,
          sender_id: userId,
          message: cleanMessage,
        });

      if (insertError) throw insertError;

      setMessage("");
      await loadMessages(activeTicket.id);
      await loadTickets();

      setNotice("Reply sent successfully.");
    } catch (err) {
      setError(err.message || "Unable to send reply.");
    } finally {
      setSending(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white">
            Support Center
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Manage private conversations and user support requests.
          </p>
        </div>

        <button
          onClick={loadTickets}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total Tickets",
            value: tickets.length,
            icon: MessageCircle,
          },
          {
            label: "Open Tickets",
            value: tickets.filter((t) => t.status === "open").length,
            icon: Clock3,
          },
          {
            label: "Resolved",
            value: tickets.filter((t) => t.status === "resolved").length,
            icon: CheckCircle2,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-400">
                  {item.label}
                </p>
                <Icon size={19} className="text-yellow-300" />
              </div>
              <p className="mt-4 text-3xl font-black text-white">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      <div className="grid min-h-[600px] grid-cols-1 gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
          <div className="border-b border-white/10 p-4">
            <h3 className="font-bold text-white">All Support Tickets</h3>
            <p className="mt-1 text-xs text-slate-500">
              Select a ticket to open its conversation.
            </p>
          </div>

          <div className="max-h-[650px] space-y-2 overflow-y-auto p-3">
            {loading ? (
              <div className="flex justify-center py-10 text-slate-400">
                <Loader2 className="animate-spin" />
              </div>
            ) : tickets.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No support tickets found.
              </p>
            ) : (
              tickets.map((ticket) => (
                <button
                  key={ticket.id}
                  onClick={() => openTicket(ticket)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    activeTicket?.id === ticket.id
                      ? "border-yellow-400/30 bg-yellow-400/10"
                      : "border-white/5 bg-white/[0.02] hover:bg-white/[0.05]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="break-all text-sm font-bold text-white">
                      {ticket.subject}
                    </p>
                    <span className="shrink-0 rounded-full bg-white/10 px-2 py-1 text-[9px] text-slate-300">
                      {statusLabel(ticket.status)}
                    </span>
                  </div>

                  <p className="mt-2 text-[11px] text-slate-400">
                    {ticket.category} · {ticket.priority} priority
                  </p>

                  <p className="mt-2 break-all text-[10px] text-slate-500">
                    User: {ticket.created_by}
                  </p>

                  <p className="mt-2 text-[10px] text-slate-500">
                    {formatDate(ticket.last_message_at)}
                  </p>
                </button>
              ))
            )}
          </div>
        </section>

        <section className="flex min-h-[600px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
          {!activeTicket ? (
            <div className="flex flex-1 flex-col items-center justify-center px-5 text-center">
              <div className="rounded-2xl border border-yellow-400/20 bg-yellow-400/10 p-5 text-yellow-300">
                <MessageCircle size={30} />
              </div>
              <h3 className="mt-4 font-bold text-white">
                Select a Support Ticket
              </h3>
              <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">
                Choose a user ticket from the left panel to view messages and respond.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-4 border-b border-white/10 p-4 sm:p-5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-yellow-300">
                    Ticket Conversation
                  </p>
                  <h3 className="mt-1 break-words text-lg font-bold text-white">
                    {activeTicket.subject}
                  </h3>
                  <p className="mt-1 break-all text-[10px] text-slate-500">
                    Ticket ID: {activeTicket.id}
                  </p>
                  <p className="mt-1 break-all text-[10px] text-slate-500">
                    User ID: {activeTicket.created_by}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="text-xs text-slate-400">
                    Ticket Status
                    <select
                      value={activeTicket.status}
                      disabled={updating}
                      onChange={(e) =>
                        updateTicket("status", e.target.value)
                      }
                      className="mt-2 w-full rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-sm text-white outline-none"
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>
                          {statusLabel(status)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs text-slate-400">
                    Priority
                    <select
                      value={activeTicket.priority}
                      disabled={updating}
                      onChange={(e) =>
                        updateTicket("priority", e.target.value)
                      }
                      className="mt-2 w-full rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-sm text-white outline-none"
                    >
                      {priorityOptions.map((priority) => (
                        <option key={priority} value={priority}>
                          {priority.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                {messagesLoading ? (
                  <div className="flex justify-center py-10 text-slate-400">
                    <Loader2 className="animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    No messages in this conversation.
                  </p>
                ) : (
                  messages.map((item) => {
                    const isAdmin = item.sender_id === userId;

                    return (
                      <div
                        key={item.id}
                        className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[90%] rounded-2xl border p-4 sm:max-w-[80%] ${
                            isAdmin
                              ? "border-yellow-400/20 bg-yellow-400/10"
                              : "border-white/10 bg-white/[0.05]"
                          }`}
                        >
                          <div className="mb-2 flex items-center gap-2">
                            <UserRound
                              size={13}
                              className={isAdmin ? "text-yellow-300" : "text-blue-300"}
                            />
                            <span className="text-[10px] font-bold text-slate-300">
                              {isAdmin ? "Admin Support" : "User"}
                            </span>
                          </div>

                          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">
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

              <form
                onSubmit={sendReply}
                className="border-t border-white/10 p-4 sm:p-5"
              >
                {["resolved", "closed"].includes(activeTicket.status) ? (
                  <p className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-xs text-amber-200">
                    This ticket is {activeTicket.status}. Change its status to Open or In Progress to reply.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      maxLength={5000}
                      rows={3}
                      placeholder="Write your reply to the user..."
                      className="min-h-[85px] flex-1 resize-y rounded-xl border border-white/10 bg-[#0b1220] p-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-yellow-400/30"
                    />

                    <button
                      type="submit"
                      disabled={sending || !message.trim()}
                      className="inline-flex items-center justify-center gap-2 self-stretch rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-5 py-3 text-sm font-extrabold text-black disabled:cursor-not-allowed disabled:opacity-50 sm:self-end"
                    >
                      {sending ? (
                        <Loader2 size={17} className="animate-spin" />
                      ) : (
                        <Send size={17} />
                      )}
                      Send Reply
                    </button>
                  </div>
                )}
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
