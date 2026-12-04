
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Home,
  Search
} from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5">

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-[110px]" />

      <motion.div
        initial={{ opacity: 0, y: 25, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="relative w-full max-w-lg text-center"
      >
        <div className="glass-card p-8 sm:p-12">

          <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-3xl border border-yellow-400/20 bg-yellow-400/10 text-yellow-400">
            <AlertTriangle size={38} />
          </div>

          <h1 className="gold-text font-['Outfit'] text-8xl font-extrabold">
            404
          </h1>

          <h2 className="mt-4 text-2xl font-bold text-white">
            Page Not Found
          </h2>

          <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-slate-400">
            Sorry! The page you're looking for doesn't exist,
            may have been moved, or is temporarily unavailable.
          </p>

          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">

            <Link
              to="/"
              className="gold-button inline-flex items-center justify-center gap-2 px-6 py-3.5"
            >
              <Home size={18} />
              Back to Home
            </Link>

            <button
              type="button"
              onClick={() => window.history.back()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-6 py-3.5 font-semibold text-white transition hover:bg-white/5"
            >
              <ArrowLeft size={18} />
              Go Back
            </button>

          </div>

          <div className="mt-8 border-t border-white/10 pt-6">
            <p className="text-xs tracking-wider text-slate-500">
              SPL LEADX
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Earn. Connect. Grow.
            </p>
          </div>

        </div>
      </motion.div>
    </main>
  );
}
