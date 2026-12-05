import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Wallet,
  BriefcaseBusiness,
  ShieldCheck,
  Gift,
  CheckCheck,
  Trash2,
  Inbox,
  Sparkles,
} from "lucide-react";

const initialNotifications = [
  {
    id: 1,
    title: "Welcome to SPL LEADX",
    message: "Your account notification centre is ready.",
    category: "account",
    time: "Welcome",
    read: false,
  },
  {
    id: 2,
    title: "Campaign updates",
    message: "Updates about your submitted leads will appear here.",
    category: "campaign",
    time: "Updates",
    read: false,
  },
  {
    id: 3,
    title: "Wallet updates",
    message: "Approved rewards and withdrawal updates will appear here.",
    category: "wallet",
    time: "Updates",
    read: false,
  },
];

const filters = ["All", "Unread", "Account", "Campaign", "Wallet"];

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
  },
};

function getCategoryMeta(category) {
  switch (category) {
    case "wallet":
      return {
        icon: Wallet,
        box: "border-emerald-300/25 bg-emerald-400/15 text-emerald-300",
      };
    case "campaign":
      return {
        icon: BriefcaseBusiness,
        box: "border-sky-300/25 bg-sky-400/15 text-sky-300",
      };
    case "reward":
      return {
        icon: Gift,
        box: "border-amber-300/25 bg-amber-400/15 text-amber-300",
      };
    case "account":
      return {
        icon: ShieldCheck,
        box: "border-amber-300/25 bg-amber-400/15 text-amber-300",
      };
    default:
      return {
        icon: Bell,
        box: "border-sky-300/25 bg-sky-400/15 text-sky-300",
      };
  }
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = React.useState(initialNotifications);
  const [activeFilter, setActiveFilter] = React.useState("All");

  const unreadCount = notifications.filter((item) => !item.read).length;

  const filteredNotifications = notifications.filter((item) => {
    if (activeFilter === "Unread") return !item.read;
    if (activeFilter === "Account") return item.category === "account";
    if (activeFilter === "Campaign") return item.category === "campaign";
    if (activeFilter === "Wallet") return item.category === "wallet";
    return true;
  });

  const markAllRead = () => {
    setNotifications((previous) =>
      previous.map((item) => ({ ...item, read: true }))
    );
  };

  const markRead = (id) => {
    setNotifications((previous) =>
      previous.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-3xl space-y-5 pb-20 text-white"
    >
      {/* Header */}
      <motion.div
        variants={itemFadeUp}
        className="flex items-start justify-between gap-3"
      >
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-0.5">
            <Sparkles size={11} className="text-amber-300" />
            <span className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-amber-200">
              STAY UPDATED
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Noti<span className="text-green-400">fications</span>
          </h1>

          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Your important account updates in one place.
          </p>
        </div>

        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/10 text-amber-300 shadow-[0_0_20px_rgba(245,196,81,0.12)]">
          <Bell size={22} />
          {unreadCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border border-emerald-200/50 bg-gradient-to-r from-green-400 to-emerald-500 px-1 text-[10px] font-black text-slate-950">
              {unreadCount}
            </span>
          )}
        </div>
      </motion.div>

      {/* Unread Summary Strip */}
      <motion.div
        variants={itemFadeUp}
        className="spl-panel flex items-center justify-between gap-3 rounded-2xl p-3.5 sm:p-4"
      >
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-white sm:text-sm">
            {unreadCount} unread notifications
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">
            Keep track of your latest updates.
          </p>
        </div>

        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="spl-cta-ghost flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <CheckCheck size={15} />
          Mark all read
        </motion.button>
      </motion.div>

      {/* Filter Pills */}
      <motion.div
        variants={itemFadeUp}
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {filters.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setActiveFilter(filter)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              activeFilter === filter
                ? "border border-amber-300/50 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 shadow-[0_0_14px_rgba(245,196,81,0.25)]"
                : "border border-sky-300/15 bg-[#081526] text-slate-300 hover:border-emerald-300/30 hover:text-white"
            }`}
          >
            {filter}
          </button>
        ))}
      </motion.div>

      {/* Notifications List */}
      <motion.div variants={itemFadeUp} className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filteredNotifications.length > 0 ? (
            filteredNotifications.map((item) => {
              const meta = getCategoryMeta(item.category);
              const Icon = meta.icon;

              return (
                <motion.button
                  layout
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  whileTap={{ scale: 0.99 }}
                  type="button"
                  onClick={() => markRead(item.id)}
                  className={`flex w-full items-start gap-3.5 rounded-2xl border p-3.5 text-left transition sm:p-4 ${
                    item.read
                      ? "border-sky-300/15 bg-[#071324]/85 hover:border-sky-300/30"
                      : "border-emerald-300/30 bg-gradient-to-br from-[#0b2729] via-[#08182e] to-[#050c18] shadow-[0_10px_28px_rgba(0,0,0,0.3)] hover:border-emerald-300/45"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${meta.box}`}
                  >
                    <Icon size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-xs font-extrabold text-white sm:text-sm">
                        {item.title}
                      </h3>
                      {!item.read && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_#4ade80]" />
                      )}
                    </div>

                    <p className="mt-1 text-xs leading-relaxed text-slate-300/85">
                      {item.message}
                    </p>

                    <p className="mt-1.5 text-[11px] font-semibold text-slate-400">
                      {item.time}
                    </p>
                  </div>
                </motion.button>
              );
            })
          ) : (
            <motion.div
              key="empty-notifications"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="spl-panel rounded-3xl px-5 py-11 text-center"
            >
              <Inbox size={32} className="mx-auto text-slate-500" />
              <h3 className="mt-3 text-sm font-bold text-white">
                No notifications found
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                There are no notifications in this section.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Clear All Button */}
      {notifications.length > 0 && (
        <motion.div variants={itemFadeUp}>
          <motion.button
            whileTap={{ scale: 0.985 }}
            type="button"
            onClick={clearNotifications}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/25 bg-red-500/10 py-3 text-xs font-bold text-red-300 transition hover:bg-red-500/15 sm:text-sm"
          >
            <Trash2 size={16} />
            Clear all notifications
          </motion.button>
        </motion.div>
      )}

      <p className="text-center text-[11px] leading-5 text-slate-500">
        These are temporary sample notifications. Live notifications will be
        connected to the SPL LEADX backend later.
      </p>
    </motion.div>
  );
}
