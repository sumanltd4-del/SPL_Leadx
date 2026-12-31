
import React, { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Landmark,
  Plus,
  ShieldCheck,
  AlertCircle,
  Save,
  LoaderCircle,
  CheckCircle2,
  Headphones,
  Sparkles,
  RefreshCw,
  Clock,
  LockKeyhole,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import {readBankContext, bankNameLabel, nameMatches} from "../utils/bankIdentity";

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

export default function BankDetailsPage() {
  const {user}=useAuth();
  return <BankDetailsForm key={user?.id || "signed-out"} user={user}/>;
}

function BankDetailsForm({user}) {
  const navigate = useNavigate();
  const [identity,setIdentity]=useState(null);
  const profileName=identity && identity.userId===user?.id ? identity.name : "";
  const seq=useRef(0);
  const [banks, setBanks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState("new");

  const [pageLoading, setPageLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [ifscLoading, setIfscLoading] = useState(false);
  const [ifscVerified, setIfscVerified] = useState(false);
  const [ifscStatusText, setIfscStatusText] = useState("");

  const [error, setError] = useState("");
  const [nameMismatch, setNameMismatch] = useState(false);
  const [message, setMessage] = useState("");
  const [bankChangePending, setBankChangePending] = useState(false);

  const [form, setForm] = useState({
    accountHolder: profileName,
    bankName: "",
    accountNumber: "",
    confirmAccount: "",
    ifsc: "",
    branch: "",
    reason: "",
  });

  const approvedBank = banks.find((bank) => bank.status === "approved");
  const pendingBank = banks.find((bank) => bank.status === "pending");

  const canAddBank = Boolean(profileName) && !approvedBank && !pendingBank;

  const loadBankAccounts = useCallback(async () => {
    if (!user?.id) return;

    const request=++seq.current;
    setPageLoading(true);
    setError("");

    try {
      const [bankResult, contextResult] = await Promise.all([
        supabase.rpc("get_my_bank_accounts"),
        supabase.rpc("spl_my_bank_context"),
      ]);
      if (request!==seq.current) return;
      if (bankResult.error) throw bankResult.error;
      if (contextResult.error) throw contextResult.error;
      const context=readBankContext(contextResult.data,user.id);
      if (!context) throw new Error("Could not confirm the current account. Please refresh.");
      setIdentity(context);

      setBanks(
        (bankResult.data || []).map((bank) => ({
          id: bank.id,
          accountHolder: bank.account_holder_name,
          maskedAccount: bank.masked_account_number,
          ifsc: bank.ifsc,
          bankName: bank.bank_name || "Bank account",
          branch: bank.branch_name || "",
          status: bank.status,
          submittedAt: bank.submitted_at,
          rejectionReason: bank.rejection_reason,
        }))
      );

      setBankChangePending(context.pendingChange);
    } catch (err) {
      if(request!==seq.current)return;
      setIdentity(null);setBanks([]);setBankChangePending(false);
      setError("Unable to load secure bank details. Refresh to retry.");
    } finally {
      if(request===seq.current)setPageLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadBankAccounts();
    const visible=()=>{if(document.visibilityState==="visible")loadBankAccounts();};
    window.addEventListener("focus",visible);
    document.addEventListener("visibilitychange",visible);
    return ()=>{++seq.current;window.removeEventListener("focus",visible);document.removeEventListener("visibilitychange",visible);};
  }, [loadBankAccounts]);

  useEffect(() => {
    if (profileName) setForm(prev=>({...prev, accountHolder:profileName}));
  }, [profileName]);

  // IFSC verification
  useEffect(() => {
    const cleanIfsc = form.ifsc.trim().toUpperCase();
    setIfscLoading(false);

    if (!cleanIfsc) {
      setIfscVerified(false);
      setIfscStatusText("");
      return;
    }

    if (cleanIfsc.length < 11) {
      setIfscVerified(false);
      setIfscStatusText(
        "Enter 11-character IFSC to auto-verify bank and branch."
      );
      return;
    }

    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      setIfscVerified(false);
      setIfscStatusText("Invalid IFSC format.");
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
          "Could not auto-fetch IFSC details. Please verify the code."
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
    setForm((prev) => field==="ifsc" && value!==prev.ifsc ? {...prev,ifsc:value,bankName:"",branch:""} : ({ ...prev, [field]: value }));
  };

  const handleOpenForm = (mode = "new") => {
    setError("");
    setNameMismatch(false);
    setMessage("");
    setIfscVerified(false);
    setIfscStatusText("");
    setFormMode(mode);

    setForm({
      accountHolder: profileName,
      bankName: "",
      accountNumber: "",
      confirmAccount: "",
      ifsc: "",
      branch: "",
      reason: "",
    });

    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setNameMismatch(false);
    setMessage("");

    const holderNormalized = form.accountHolder.trim();
    const cleanIfsc = form.ifsc.trim().toUpperCase();
    const cleanAccount = form.accountNumber.replace(/\s/g, "");

    if (!holderNormalized) {
      setError("Please enter the bank account holder name.");
      return;
    }

    if (!profileName) {
      setNameMismatch(true);
      setError(
        "Current profile name could not be confirmed. Refresh or contact support."
      );
      return;
    }

    if (!nameMatches(holderNormalized, profileName)) {
      setNameMismatch(true);
      setError(
        `Account holder name must match your current profile name (${profileName}).`
      );
      return;
    }

    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      setError("Please enter a valid 11-character IFSC code.");
      return;
    }

    if (!form.bankName.trim()) {
      setError("Bank name is required.");
      return;
    }

    if (!/^[0-9]{6,30}$/.test(cleanAccount)) {
      setError("Account number must contain 6 to 30 digits.");
      return;
    }

    if (cleanAccount !== form.confirmAccount.replace(/\s/g, "")) {
      setError("Account numbers do not match.");
      return;
    }

    if (formMode === "change" && form.reason.trim().length < 5) {
      setError("Please provide a bank change reason (at least 5 characters).");
      return;
    }

    setLoading(true);

    try {
      // An approval in another tab/device may have changed the legal name.
      const fresh=await supabase.rpc("spl_my_bank_context");
      const context=!fresh.error && readBankContext(fresh.data,user.id);
      if(!context || !context.name) {setIdentity(null);throw new Error("Current profile name could not be confirmed. Refresh and retry.");}
      setIdentity(context);
      if(!nameMatches(form.accountHolder, context.name)){
        setForm(prev=>({...prev,accountHolder:context.name}));
        setNameMismatch(true);
        throw new Error("Your profile name has changed. Confirm the updated name and submit again.");
      }
      let result;

      if (formMode === "change") {
        result = await supabase.rpc("submit_bank_change_request", {
          p_account_holder_name: form.accountHolder.trim(),
          p_account_number: cleanAccount,
          p_ifsc: cleanIfsc,
          p_reason: form.reason.trim(),
          p_bank_name: form.bankName.trim(),
          p_branch_name: form.branch.trim() || null,
        });
      } else {
        result = await supabase.rpc("submit_user_bank_account", {
          p_account_holder_name: form.accountHolder.trim(),
          p_account_number: cleanAccount,
          p_ifsc: cleanIfsc,
          p_bank_name: form.bankName.trim(),
          p_branch_name: form.branch.trim() || null,
        });
      }

      if (result.error) throw result.error;

      setShowForm(false);
      setForm({
        accountHolder: profileName,
        bankName: "",
        accountNumber: "",
        confirmAccount: "",
        ifsc: "",
        branch: "",
        reason: "",
      });

      setIfscVerified(false);
      setIfscStatusText("");

      setMessage(
        formMode === "change"
          ? "Bank change request submitted successfully. Admin verification is pending."
          : "Bank account submitted successfully. Waiting for admin approval."
      );

      await loadBankAccounts();
    } catch (err) {
      setError(err.message || "Unable to submit bank details. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-sky-300/15 bg-black/35 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-300/45";

  const statusLabel = (status) => {
    if (status === "approved") return "Approved • Locked";
    if (status === "pending") return "Pending admin approval";
    if (status === "rejected") return "Rejected";
    if (status === "replaced") return "Replaced";
    return status;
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

      {/* Hero */}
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
              Securely manage your withdrawal bank details.
            </p>
          </div>
        </div>
      </motion.section>

      {/* Security Notice */}
      <motion.div
        variants={itemFadeUp}
        className="spl-panel rounded-2xl border-amber-300/25 p-3.5 sm:p-4"
      >
        <div className="flex gap-3">
          <ShieldCheck size={20} className="mt-0.5 shrink-0 text-emerald-300" />
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-amber-200 sm:text-sm">
              Secure bank verification
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300/85 sm:text-xs">
              Bank account holder name must match your current SPL LEADX profile.
              Bank details remain locked after approval; use the bank change request to update them.
              IFSC lookup checks bank/branch information, not account ownership.
            </p>
          </div>
        </div>
      </motion.div>

      <section className="rounded-2xl border border-cyan-300/20 bg-[#082336] p-4">
        <p className="text-xs font-semibold text-cyan-200">{bankNameLabel(identity?.source)}</p>
        <p className="mt-1 text-lg font-bold break-words">{pageLoading ? "Confirming current name…" : profileName || "Not available"}</p>
        {!pageLoading && !profileName && <p className="mt-2 text-sm text-amber-200">Refresh or check <button type="button" className="underline" onClick={()=>navigate("/app/profile/personal")}>Personal Information</button>. Bank submissions are disabled until the name can be confirmed.</p>}
        {identity?.approvedBankMatches===false && <p role="alert" className="mt-3 rounded-lg bg-amber-400/10 p-3 text-sm text-amber-200">Your existing approved bank holder name no longer matches. Request an admin-reviewed bank change before a new bank withdrawal. Existing account records and payouts remain unchanged.</p>}
      </section>

      {/* Saved Accounts */}
      <motion.section variants={itemFadeUp} className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-white sm:text-base">
              Your Bank Accounts
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              One active bank account per user
            </p>
          </div>

          <button
            type="button"
            onClick={loadBankAccounts}
            disabled={pageLoading}
            className="rounded-xl border border-sky-300/15 p-2 text-sky-300 hover:bg-sky-400/10 disabled:opacity-50"
            aria-label="Refresh bank accounts"
          >
            <RefreshCw
              size={16}
              className={pageLoading ? "animate-spin" : ""}
            />
          </button>
        </div>

        {pageLoading ? (
          <div className="spl-panel flex items-center justify-center gap-2 rounded-2xl p-8 text-sm text-slate-300">
            <LoaderCircle size={18} className="animate-spin" />
            Loading secure bank details...
          </div>
        ) : !identity ? (<p role="alert" className="spl-panel rounded-2xl p-4 text-sm text-amber-200">Bank information unavailable. Refresh to retry.</p>) : banks.length === 0 ? (
          <div className="spl-panel rounded-2xl border-dashed p-7 text-center">
            <Landmark size={28} className="mx-auto text-slate-400" />
            <p className="mt-2.5 text-sm font-bold text-white">
              No bank account added
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Add your bank details for future withdrawals.
            </p>
          </div>
        ) : (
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

                  {bank.status === "approved" && (
                    <LockKeyhole
                      size={17}
                      className="shrink-0 text-emerald-300"
                    />
                  )}
                </div>

                <div className="mt-3.5 space-y-1 text-xs text-slate-300">
                  <p>
                    Account:{" "}
                    <span className="font-bold text-white">
                      {bank.maskedAccount}
                    </span>
                  </p>

                  <p className="text-slate-400">
                    IFSC:{" "}
                    <span className="font-semibold text-slate-200">
                      {bank.ifsc}
                    </span>
                  </p>

                  {bank.branch && (
                    <p className="text-slate-400">
                      Branch: {bank.branch}
                    </p>
                  )}
                </div>

                <p
                  className={`mt-3 text-xs font-bold ${
                    bank.status === "approved"
                      ? "text-emerald-300"
                      : bank.status === "rejected"
                      ? "text-red-300"
                      : "text-amber-300"
                  }`}
                >
                  {bank.status === "approved" && (
                    <CheckCircle2 size={13} className="mr-1 inline" />
                  )}
                  {bank.status === "pending" && (
                    <Clock size={13} className="mr-1 inline" />
                  )}
                  {statusLabel(bank.status)}
                </p>

                {bank.rejectionReason && (
                  <p className="mt-2 rounded-lg border border-red-400/20 bg-red-400/5 p-2 text-[11px] text-red-200">
                    Admin note: {bank.rejectionReason}
                  </p>
                )}

                {bank.status === "approved" && (
                  <p className="mt-2 text-[11px] text-slate-400">
                    This account cannot be edited or deleted. Contact support
                    to request a replacement.
                  </p>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </motion.section>

      {/* Bank change request status */}
      {bankChangePending && (
        <div className="rounded-2xl border border-amber-300/25 bg-amber-400/5 p-3.5 text-xs text-amber-200">
          <Clock size={16} className="mr-2 inline" />
          Your bank change request is awaiting admin review. Please wait for
          verification.
        </div>
      )}

      {/* Add / Change Bank */}
      {!pageLoading && canAddBank && !showForm && (
        <motion.div variants={itemFadeUp}>
          <motion.button
            whileTap={{ scale: 0.985 }}
            type="button"
            onClick={() => handleOpenForm("new")}
            className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-black"
          >
            <Plus size={18} />
            Add Bank Account
          </motion.button>
        </motion.div>
      )}

      {!pageLoading &&
        approvedBank &&
        Boolean(profileName) &&
        !bankChangePending &&
        !showForm && (
          <motion.div variants={itemFadeUp}>
            <motion.button
              whileTap={{ scale: 0.985 }}
              type="button"
              onClick={() => handleOpenForm("change")}
              className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-black"
            >
              <RefreshCw size={17} />
              Request Bank Account Change
            </motion.button>
          </motion.div>
        )}

      {/* Submission Form */}
      {showForm && (
        <motion.form
          variants={itemFadeUp}
          initial="hidden"
          animate="show"
          onSubmit={handleSubmit}
          className="spl-panel space-y-4 rounded-3xl p-4 sm:p-6"
        >
          <div>
            <h2 className="text-base font-extrabold text-white sm:text-lg">
              {formMode === "change"
                ? "Request Bank Account Change"
                : "New Bank Details"}
            </h2>

            <p className="mt-1 text-[11px] text-slate-400">
              {formMode === "change"
                ? "Your current approved account remains unchanged until admin approval."
                : "Your bank account will remain pending until admin approval."}
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-200">
              Account Holder Name
            </label>
            <input
              className={inputClass}
              value={form.accountHolder}
              onChange={(e) =>
                updateField("accountHolder", e.target.value)
              }
              placeholder={profileName || "Current profile name unavailable"}
              required
            />
            {profileName && (
              <p className="mt-1 text-[11px] text-slate-400">
                {bankNameLabel(identity?.source)}:{" "}
                <span className="font-semibold text-emerald-300">
                  {profileName}
                </span>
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
                  <LoaderCircle size={12} className="animate-spin" />
                  Checking...
                </span>
              )}

              {ifscVerified && !ifscLoading && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                  <CheckCircle2 size={12} />
                  IFSC Verified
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
              Bank Name
            </label>
            <input
              className={inputClass}
              value={form.bankName}
              onChange={(e) => updateField("bankName", e.target.value)}
              placeholder="Auto-fills after IFSC verification"
              readOnly={ifscVerified}
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-200">
              Branch Name
            </label>
            <input
              className={inputClass}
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
              autoComplete="new-password"
              value={form.accountNumber}
              onChange={(e) =>
                updateField(
                  "accountNumber",
                  e.target.value.replace(/\D/g, "").slice(0, 30)
                )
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
              autoComplete="new-password"
              value={form.confirmAccount}
              onChange={(e) =>
                updateField(
                  "confirmAccount",
                  e.target.value.replace(/\D/g, "").slice(0, 30)
                )
              }
              placeholder="Re-enter account number"
              required
            />
          </div>

          {formMode === "change" && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-200">
                Reason for Bank Change
              </label>
              <textarea
                className={`${inputClass} min-h-24 resize-y`}
                value={form.reason}
                onChange={(e) => updateField("reason", e.target.value)}
                placeholder="Explain why you need to change your bank account..."
                minLength={5}
                required
              />
            </div>
          )}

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
              disabled={loading || ifscLoading || pageLoading || !profileName}
              className="spl-cta-emerald flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-black disabled:opacity-60 sm:text-sm"
            >
              {loading ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {formMode === "change" ? "Submit Request" : "Submit Details"}
            </motion.button>
          </div>
        </motion.form>
      )}

      {/* Error */}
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
        Full bank account numbers are not exposed in the account list.
      </div>
    </motion.div>
  );
}
