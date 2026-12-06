
import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowDownToLine,
  Wallet,
  ShieldCheck,
  Smartphone,
  Landmark,
  Gift,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertCircle,
  Info,
  LockKeyhole,
  History,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

const MIN_WITHDRAWAL = 50;

function formatAmount(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusStyle(status) {
  const styles = {
    pending: "bg-amber-400/10 text-amber-300 border-amber-300/20",
    processing: "bg-sky-400/10 text-sky-300 border-sky-300/20",
    paid: "bg-green-400/10 text-green-300 border-green-300/20",
    failed: "bg-red-400/10 text-red-300 border-red-300/20",
    rejected: "bg-red-400/10 text-red-300 border-red-300/20",
  };

  return styles[status] || "bg-white/5 text-slate-300 border-white/10";
}

export default function WithdrawalPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [balance, setBalance] = useState(0);
  const [method, setMethod] = useState("upi");
  const [amount, setAmount] = useState("");
  const [upiId, setUpiId] = useState("");
  const [holderName, setHolderName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [confirmAccount, setConfirmAccount] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Reuse the same key if the exact same request is retried.
  const requestKeyRef = useRef(null);

  const fetchData = useCallback(async (refresh = false) => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const [walletResult, requestResult] = await Promise.all([
        supabase
          .from("wallet_accounts")
          .select("balance")
          .eq("user_id", user.id)
          .maybeSingle(),

        supabase
          .from("withdrawal_requests")
          .select(
            "id, amount, payout_method, status, created_at, admin_note, payout_reference, refunded_at"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(30),
      ]);

      if (walletResult.error) throw walletResult.error;
      if (requestResult.error) throw requestResult.error;

      setBalance(Number(walletResult.data?.balance || 0));
      setRequests(requestResult.data || []);
    } catch (err) {
      console.error("Withdrawal loading error:", err);
      setError(err.message || "Unable to load withdrawal information.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function getPayoutDetails() {
    if (method === "upi") {
      return { upi_id: upiId.trim() };
    }

    if (method === "bank_transfer") {
      return {
        account_holder_name: holderName.trim(),
        account_number: accountNumber.trim(),
        ifsc: ifsc.trim().toUpperCase(),
      };
    }

    return {
      recipient_email: recipientEmail.trim().toLowerCase(),
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!user?.id) {
      setError("Please login to continue.");
      return;
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount < MIN_WITHDRAWAL) {
      setError("Minimum withdrawal amount is ₹50.");
      return;
    }

    if (numericAmount > balance) {
      setError("Insufficient available wallet balance.");
      return;
    }

    if (method === "upi" && !/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
      setError("Please enter a valid UPI ID.");
      return;
    }

    if (method === "bank_transfer") {
      if (!holderName.trim() || !accountNumber.trim() || !ifsc.trim()) {
        setError("Please complete all bank details.");
        return;
      }

      if (accountNumber.trim() !== confirmAccount.trim()) {
        setError("Bank account numbers do not match.");
        return;
      }

      if (!/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(ifsc.trim())) {
        setError("Please enter a valid IFSC code.");
        return;
      }
    }

    if (
      method === "google_play" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail.trim())
    ) {
      setError("Please enter a valid recipient email.");
      return;
    }

    const payoutDetails = getPayoutDetails();

    const payloadSignature = JSON.stringify({
      amount: numericAmount,
      method,
      payoutDetails,
    });

    if (
      !requestKeyRef.current ||
      requestKeyRef.current.signature !== payloadSignature
    ) {
      requestKeyRef.current = {
        signature: payloadSignature,
        key: crypto.randomUUID(),
      };
    }

    setSubmitting(true);

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "create_withdrawal_request",
        {
          p_amount: numericAmount,
          p_method: method,
          p_payout_details: payoutDetails,
          p_idempotency_key: requestKeyRef.current.key,
        }
      );

      if (rpcError) throw rpcError;

      setSuccess(
        "Withdrawal request submitted successfully. Your wallet has been debited."
      );

      setAmount("");
      setUpiId("");
      setHolderName("");
      setAccountNumber("");
      setConfirmAccount("");
      setIfsc("");
      setRecipientEmail("");
      requestKeyRef.current = null;

      await fetchData(true);

      console.log("Withdrawal request ID:", data);
    } catch (err) {
      console.error("Withdrawal submission error:", err);
      setError(
        err.message || "Unable to submit withdrawal request. Please retry."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const methodOptions = [
    {
      id: "upi",
      name: "UPI Transfer",
      description: "Receive payment through UPI",
      icon: Smartphone,
    },
    {
      id: "bank_transfer",
      name: "Bank Transfer",
      description: "Direct bank account transfer",
      icon: Landmark,
    },
    {
      id: "google_play",
      name: "Google Play Code",
      description: "Redeem code delivery by email",
      icon: Gift,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="mx-auto w-full max-w-4xl space-y-5 pb-24 text-white"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate("/app/wallet")}
          className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-300"
          aria-label="Back to wallet"
        >
          <ArrowLeft size={19} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="mb-1 inline-flex items-center gap-1 rounded-full border border-green-400/20 bg-green-400/10 px-2 py-0.5 text-[9px] font-bold tracking-widest text-green-300">
            <ShieldCheck size={11} />
            SECURE PAYOUT
          </div>

          <h1 className="text-2xl font-black">
            Withdraw <span className="text-green-400">Money</span>
          </h1>

          <p className="text-xs text-slate-400">
            Transfer your available SPL LEADX earnings
          </p>
        </div>
      </div>

      {/* Balance card */}
      <div className="relative overflow-hidden rounded-3xl border border-sky-300/20 bg-gradient-to-br from-[#12375b] via-[#091a31] to-[#06241e] p-5 shadow-lg">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-green-400/10 blur-2xl" />

        <div className="relative flex items-center justify-between">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold text-sky-200">
              <Wallet size={15} className="text-green-300" />
              Available Wallet Balance
            </p>

            <p className="mt-2 text-3xl font-black">
              {loading ? "Loading..." : `₹${formatAmount(balance)}`}
            </p>

            <p className="mt-1 text-[11px] text-slate-400">
              Minimum withdrawal ₹50
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-300"
            aria-label="Refresh balance"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-xs text-red-200">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-green-400/20 bg-green-500/10 p-3 text-xs text-green-200">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Withdrawal form */}
      <form
        onSubmit={handleSubmit}
        className="spl-panel space-y-5 rounded-3xl p-4 sm:p-6"
      >
        <div>
          <h2 className="text-base font-extrabold">Withdrawal Details</h2>
          <p className="mt-1 text-xs text-slate-400">
            Choose your preferred payout method
          </p>
        </div>

        {/* Method selection */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {methodOptions.map((item) => {
            const Icon = item.icon;
            const selected = method === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMethod(item.id);
                  setError("");
                  setSuccess("");
                }}
                className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                  selected
                    ? "border-green-300/40 bg-green-400/10"
                    : "border-white/10 bg-black/20"
                }`}
              >
                <div
                  className={`rounded-xl p-2 ${
                    selected
                      ? "bg-green-400/15 text-green-300"
                      : "bg-white/5 text-slate-400"
                  }`}
                >
                  <Icon size={19} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    {item.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Amount */}
        <div>
          <label className="mb-2 block text-xs font-bold text-slate-300">
            Withdrawal Amount (₹)
          </label>

          <input
            type="number"
            inputMode="decimal"
            min="50"
            max={balance}
            step="0.01"
            required
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="Enter amount (minimum ₹50)"
            className="w-full rounded-xl border border-sky-300/20 bg-black/30 px-4 py-3 text-sm text-white outline-none transition focus:border-green-400/50"
          />

          <div className="mt-2 flex flex-wrap gap-2">
            {[50, 100, 200, 500].map((value) => (
              <button
                key={value}
                type="button"
                disabled={balance < value}
                onClick={() => setAmount(String(value))}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-slate-300 disabled:opacity-30"
              >
                ₹{value}
              </button>
            ))}
            <button
              type="button"
              disabled={balance < 50}
              onClick={() => setAmount(String(balance.toFixed(2)))}
              className="rounded-full border border-green-300/20 bg-green-400/10 px-3 py-1.5 text-[11px] font-bold text-green-300 disabled:opacity-30"
            >
              Maximum
            </button>
          </div>
        </div>

        {/* UPI fields */}
        {method === "upi" && (
          <div>
            <label className="mb-2 block text-xs font-bold text-slate-300">
              UPI ID
            </label>
            <input
              type="text"
              autoComplete="off"
              value={upiId}
              onChange={(event) => setUpiId(event.target.value)}
              placeholder="example@upi"
              required
              className="w-full rounded-xl border border-sky-300/20 bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-green-400/50"
            />
          </div>
        )}

        {/* Bank fields */}
        {method === "bank_transfer" && (
          <div className="space-y-3">
            <div>
              <label className="mb-2 block text-xs font-bold text-slate-300">
                Account Holder Name
              </label>
              <input
                value={holderName}
                onChange={(event) => setHolderName(event.target.value)}
                autoComplete="name"
                placeholder="Name as per bank account"
                required
                className="w-full rounded-xl border border-sky-300/20 bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-green-400/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-slate-300">
                Account Number
              </label>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={accountNumber}
                onChange={(event) => setAccountNumber(event.target.value.replace(/\D/g, ""))}
                placeholder="Enter bank account number"
                required
                className="w-full rounded-xl border border-sky-300/20 bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-green-400/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-slate-300">
                Confirm Account Number
              </label>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={confirmAccount}
                onChange={(event) => setConfirmAccount(event.target.value.replace(/\D/g, ""))}
                placeholder="Re-enter account number"
                required
                className="w-full rounded-xl border border-sky-300/20 bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-green-400/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-slate-300">
                IFSC Code
              </label>
              <input
                value={ifsc}
                onChange={(event) => setIfsc(event.target.value.toUpperCase().replace(/\s/g, ""))}
                placeholder="Example: SBIN0001234"
                maxLength={11}
                required
                className="w-full rounded-xl border border-sky-300/20 bg-black/30 px-4 py-3 text-sm uppercase text-white outline-none focus:border-green-400/50"
              />
            </div>
          </div>
        )}

        {/* Google Play fields */}
        {method === "google_play" && (
          <div>
            <label className="mb-2 block text-xs font-bold text-slate-300">
              Google Play Recipient Email
            </label>
            <input
              type="email"
              autoComplete="email"
              value={recipientEmail}
              onChange={(event) => setRecipientEmail(event.target.value)}
              placeholder="your@email.com"
              required
              className="w-full rounded-xl border border-sky-300/20 bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-green-400/50"
            />
            <p className="mt-2 text-[11px] text-slate-400">
              Redeem code delivery will be handled manually by the SPL LEADX admin.
            </p>
          </div>
        )}

        {/* Debit warning */}
        <div className="flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-400/10 p-3">
          <Info size={16} className="mt-0.5 shrink-0 text-amber-300" />
          <p className="text-[11px] leading-5 text-amber-100/90">
            After submitting, your requested amount will be immediately
            deducted from your available wallet balance. If the request
            fails or is rejected, the amount will be refunded automatically.
          </p>
        </div>

        <button
          type="submit"
          disabled={submitting || loading || balance < MIN_WITHDRAWAL}
          className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? (
            <>
              <RefreshCw size={17} className="animate-spin" />
              Submitting Request...
            </>
          ) : (
            <>
              <ArrowDownToLine size={17} />
              Submit Withdrawal Request
            </>
          )}
        </button>
      </form>

      {/* Withdrawal history */}
      <section className="spl-panel rounded-3xl p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <History size={18} className="text-green-300" />
              Withdrawal History
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Track your payout requests
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="rounded-lg border border-white/10 p-2 text-slate-300"
            aria-label="Refresh withdrawal history"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {loading ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Loading withdrawal history...
            </p>
          ) : requests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sky-300/20 bg-black/20 px-4 py-8 text-center">
              <History size={24} className="mx-auto text-slate-500" />
              <p className="mt-3 text-sm font-bold">No withdrawals yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Your withdrawal requests will appear here.
              </p>
            </div>
          ) : (
            requests.map((request) => (
              <div
                key={request.id}
                className="rounded-2xl border border-sky-300/15 bg-black/25 p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-black">
                      ₹{formatAmount(request.amount)}
                    </p>
                    <p className="mt-1 text-[11px] capitalize text-slate-400">
                      {request.payout_method.replace(/_/g, " ")}
                    </p>
                  </div>

                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${statusStyle(request.status)}`}
                  >
                    {request.status}
                  </span>
                </div>

                <p className="mt-2 text-[10px] text-slate-500">
                  {formatDate(request.created_at)}
                </p>

                {request.status === "failed" ||
                request.status === "rejected" ? (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-green-300">
                    <CheckCircle2 size={13} />
                    Refund processed to wallet
                  </p>
                ) : null}

                {request.status === "paid" && request.payout_reference ? (
                  <p className="mt-2 break-all text-[10px] text-green-300">
                    Payment reference: {request.payout_reference}
                  </p>
                ) : null}

                {request.admin_note ? (
                  <p className="mt-2 text-[11px] text-slate-400">
                    Admin note: {request.admin_note}
                  </p>
                ) : null}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Security note */}
      <div className="flex items-start gap-2 rounded-2xl border border-green-300/15 bg-green-400/5 p-3 text-[11px] leading-5 text-slate-400">
        <LockKeyhole size={15} className="mt-0.5 shrink-0 text-green-300" />
        Your withdrawal request is protected by secure wallet processing.
        Payments are manually verified by the SPL LEADX admin.
      </div>
    </motion.div>
  );
}
