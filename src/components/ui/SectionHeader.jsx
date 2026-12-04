
import { ArrowRight } from "lucide-react";

export default function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
  className = "",
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 ${className}`}
    >
      <div className="min-w-0">
        <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-1 text-xs leading-5 text-slate-400 sm:text-sm">
            {subtitle}
          </p>
        )}
      </div>

      {actionLabel && typeof onAction === "function" && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-amber-400 transition hover:bg-amber-400/10 sm:text-sm"
        >
          {actionLabel}
          <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}
