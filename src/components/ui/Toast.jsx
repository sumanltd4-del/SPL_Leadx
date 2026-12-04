
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";

const toastTypes = {
  success: {
    icon: CheckCircle2,
    styles: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  },
  error: {
    icon: XCircle,
    styles: "border-rose-500/20 bg-rose-500/10 text-rose-400",
  },
  warning: {
    icon: AlertTriangle,
    styles: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  },
  info: {
    icon: Info,
    styles: "border-blue-500/20 bg-blue-500/10 text-blue-400",
  },
};

export default function Toast({
  open = false,
  type = "success",
  title,
  message,
  onClose,
  duration = 3500,
}) {
  const config = toastTypes[type] || toastTypes.info;
  const Icon = config.icon;

  useEffect(() => {
    if (!open || duration <= 0) return;

    const timer = setTimeout(() => {
      onClose?.();
    }, duration);

    return () => clearTimeout(timer);
  }, [open, duration, onClose]);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[120] w-[calc(100%-32px)] max-w-sm">
      <AnimatePresence>
        {open && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, x: 30, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 30, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-2xl shadow-black/30 backdrop-blur-xl ${config.styles}`}
          >
            <Icon size={22} className="mt-0.5 shrink-0" />

            <div className="min-w-0 flex-1">
              {title && (
                <h3 className="text-sm font-bold text-white">
                  {title}
                </h3>
              )}

              {message && (
                <p className="mt-1 text-xs leading-5 text-slate-300">
                  {message}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close notification"
              className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
