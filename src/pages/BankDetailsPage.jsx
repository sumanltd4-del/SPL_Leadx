import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Landmark,
  Plus,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Save,
  LoaderCircle,
  CheckCircle2,
  Headphones,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const STORAGE_KEY = "spl_leadx_bank_accounts_v1";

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

function normalizeName(value = "") {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export default function BankDetailsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const profileName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    "";

  const [banks, setBanks] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ifscLoading, setIfscLoading] = useState(false);
  const [ifscVerified, setIfscVerified] = useState(false);
  const [ifscStatusText, setIfscStatusText] = useState("");
  const [error, setError] = useState("");
  const [nameMismatch, setNameMismatch] = useState(false);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    accountHolder: profileName,
    bankName: "",
    accountNumber: "",
    confirmAccount: "",
    ifsc: "",
    branch: "",
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(banks));
    } catch {
      // ignore storage quota errors
    }
  }, [banks]);

  useEffect(() => {
    if (profileName && !form.accountHolder) {
      setForm((prev) => ({ ...prev, accountHolder: profileName }));
    }
  }, [profileName]);

  useEffect(() => {
    const cleanIfsc = form.ifsc.trim().toUpperCase();

    if (!cleanIfsc) {
      setIfscVerified(false);
      setIfscStatusText("");
      return;
    }

    if (cleanIfsc.length < 11) {
      setIfscVerified(false);
      setIfscStatusText("Enter 11-character IFSC to auto-verify bank & branch.");
      return;
    }

    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      setIfscVerified(false);
      setIfscStatusText("Invalid IFSC format (example: SBIN0001234).");
      return;
    }

    let cancelled = false;
    setIfscLoading(true);
    setIfscVerified(false);
    setIfscStatusText("Verifying IFSC code...");

    fetch(`https://ifsc.razorpay.com/${cleanIfsc}`)
      .then((res) => {
        if (!res.ok) throw new Error("IFSC not found");
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const fetchedBank = data?.BANK || "";
        const fetchedBranch = data?.BRANCH || data?.CITY || "";

        setForm((prev) => ({
          ...prev,
          bankName: fetchedBank || prev.bankName,
          branch: fetchedBranch || prev.branch,
        }));
        setIfscVerified(true);
        setIfscStatusText(
          `IFSC Verified • ${fetchedBank || "Bank"} (${fetchedBranch || "Branch"})`
        );
      })
      .catch(() => {
        if (cancelled) return;
        setIfscVerified(false);
        setIfscStatusText(
          "Could not auto-fetch IFSC details. Please verify code or fill bank & branch."
        );
      })
      .finally(() => {
        if (!cancelled) setIfscLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [form.ifsc]);

  const updateField = (field, value) => {
    setError("");
    setNameMismatch(false);
    setMessage("");
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleOpenForm = () => {
    setError("");
    setNameMismatch(false);
    setMessage("");
    setIfscVerified(false);
    setIfscStatusText("");
    setForm({
      accountHolder: profileName,
      bankName: "",
      accountNumber: "",
      confirmAccount: "",
      ifsc: "",
      branch: "",
    });
    setShowForm(true);
  };

  const handleAddBank = (e) => {
    e.preventDefault();
    setError("");
    setNameMismatch(false);
    setMessage("");

    if (banks.length >= 2) {
      setError("You can add a maximum of 2 bank accounts.");
      return;
    }

    const holderNormalized = normalizeName(form.accountHolder);
    const profileNormalized = normalizeName(profileName);

    if (!holderNormalized) {
      setError("Please enter the bank account holder name.");
      return;
    }

    if (!profileNormalized) {
      setNameMismatch(true);
      setError(
        "Your profile name is not set yet. Please update your profile name or contact support."
      );
      return;
    }

    if (holderNormalized !== profileNormalized) {
      setNameMismatch(true);
      setError(
        `Account holder name must match your profile name ("${profileName}"). If your name needs correction, please contact support.`
      );
      return;
    }

    const cleanIfsc = form.ifsc.trim().toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      setError("Please enter a valid 11-character IFSC code.");
      return;
    }

    if (!form.bankName.trim()) {
      setError("Bank name is required. Please enter a valid IFSC code.");
      return;
    }

    if (form.accountNumber.length < 6) {
      setError("Please enter a valid bank account number.");
      return;
    }

    if (form.accountNumber !== form.confirmAccount) {
      setError("Account numbers do not match.");
      return;
    }

    setLoading(true);

    const newBank = {
      id: Date.now(),
      accountHolder: form.accountHolder.trim(),
      bankName: form.bankName.trim(),
      accountNumber: form.accountNumber,
      ifsc: cleanIfsc,
      branch: form.branch.trim(),
      verifiedIfsc: ifscVerified,
      status: "Pending admin approval",
    };

    setBanks((prev) => [...prev, newBank]);
    setForm({
      accountHolder: profileName,
      bankName: "",
      accountNumber: "",
      confirmAccount: "",
      ifsc: "",
      branch: "",
    });
    setIfscVerified(false);
    setIfscStatusText("");
    setShowForm(false);
    setMessage("Bank account added and submitted for verification.");
    setLoading(false);
  };

  const removeBank = (id) => {
    setBanks((prev) => prev.filter((bank) => bank.id !== id));
    setMessage("Bank account removed.");
  };

  const inputClass =
    "w-full rounded-xl border border-sky-300/15 bg-black/35 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-300/45";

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

      {/* Hero Header */}
      <motion.section
        variants={itemFadeUp}
        className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#092c27] via-[#081933] to-[#040b17] p-4 shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:p-7"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-400/15 blur-2xl" />
        <div className="relative z-10 flex items-center gap-3.5 sm:gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/10 text-amber-300 sm:h-14 sm:w-14">
            <Landmark size={24} />
          </div>
          <div className="min-w-0">
            <div className="mb-1 inline-flex items-center gap-1 rounded-full border border-amber-300/25 bg-amber-400/10 px-2 py-0.5">
              <Sparkles size={10} className="text-amber-300" />
              <span className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-amber-200">
                Payout Accounts
              </span>
            </div>
            <h1 className="text-xl font-black tracking-tight text-white sm:text-2xl">
              Bank <span className="text-green-400">Accounts</span>
            </h1>
            <p className="mt-0.5 text-xs text-slate-300/80 sm:text-sm">
              Manage your withdrawal bank details.
            </p>
          </div>
        </div>
      </motion.section>

      {/* Verification Notice */}
      <motion.div
        variants={itemFadeUp}
        className="spl-panel rounded-2xl border-amber-300/25 p-3.5 sm:p-4"
      >
        <div className="flex gap-3">
          <AlertCircle size={19} className="mt-0.5 shrink-0 text-amber-300" />
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-amber-200 sm:text-sm">
              Profile name match & IFSC auto-verification
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300/85 sm:text-xs">
              Account holder name must match your profile name
              {profileName ? ` (${profileName})` : ""}. Entering a valid IFSC
              automatically verifies and fills your bank and branch name.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Saved Banks List */}
      <motion.section variants={itemFadeUp} className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-white sm:text-base">
              Saved Bank Accounts
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Maximum 2 bank accounts allowed
            </p>
          </div>
          <span className="rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3 py-1 text-xs font-extrabold text-emerald-300">
            {banks.length}/2
          </span>
        </div>

        {banks.length === 0 && !showForm && (
          <div className="spl-panel rounded-2xl border-dashed p-7 text-center">
            <Landmark size={28} className="mx-auto text-slate-400" />
            <p className="mt-2.5 text-sm font-bold text-white">
              No bank account added
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Add your bank details for future withdrawals.
            </p>
          </div>
        )}

        <AnimatePresence mode="popLayout">
          {banks.map((bank) => (
            <motion.div
              layout
              key={bank.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="spl-panel rounded-2xl p-4 sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-sky-300">
                    <Landmark size={19} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-extrabold text-white">
                      {bank.bankName}
                    </h3>
                    <p className="truncate text-xs text-slate-400">
                      {bank.accountHolder}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeBank(bank.id)}
                  className="rounded-lg p-2 text-red-300 transition hover:bg-red-500/10"
                  aria-label="Remove bank account"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="mt-3.5 space-y-1 text-xs text-slate-300">
                <p>
                  Account:{" "}
                  <span className="font-bold text-white">
                    •••• {bank.accountNumber.slice(-4)}
                  </span>
                </p>
                <p className="text-slate-400">
                  IFSC: <span className="font-semibold text-slate-200">{bank.ifsc}</span>
                  {bank.verifiedIfsc && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      <CheckCircle2 size={11} /> Verified
                    </span>
                  )}
                </p>
                {bank.branch && (
                  <p className="text-slate-400">Branch: {bank.branch}</p>
                )}
              </div>

              <p className="mt-3 text-xs font-bold text-amber-300">
                {bank.status}
              </p>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.section>

      {/* Add Bank Button */}
      {banks.length < 2 && !showForm && (
        <motion.div variants={itemFadeUp}>
          <motion.button
            whileTap={{ scale: 0.985 }}
            type="button"
            onClick={handleOpenForm}
            className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-black"
          >
            <Plus size={18} />
            Add Bank Account
          </motion.button>
        </motion.div>
      )}

      {/* Add Bank Form */}
      {showForm && (
        <motion.form
          variants={itemFadeUp}
          initial="hidden"
          animate="show"
          onSubmit={handleAddBank}
          className="spl-panel space-y-4 rounded-3xl p-4 sm:p-6"
        >
          <h2 className="text-base font-extrabold text-white sm:text-lg">
            New Bank Details
          </h2>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-200">
              Account Holder Name (Must match Profile)
            </label>
            <input
              className={inputClass}
              value={form.accountHolder}
              onChange={(e) => updateField("accountHolder", e.target.value)}
              placeholder={profileName || "Enter account holder name"}
              required
            />
            {profileName && (
              <p className="mt-1 text-[11px] text-slate-400">
                Profile name: <span className="font-semibold text-emerald-300">{profileName}</span>
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="block text-xs font-bold text-slate-200">
                IFSC Code
              </label>
              {ifscLoading && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300">
                  <LoaderCircle size={12} className="animate-spin" /> Checking...
                </span>
              )}
              {ifscVerified && !ifscLoading && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                  <CheckCircle2 size={12} /> IFSC Verified
                </span>
              )}
            </div>
            <input
              className={inputClass}
              value={form.ifsc}
              onChange={(e) =>
                updateField("ifsc", e.target.value.toUpperCase().slice(0, 11))
              }
              placeholder="Example: SBIN0001234"
              maxLength={11}
              required
            />
            {ifscStatusText && (
              <p
                className={`mt-1.5 text-[11px] font-medium ${
                  ifscVerified ? "text-emerald-300" : "text-slate-400"
                }`}
              >
                {ifscStatusText}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-200">
              Bank Name {ifscVerified && "(Auto-filled)"}
            </label>
            <input
              className={`${inputClass} ${
                ifscVerified ? "border-emerald-300/35 bg-emerald-400/[0.06]" : ""
              }`}
              value={form.bankName}
              onChange={(e) => updateField("bankName", e.target.value)}
              placeholder="Auto-fills after IFSC verification"
              readOnly={ifscVerified}
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-200">
              Branch Name {ifscVerified && "(Auto-filled)"}
            </label>
            <input
              className={`${inputClass} ${
                ifscVerified ? "border-emerald-300/35 bg-emerald-400/[0.06]" : ""
              }`}
              value={form.branch}
              onChange={(e) => updateField("branch", e.target.value)}
              placeholder="Auto-fills after IFSC verification"
              readOnly={ifscVerified}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-200">
              Account Number
            </label>
            <input
              className={inputClass}
              type="password"
              inputMode="numeric"
              value={form.accountNumber}
              onChange={(e) =>
                updateField("accountNumber", e.target.value.replace(/\D/g, ""))
              }
              placeholder="Enter account number"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-200">
              Confirm Account Number
            </label>
            <input
              className={inputClass}
              type="password"
              inputMode="numeric"
              value={form.confirmAccount}
              onChange={(e) =>
                updateField("confirmAccount", e.target.value.replace(/\D/g, ""))
              }
              placeholder="Re-enter account number"
              required
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setError("");
                setNameMismatch(false);
              }}
              className="spl-cta-ghost flex-1 rounded-xl px-4 py-3 text-xs font-bold sm:text-sm"
            >
              Cancel
            </button>
            <motion.button
              whileTap={{ scale: 0.985 }}
              type="submit"
              disabled={loading || ifscLoading}
              className="spl-cta-emerald flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-black disabled:opacity-60 sm:text-sm"
            >
              {loading ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              Save Details
            </motion.button>
          </div>
        </motion.form>
      )}

      {/* Error + Contact Support CTA on Name Mismatch */}
      {error && (
        <div className="space-y-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-200 sm:text-sm">
          <p className="font-semibold">{error}</p>
          {nameMismatch && (
            <button
              type="button"
              onClick={() => navigate("/app/support")}
              className="spl-cta-ghost inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-amber-300"
            >
              <Headphones size={15} />
              Contact Support
            </button>
          )}
        </div>
      )}

      {message && (
        <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-xs font-semibold text-emerald-300">
          {message}
        </p>
      )}

      <div className="flex items-center justify-center gap-1.5 pb-4 text-xs text-slate-400">
        <ShieldCheck size={15} className="text-emerald-400" />
        Your payout bank details are checked against your profile name.
      </div>
    </motion.div>
  );
}
