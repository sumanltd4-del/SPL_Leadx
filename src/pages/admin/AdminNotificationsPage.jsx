
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Send,
  RefreshCw,
  Users,
  User,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Megaphone,
  History,
} from "lucide-react";

import supabase, { isSupabaseConfigured } from "../../lib/supabase";
import ResendIntegrationCard from "../../components/admin/ResendIntegrationCard";

const notificationTypes = [
  "general",
  "announcement",
  "offer",
  "event",
  "success",
  "warning",
  "system",
];

const initialForm = {
  title: "",
  message: "",
  type: "general",
  audience: "all",
  userId: "",
  actionUrl: "",
};

export default function AdminNotificationsPage() {
  const [form, setForm] = useState(initialForm);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [pushSummary,setPushSummary]=useState(null);

  const loadNotifications = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      setError("Supabase is not configured.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: queryError } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (queryError) throw queryError;

      setNotifications(data || []);
      const {data:summary,error:summaryError}=await supabase.rpc("spl_push_admin_summary");
      setPushSummary(summaryError?null:summary);
    } catch (err) {
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const sendNotification = async (event) => {
    event.preventDefault();

    if (!supabase || sending) return;

    const title = form.title.trim();
    const message = form.message.trim();

    if (!title || !message) {
      setError("Title and message are required.");
      return;
    }

    if (form.audience === "single") {
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      if (!uuidPattern.test(form.userId.trim())) {
        setError("Please enter a valid User UUID.");
        return;
      }
    }

    setSending(true);
    setError("");
    setNotice("");

    try {
      let userIds = [];

      if (form.audience === "all") {
        const { data: users, error: usersError } = await supabase
          .from("profiles")
          .select("id")
          .eq("account_status", "active");

        if (usersError) throw usersError;

        userIds = (users || []).map((user) => user.id);
      } else {
        userIds = [form.userId.trim()];
      }

      if (userIds.length === 0) {
        throw new Error("No eligible users found.");
      }

      let sentCount = 0;

      // Insert in batches to avoid oversized requests.
      for (let i = 0; i < userIds.length; i += 300) {
        const batch = userIds.slice(i, i + 300);

        const rows = batch.map((userId) => ({
          user_id: userId,
          title,
          message,
          type: form.type,
          is_read: false,
          action_url: form.actionUrl.trim() || null,
        }));

        const { error: insertError } = await supabase
          .from("notifications")
          .insert(rows);

        if (insertError) throw insertError;

        sentCount += batch.length;
      }

      setNotice(
        `Added to ${sentCount} inbox(es). Mobile push requires an enabled device and active delivery service.`
      );
      setForm(initialForm);
      await loadNotifications();
    } catch (err) {
      setError(err.message || "Unable to send notification.");
    } finally {
      setSending(false);
    }
  };

  const filteredNotifications = notifications.filter((item) => {
    const matchesSearch =
      item.title?.toLowerCase().includes(search.toLowerCase()) ||
      item.message?.toLowerCase().includes(search.toLowerCase()) ||
      item.user_id?.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" || item.type === filter;

    return matchesSearch && matchesFilter;
  });

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white">
            Notification Center
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Create and manage platform announcements and user notifications.
          </p>
        </div>

        <button
          onClick={loadNotifications}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <section className="rounded-2xl border border-emerald-300/20 bg-gradient-to-br from-[#0d302c] via-[#0b1b2a] to-[#080f1b] p-5">
        <div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300"><Bell size={23}/></div><div><h3 className="font-black text-white">Mobile notification templates</h3><p className="text-xs text-slate-300">Privacy-safe previews · actual details are in the member inbox</p></div></div>
        <div className="mt-4 flex flex-wrap items-center gap-2"><span className={"rounded-full px-3 py-1 text-xs font-bold "+(pushSummary?.delivery_enabled?"bg-emerald-400/10 text-emerald-300":"bg-amber-400/10 text-amber-300")}>{pushSummary?.delivery_enabled?"Delivery active":"Delivery not active"}</span>{pushSummary&&<span className="text-xs text-slate-300">{pushSummary.registered_devices} devices · {pushSummary.queued} queued · {pushSummary.sent_24h} accepted (24h) · {pushSummary.failed_24h} failed (24h)</span>}</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">{[["Lead reviewed","Your lead status has changed. Open SPL LEADX to view details."],["Withdrawal update","Your withdrawal has an update. Open SPL LEADX for the latest status."],["New offer or event","A new opportunity is available. Open SPL LEADX to explore."]].map(([title,body])=><div key={title} className="rounded-xl border border-white/10 bg-[#071421] p-3"><p className="mb-1 text-[10px] font-bold tracking-wider text-emerald-300">SPL LEADX</p><p className="text-sm font-black text-white">{title}</p><p className="mt-1 text-xs leading-5 text-slate-400">{body}</p></div>)}</div>
        <p className="mt-3 text-xs leading-5 text-slate-400">Offers and events are optional on each device. Transactional notices stay in the member inbox even if mobile notifications are disabled.</p>
      </section>
      <ResendIntegrationCard />

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "Recent Notifications",
            value: notifications.length,
            icon: Bell,
          },
          {
            label: "Unread Notifications",
            value: unreadCount,
            icon: Megaphone,
          },
          {
            label: "Notification Types",
            value: notificationTypes.length,
            icon: History,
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

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Create Notification */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl border border-yellow-400/20 bg-yellow-400/10 p-3 text-yellow-300">
            <Send size={20} />
          </div>
          <div>
            <h3 className="font-bold text-white">
              Create Notification
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Send an announcement to your platform users.
            </p>
          </div>
        </div>

        <form onSubmit={sendNotification} className="space-y-5">
          {/* Audience */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
              Select Audience
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => updateForm("audience", "all")}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                  form.audience === "all"
                    ? "border-yellow-400/40 bg-yellow-400/10"
                    : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <Users className="text-yellow-300" size={20} />
                <div>
                  <p className="text-sm font-bold text-white">
                    All Active Users
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Broadcast to active accounts.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => updateForm("audience", "single")}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                  form.audience === "single"
                    ? "border-yellow-400/40 bg-yellow-400/10"
                    : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <User className="text-yellow-300" size={20} />
                <div>
                  <p className="text-sm font-bold text-white">
                    Specific User
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Send to one user by UUID.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {form.audience === "single" && (
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-300">
                User UUID
              </label>
              <input
                value={form.userId}
                onChange={(e) =>
                  updateForm("userId", e.target.value)
                }
                placeholder="Enter user's UUID"
                className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-yellow-400/40"
                required
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-300">
                Notification Title
              </label>
              <input
                value={form.title}
                onChange={(e) =>
                  updateForm("title", e.target.value)
                }
                maxLength={150}
                placeholder="Enter notification title"
                className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-yellow-400/40"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-300">
                Notification Type
              </label>
              <select
                value={form.type}
                onChange={(e) =>
                  updateForm("type", e.target.value)
                }
                className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none"
              >
                {notificationTypes.map((type) => (
                  <option key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
              Message
            </label>
            <textarea
              value={form.message}
              onChange={(e) =>
                updateForm("message", e.target.value)
              }
              rows={4}
              maxLength={3000}
              placeholder="Write your announcement or notification..."
              className="w-full resize-y rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-yellow-400/40"
              required
            />
            <p className="mt-1 text-right text-[10px] text-slate-500">
              {form.message.length}/3000
            </p>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
              Action URL (Optional)
            </label>
            <input
              type="url"
              value={form.actionUrl}
              onChange={(e) =>
                updateForm("actionUrl", e.target.value)
              }
              placeholder="https://example.com/page"
              className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-yellow-400/40"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-5 py-3.5 text-sm font-extrabold text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {sending ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Send size={17} />
            )}
            {sending ? "Sending..." : "Send Notification"}
          </button>
        </form>
      </section>

      {/* Notification History */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
          <div>
            <h3 className="font-bold text-white">
              Notification History
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Latest 100 notification records.
            </p>
          </div>
          <History size={20} className="text-yellow-300" />
        </div>

        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-[1fr_190px]">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, message or user UUID..."
              className="w-full rounded-xl border border-white/10 bg-[#0b1220] py-3 pl-10 pr-3 text-xs text-white outline-none"
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0b1220] px-3 py-3 text-xs text-white outline-none"
          >
            <option value="all">All Types</option>
            {notificationTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex justify-center py-12 text-slate-400">
              <Loader2 className="animate-spin" />
            </div>
          ) : filteredNotifications.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No notifications found.
            </p>
          ) : (
            <table className="w-full min-w-[700px] text-left">
              <thead>
                <tr className="border-y border-white/10 bg-white/[0.02] text-[10px] uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Notification</th>
                  <th className="px-5 py-3">User UUID</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>

              <tbody>
                {filteredNotifications.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-white/5 hover:bg-white/[0.02]"
                  >
                    <td className="max-w-[300px] px-5 py-4">
                      <p className="text-sm font-bold text-white">
                        {item.title}
                      </p>
                      <p className="mt-1 break-words text-xs text-slate-500">
                        {item.message}
                      </p>
                    </td>

                    <td className="max-w-[180px] break-all px-5 py-4 text-[10px] text-slate-400">
                      {item.user_id}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] text-slate-300">
                        {item.type}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] ${
                          item.is_read
                            ? "bg-emerald-500/10 text-emerald-300"
                            : "bg-yellow-500/10 text-yellow-300"
                        }`}
                      >
                        {item.is_read ? "Read" : "Unread"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-[10px] text-slate-400">
                      {formatDate(item.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="border-t border-white/10 px-5 py-3 text-[10px] text-slate-500">
          Showing {filteredNotifications.length} of{" "}
          {notifications.length} loaded records.
        </div>
      </section>
    </div>
  );
}

