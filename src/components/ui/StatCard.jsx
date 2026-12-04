
import { motion } from "framer-motion";
import { TrendingDown, TrendingUp } from "lucide-react";

export default function StatCard({
  title,
  value = "—",
  subtitle,
  icon: Icon,
  trend,
  trendLabel,
  accent = "gold",
  loading = false,
  className = "",
}) {
  const accents = {
    gold: "border-amber-400/20 bg-amber-400/10 text-amber-400",
    blue: "border-blue-400/20 bg-blue-400/10 text-blue-400",
    green: "border-emerald-400/20 bg-emerald-400/10 text-emerald-400",
    red: "border-rose-400/20 bg-rose-400/10 text-rose-400",
    purple: "border-purple-400/20 bg-purple-400/10 text-purple-400",
  };

  const accentStyle = accents[accent] || accents.gold;
  const isPositive = Number(trend) >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: -3 }}
      className={`min-w-0 rounded-2xl border border-white/10 bg-slate-900/70 p-4 shadow-lg shadow-black/10 sm:p-5 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-400 sm:text-sm">
            {title}
          </p>

          {loading ? (
            <div className="mt-3 h-8 w-24 animate-pulse rounded-lg bg-white/10" />
          ) : (
            <h3 className="mt-2 truncate text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {value}
            </h3>
          )}
        </div>

        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${accentStyle}`}
          >
            <Icon size={21} />
          </div>
        )}
      </div>

      {(subtitle || trend !== undefined) && !loading && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {trend !== undefined && (
            <span
              className={`inline-flex items-center gap-1 text-xs font-bold ${
                isPositive ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {isPositive ? (
                <TrendingUp size={14} />
              ) : (
                <TrendingDown size={14} />
              )}
              {Math.abs(Number(trend))}%
            </span>
          )}

          {trendLabel && (
            <span className="text-xs text-slate-500">{trendLabel}</span>
          )}

          {subtitle && (
            <span className="text-xs text-slate-400">{subtitle}</span>
          )}
        </div>
      )}
    </motion.div>
  );
}
