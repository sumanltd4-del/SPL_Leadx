
import { motion } from "framer-motion";

const statusStyles = {
  success: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  approved: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  received: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  active: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",

  pending: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  processing: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  in_progress: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  draft: "border-amber-500/20 bg-amber-500/10 text-amber-400",

  failed: "border-rose-500/20 bg-rose-500/10 text-rose-400",
  rejected: "border-rose-500/20 bg-rose-500/10 text-rose-400",
  declined: "border-rose-500/20 bg-rose-500/10 text-rose-400",

  paused: "border-slate-500/20 bg-slate-500/10 text-slate-400",
  inactive: "border-slate-500/20 bg-slate-500/10 text-slate-400",
  ended: "border-slate-500/20 bg-slate-500/10 text-slate-400",
  cancelled: "border-slate-500/20 bg-slate-500/10 text-slate-400",
};

const labels = {
  in_progress: "In Progress",
};

export default function StatusBadge({
  status = "pending",
  size = "md",
  showDot = true,
  className = "",
}) {
  const normalized = String(status).toLowerCase().replaceAll(" ", "_");
  const style =
    statusStyles[normalized] ||
    "border-blue-500/20 bg-blue-500/10 text-blue-400";

  const label =
    labels[normalized] ||
    normalized.replaceAll("_", " ").replace(/\b\w/g, (char) =>
      char.toUpperCase()
    );

  const sizeClass =
    size === "sm"
      ? "px-2 py-1 text-[10px]"
      : "px-2.5 py-1.5 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold ${style} ${sizeClass} ${className}`}
    >
      {showDot && (
        <motion.span
          animate={
            normalized === "pending" || normalized === "processing"
              ? { opacity: [1, 0.4, 1] }
              : { opacity: 1 }
          }
          transition={{ duration: 1.5, repeat: Infinity }}
          className="h-1.5 w-1.5 rounded-full bg-current"
        />
      )}

      {label}
    </span>
  );
}
