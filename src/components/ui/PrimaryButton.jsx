
import { Loader2 } from "lucide-react";

const variants = {
  primary:
    "bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/10 hover:bg-amber-300",
  secondary:
    "border border-white/10 bg-white/5 text-white hover:bg-white/10",
  danger:
    "bg-rose-500 text-white hover:bg-rose-400",
  success:
    "bg-emerald-500 text-white hover:bg-emerald-400",
  outline:
    "border border-amber-400/30 bg-transparent text-amber-400 hover:bg-amber-400/10",
  ghost:
    "bg-transparent text-slate-300 hover:bg-white/5 hover:text-white",
};

const sizes = {
  sm: "px-3 py-2 text-xs rounded-lg",
  md: "px-5 py-3 text-sm rounded-xl",
  lg: "px-6 py-3.5 text-base rounded-xl",
};

export default function PrimaryButton({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  onClick,
  className = "",
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      aria-busy={loading}
      className={`
        inline-flex items-center justify-center gap-2
        font-bold transition-all duration-200
        active:scale-[0.98]
        focus-visible:outline-none focus-visible:ring-2
        focus-visible:ring-amber-400/60
        disabled:cursor-not-allowed disabled:opacity-50
        ${variants[variant] || variants.primary}
        ${sizes[size] || sizes.md}
        ${fullWidth ? "w-full" : ""}
        ${className}
      `}
    >
      {loading ? (
        <Loader2 size={17} className="animate-spin" />
      ) : leftIcon ? (
        leftIcon
      ) : null}

      <span>{loading ? "Please wait..." : children}</span>

      {!loading && rightIcon && rightIcon}
    </button>
  );
}
