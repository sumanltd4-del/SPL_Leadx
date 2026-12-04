
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

export default function LoadingScreen({
  message = "Preparing your experience...",
  fullScreen = true,
}) {
  return (
    <div
      className={`flex items-center justify-center bg-[#080d19] ${
        fullScreen ? "min-h-screen w-full" : "min-h-[240px] w-full"
      }`}
    >
      <div className="flex flex-col items-center px-6 text-center">
        {/* Animated Logo */}
        <div className="relative flex h-24 w-24 items-center justify-center">
          <motion.div
            className="absolute inset-0 rounded-[28px] border border-yellow-400/30"
            animate={{ rotate: 360, scale: [1, 1.08, 1] }}
            transition={{
              rotate: { duration: 8, repeat: Infinity, ease: "linear" },
              scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
            }}
          />

          <motion.div
            className="absolute inset-2 rounded-[22px] border border-blue-400/20"
            animate={{ rotate: -360 }}
            transition={{
              duration: 12,
              repeat: Infinity,
              ease: "linear",
            }}
          />

          <motion.div
            className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-yellow-300 to-amber-600 text-3xl font-black text-black shadow-[0_0_45px_rgba(250,204,21,0.18)]"
            animate={{ y: [0, -5, 0] }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            S
          </motion.div>

          <motion.div
            className="absolute -right-1 -top-1 text-yellow-300"
            animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
            transition={{ duration: 1.8, repeat: Infinity }}
          >
            <Sparkles size={18} />
          </motion.div>
        </div>

        {/* Brand */}
        <motion.h1
          className="mt-7 text-2xl font-black tracking-wider text-white"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          SPL <span className="text-yellow-400">LEADX</span>
        </motion.h1>

        <p className="mt-2 text-[10px] font-bold uppercase tracking-[3px] text-slate-500">
          Partner Platform
        </p>

        {/* Loading bar */}
        <div className="mt-8 h-1 w-48 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full w-1/3 rounded-full bg-gradient-to-r from-yellow-300 to-amber-500"
            animate={{ x: ["-100%", "300%"] }}
            transition={{
              duration: 1.4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </div>

        <motion.p
          className="mt-4 text-xs text-slate-400"
          animate={{ opacity: [0.45, 1, 0.45] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {message}
        </motion.p>
      </div>
    </div>
  );
}
