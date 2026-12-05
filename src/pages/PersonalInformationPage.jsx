import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import supabase from "../lib/supabase";
import {
  UserRound,
  Mail,
  Phone,
  ArrowLeft,
  Save,
  ShieldCheck,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function PersonalInformationPage() {
  const { user, refreshSession } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.user_metadata?.full_name || "");
  const [phone, setPhone] = useState(user?.user_metadata?.phone || "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.user_metadata) {
      setName((prev) => prev || user.user_metadata.full_name || "");
      setPhone((prev) => prev || user.user_metadata.phone || "");
    }
  }, [user]);

  const email = user?.email || "";

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (phone && !/^[0-9]{10}$/.test(phone)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (!supabase) {
      setError("Backend is not configured yet. Please try later.");
      return;
    }

    setLoading(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          full_name: name.trim(),
          phone: phone,
        },
      });

      if (updateError) throw updateError;

      if (typeof refreshSession === "function") {
        await refreshSession();
      }

      setMessage("Personal information updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update your information.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-2xl space-y-5 pb-20 text-white"
    >
      <motion.div variants={itemFadeUp}>
        <button
          type="button"
          onClick={() => navigate("/app/profile")}
          className="spl-cta-ghost inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold sm:text-sm"
        >
          <ArrowLeft size={16} />
          Back to Profile
        </button>
      </motion.div>

      <motion.div
        variants={itemFadeUp}
        className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#092c27] via-[#081933] to-[#040b17] p-4 shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:p-7"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-400/15 blur-2xl" />

        <div className="relative z-10 flex items-center gap-3.5 sm:gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/10 text-amber-300 sm:h-14 sm:w-14">
            <UserRound size={24} />
          </div>

          <div className="min-w-0">
            <div className="mb-1 inline-flex items-center gap-1 rounded-full border border-amber-300/25 bg-amber-400/10 px-2 py-0.5">
              <Sparkles size={10} className="text-amber-300" />
              <span className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-amber-200">
                Account Details
              </span>
            </div>

            <h1 className="text-xl font-black tracking-tight text-white sm:text-2xl">
              Personal <span className="text-green-400">Information</span>
            </h1>
            <p className="mt-0.5 text-xs text-slate-300/80 sm:text-sm">
              Manage your SPL LEADX account details.
            </p>
          </div>
        </div>
      </motion.div>

      <motion.form
        variants={itemFadeUp}
        onSubmit={handleSave}
        className="spl-panel space-y-4 rounded-3xl p-4 sm:space-y-5 sm:p-7"
      >
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-200 sm:text-sm">
            Full Name
          </label>
          <div className="relative flex items-center rounded-xl border border-sky-300/15 bg-black/35 px-3.5 focus-within:border-emerald-300/45">
            <UserRound size={17} className="shrink-0 text-amber-300" />
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full bg-transparent py-3 pl-3 pr-2 text-sm text-white outline-none placeholder:text-slate-500"
              required
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-200 sm:text-sm">
            Email Address
          </label>
          <div className="relative flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-3.5">
            <Mail size={17} className="shrink-0 text-slate-400" />
            <input
              value={email}
              readOnly
              className="w-full bg-transparent py-3 pl-3 pr-2 text-sm text-slate-400 outline-none"
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Your registered email address is read-only here.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-200 sm:text-sm">
            Mobile Number
          </label>
          <div className="relative flex items-center rounded-xl border border-sky-300/15 bg-black/35 px-3.5 focus-within:border-emerald-300/45">
            <Phone size={17} className="shrink-0 text-emerald-300" />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              placeholder="Enter 10-digit mobile number"
              className="w-full bg-transparent py-3 pl-3 pr-2 text-sm text-white outline-none placeholder:text-slate-500"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-xs font-semibold text-red-300 sm:text-sm">
            {error}
          </p>
        )}

        {message && (
          <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-xs font-semibold text-emerald-300 sm:text-sm">
            {message}
          </p>
        )}

        <motion.button
          whileTap={{ scale: 0.985 }}
          type="submit"
          disabled={loading}
          className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-black disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save size={18} />
              Save Changes
            </>
          )}
        </motion.button>

        <div className="flex items-center justify-center gap-1.5 pt-1 text-xs text-slate-400">
          <ShieldCheck size={15} className="text-emerald-400" />
          Your account information is protected.
        </div>
      </motion.form>
    </motion.div>
  );
}
