
import { motion } from "framer-motion";
import {
  Inbox,
  Search,
  Bell,
  Wallet,
  FileText,
  Users,
  AlertCircle,
} from "lucide-react";

const iconMap = {
  inbox: Inbox,
  search: Search,
  bell: Bell,
  wallet: Wallet,
  file: FileText,
  users: Users,
  alert: AlertCircle,
};

export default function EmptyState({
  icon = "inbox",
  title = "Nothing here yet",
  description = "Your information will appear here when available.",
  actionLabel,
  onAction,
  compact = false,
}) {
  const Icon = iconMap[icon] || Inbox;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex w-full flex-col items-center justify-center text-center ${
        compact ? "py-8" : "px-5 py-14"
      }`}
    >
      <div className="relative mb-5">
        <div className="absolute inset-0 rounded-full bg-amber-400/10 blur-2xl" />

        <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl border border-amber-400/20 bg-slate-900/80 shadow-lg shadow-black/20">
          <Icon
            size={34}
            strokeWidth={1.5}
            className="text-amber-400"
          />
        </div>
      </div>

      <h3 className="text-lg font-bold tracking-tight text-white">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
        {description}
      </p>

      {actionLabel && typeof onAction === "function" && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95"
        >
          {actionLabel}
        </button>
      )}
    </motion.div>
  );
}
