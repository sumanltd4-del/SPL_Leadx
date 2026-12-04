
import React, { useState } from "react";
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
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function PersonalInformationPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(
    user?.user_metadata?.full_name || ""
  );
  const [phone, setPhone] = useState(
    user?.user_metadata?.phone || ""
  );
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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
      const { error: updateError } =
        await supabase.auth.updateUser({
          data: {
            full_name: name.trim(),
            phone: phone,
          },
        });

      if (updateError) throw updateError;

      setMessage("Personal information updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update your information.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <button
        onClick={() => navigate("/app/profile")}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 transition hover:text-yellow-300"
      >
        <ArrowLeft size={18} />
        Back to Profile
      </button>

      <div className="relative overflow-hidden rounded-3xl border border-yellow-400/20 bg-gradient-to-br from-[#182039] to-[#0d1425] p-6 sm:p-8">
        <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-yellow-400/10 blur-3xl" />

        <div className="relative flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-yellow-400/20 bg-yellow-400/10 text-yellow-300">
            <UserRound size={27} />
          </div>

          <div>
            <h1 className="text-2xl font-black text-white">
              Personal Information
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Manage your SPL LEADX account details.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7"
      >
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-300">
            Full Name
          </label>
          <div className="relative">
            <UserRound
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full rounded-xl border border-white/10 bg-[#0a1020] py-3.5 pl-12 pr-4 text-sm text-white outline-none transition focus:border-yellow-400/50"
              required
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-300">
            Email Address
          </label>
          <div className="relative">
            <Mail
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={email}
              readOnly
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3.5 pl-12 pr-4 text-sm text-slate-400 outline-none"
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Your registered email address is read-only here.
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-300">
            Mobile Number
          </label>
          <div className="relative">
            <Phone
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              placeholder="Enter 10-digit mobile number"
              className="w-full rounded-xl border border-white/10 bg-[#0a1020] py-3.5 pl-12 pr-4 text-sm text-white outline-none transition focus:border-yellow-400/50"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
            {error}
          </p>
        )}

        {message && (
          <p className="rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-300">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-5 py-4 text-sm font-extrabold text-black shadow-lg shadow-yellow-500/10 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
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
        </button>

        <div className="flex items-center justify-center gap-2 pt-2 text-xs text-slate-500">
          <ShieldCheck size={15} className="text-green-400" />
          Your account information is protected.
        </div>
      </form>
    </div>
  );
}
