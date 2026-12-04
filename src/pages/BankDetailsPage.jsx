
import React, { useState } from "react";
import {
  ArrowLeft,
  Landmark,
  Plus,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Save,
  LoaderCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function BankDetailsPage() {
  const navigate = useNavigate();

  const [banks, setBanks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    accountHolder: "",
    bankName: "",
    accountNumber: "",
    confirmAccount: "",
    ifsc: "",
    branch: "",
  });

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddBank = (e) => {
    e.preventDefault();
    setMessage("");

    if (banks.length >= 2) {
      setMessage("You can add a maximum of 2 bank accounts.");
      return;
    }

    if (form.accountNumber !== form.confirmAccount) {
      setMessage("Account numbers do not match.");
      return;
    }

    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifsc.toUpperCase())) {
      setMessage("Please enter a valid IFSC code.");
      return;
    }

    if (!form.accountHolder.trim() || !form.bankName.trim()) {
      setMessage("Please complete all required bank details.");
      return;
    }

    setLoading(true);

    const newBank = {
      id: Date.now(),
      ...form,
      ifsc: form.ifsc.toUpperCase(),
      accountNumber: form.accountNumber,
      status: "Pending admin approval",
    };

    setBanks((prev) => [...prev, newBank]);
    setForm({
      accountHolder: "",
      bankName: "",
      accountNumber: "",
      confirmAccount: "",
      ifsc: "",
      branch: "",
    });
    setShowForm(false);
    setMessage("Bank details added to this page. Backend saving is not connected yet.");
    setLoading(false);
  };

  const removeBank = (id) => {
    setBanks((prev) => prev.filter((bank) => bank.id !== id));
  };

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#0a1020] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-yellow-400/50";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <button
        onClick={() => navigate("/app/profile")}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 transition hover:text-yellow-300"
      >
        <ArrowLeft size={18} />
        Back to Profile
      </button>

      <section className="relative overflow-hidden rounded-3xl border border-yellow-400/20 bg-gradient-to-br from-[#182039] to-[#0d1425] p-6 sm:p-8">
        <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-yellow-400/10 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-yellow-400/20 bg-yellow-400/10 text-yellow-300">
            <Landmark size={27} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Bank Accounts</h1>
            <p className="mt-1 text-sm text-slate-400">
              Manage your withdrawal bank details.
            </p>
          </div>
        </div>
      </section>

      <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4">
        <div className="flex gap-3">
          <AlertCircle size={20} className="shrink-0 text-amber-300" />
          <div>
            <p className="text-sm font-bold text-amber-200">
              Important verification notice
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Your bank account holder name must match your KYC document name.
              New or changed bank details require admin approval.
            </p>
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-white">Saved Bank Accounts</h2>
            <p className="mt-1 text-xs text-slate-500">
              Maximum 2 bank accounts allowed
            </p>
          </div>
          <span className="rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1.5 text-xs font-bold text-yellow-300">
            {banks.length}/2
          </span>
        </div>

        {banks.length === 0 && (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-5 py-10 text-center">
            <Landmark size={30} className="mx-auto text-slate-500" />
            <p className="mt-3 font-semibold text-white">
              No bank account added
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Add your bank details for future withdrawals.
            </p>
          </div>
        )}

        {banks.map((bank) => (
          <div
            key={bank.id}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-400/10 text-blue-300">
                  <Landmark size={21} />
                </div>
                <div>
                  <h3 className="font-bold text-white">{bank.bankName}</h3>
                  <p className="text-xs text-slate-500">
                    {bank.accountHolder}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeBank(bank.id)}
                className="rounded-lg p-2 text-red-300 hover:bg-red-500/10"
                aria-label="Remove bank account"
              >
                <Trash2 size={17} />
              </button>
            </div>

            <p className="mt-4 text-sm text-slate-300">
              Account: •••• {bank.accountNumber.slice(-4)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              IFSC: {bank.ifsc}
            </p>
            {bank.branch && (
              <p className="mt-1 text-xs text-slate-500">
                Branch: {bank.branch}
              </p>
            )}
            <p className="mt-3 text-xs font-semibold text-amber-300">
              {bank.status}
            </p>
          </div>
        ))}
      </section>

      {banks.length < 2 && !showForm && (
        <button
          onClick={() => {
            setMessage("");
            setShowForm(true);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-yellow-400/30 bg-yellow-400/10 px-5 py-4 text-sm font-bold text-yellow-300 transition hover:bg-yellow-400/15"
        >
          <Plus size={19} />
          Add Bank Account
        </button>
      )}

      {showForm && (
        <form
          onSubmit={handleAddBank}
          className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7"
        >
          <h2 className="text-lg font-bold text-white">New Bank Details</h2>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
              Account Holder Name
            </label>
            <input
              className={inputClass}
              value={form.accountHolder}
              onChange={(e) => updateField("accountHolder", e.target.value)}
              placeholder="Name as per bank records"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
              Bank Name
            </label>
            <input
              className={inputClass}
              value={form.bankName}
              onChange={(e) => updateField("bankName", e.target.value)}
              placeholder="Enter bank name"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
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
            <label className="mb-2 block text-xs font-semibold text-slate-300">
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

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
              IFSC Code
            </label>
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
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
              Branch Name
            </label>
            <input
              className={inputClass}
              value={form.branch}
              onChange={(e) => updateField("branch", e.target.value)}
              placeholder="Enter branch name"
            />
            <p className="mt-2 text-xs text-slate-500">
              Automatic IFSC branch lookup will be connected later.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="flex-1 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-4 py-3 text-sm font-extrabold text-black disabled:opacity-60"
            >
              {loading ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
              Save Details
            </button>
          </div>
        </form>
      )}

      {message && (
        <p className="rounded-xl border border-blue-400/20 bg-blue-400/10 p-3 text-xs leading-5 text-blue-200">
          {message}
        </p>
      )}

      <div className="flex items-center justify-center gap-2 pb-4 text-xs text-slate-500">
        <ShieldCheck size={15} className="text-green-400" />
        Bank verification and secure storage will be handled by the backend.
      </div>
    </div>
  );
}
