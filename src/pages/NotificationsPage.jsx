
import React from "react";
import {
  Bell,
  Wallet,
  BriefcaseBusiness,
  ShieldCheck,
  Gift,
  CheckCheck,
  Trash2,
  Inbox,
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

function getIcon(category) {
  switch (category) {
    case "wallet":
      return Wallet;
    case "campaign":
      return BriefcaseBusiness;
    case "reward":
      return Gift;
    case "account":
      return ShieldCheck;
    default:
      return Bell;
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
      previous.map((item) =>
        item.id === id ? { ...item, read: true } : item
      )
    );
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold tracking-wider text-amber-400">
            STAY UPDATED
          </p>
          <h1 className="mt-2 text-3xl font-black text-white">
            Notifications
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Your important account updates in one place.
          </p>
        </div>

        <div className="relative rounded-2xl border border-amber-400/20 bg-amber-400/10 p-3 text-amber-300">
          <Bell size={25} />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
        <div>
          <p className="text-sm font-bold text-white">
            {unreadCount} unread notifications
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Keep track of your latest updates.
          </p>
        </div>

        <button
          type="button"
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="flex items-center gap-2 rounded-xl border border-amber-400/20 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-400/10 disabled:opacity-40"
        >
          <CheckCheck size={16} />
          Mark all read
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {filters.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setActiveFilter(filter)}
            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${
              activeFilter === filter
                ? "border-amber-400 bg-amber-400 text-slate-950"
                : "border-white/10 bg-white/[0.04] text-slate-400 hover:text-white"
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filteredNotifications.length > 0 ? (
          filteredNotifications.map((item) => {
            const Icon = getIcon(item.category);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => markRead(item.id)}
                className={`flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition hover:border-amber-400/30 ${
                  item.read
                    ? "border-white/10 bg-white/[0.025]"
                    : "border-amber-400/20 bg-amber-400/[0.045]"
                }`}
              >
                <div className="rounded-xl bg-amber-400/10 p-3 text-amber-300">
                  <Icon size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">
                      {item.title}
                    </h3>
                    {!item.read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                    )}
                  </div>

                  <p className="mt-1 text-sm leading-5 text-slate-400">
                    {item.message}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">{item.time}</p>
                </div>
              </button>
            );
          })
        ) : (
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] px-5 py-12 text-center">
            <Inbox size={38} className="mx-auto text-slate-500" />
            <h3 className="mt-4 font-bold text-white">
              No notifications found
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              There are no notifications in this section.
            </p>
          </div>
        )}
      </div>

      {notifications.length > 0 && (
        <button
          type="button"
          onClick={clearNotifications}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/20 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-400/10"
        >
          <Trash2 size={17} />
          Clear all notifications
        </button>
      )}

      <p className="text-center text-xs leading-5 text-slate-500">
        These are temporary sample notifications. Live notifications will be
        connected to the SPL LEADX backend later.
      </p>
    </div>
  );
}
