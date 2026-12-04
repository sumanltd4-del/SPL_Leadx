
import { motion } from "framer-motion";
import { LoaderCircle } from "lucide-react";

export default function PageLoader({
  message = "Loading your data...",
  size = "md",
  fullHeight = false,
}) {
  const sizes = {
    sm: 24,
    md: 36,
    lg: 48,
  };

  const iconSize = sizes[size] || sizes.md;

  return (
    <div
      className={`flex w-full flex-col items-center justify-center gap-4 ${
        fullHeight ? "min-h-[60vh]" : "min-h-[180px] py-10"
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="relative flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "linear",
          }}
          className="absolute h-16 w-16 rounded-full border-2 border-transparent border-t-amber-400/60"
        />

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/20 bg-amber-400/10">
          <LoaderCircle
            size={iconSize}
            className="animate-spin text-amber-400"
          />
        </div>
      </div>

      <p className="text-sm font-medium text-slate-400">
        {message}
      </p>

      <div className="h-1 w-24 overflow-hidden rounded-full bg-white/5">
        <motion.div
          className="h-full w-1/2 rounded-full bg-amber-400"
          animate={{ x: ["-100%", "200%"] }}
          transition={{
            duration: 1.4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </div>
    </div>
  );
}
