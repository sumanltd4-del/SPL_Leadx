
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Lock,
  Eye,
  ShieldCheck,
  CheckCircle2,
  Clock,
  UserCheck,
  ArrowUpRight,
  Copy,
  Fingerprint,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { fetchUserIdentityProfile } from "../services/personalIdentityService";

export default function ProfileIdentityCard() {
  const { user, session } = useAuth();
  const activeUser = user || session?.user || null;

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);

      try {
        const data = await fetchUserIdentityProfile(activeUser);

        if (active) {
          setProfile(data);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [activeUser]);

  async function copyPublicUid() {
    if (!profile?.publicUid) return;

    try {
      await navigator.clipboard.writeText(profile.publicUid);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      console.error("Unable to copy Public UID:", error);
    }
  }

  if (loading) {
    return (
      <div className="h-52 animate-pulse rounded-3xl border border-sky-400/20 bg-[#07152c]/80 p-5" />
    );
  }

  const p = profile || {};

  const formattedRegDate = p.registrationDate
    ? new Date(p.registrationDate).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Not available";

  const rows = [
    {
      label: "Full Legal Name",
      value: p.fullLegalName || "Not set",
    },
    {
      label: "Registered Mobile Number",
      value: p.mobileNumber || "Not set",
    },
    {
      label: "Registered Email Address",
      value: p.email || "Not set",
    },
    {
      label: "Date of Birth",
      value: p.dateOfBirth || "Not set",
    },
    {
      label: "Gender",
      value: p.gender || "Not specified",
    },
    {
      label: "State",
      value: p.stateName || "Not set",
    },
    {
      label: "District",
      value: p.districtName || "Not set",
    },
    {
      label: "City / Village",
      value: p.cityVillage || "Not specified",
    },
    {
      label: "PIN Code",
      value: p.pinCode || "Not set",
    },
    {
      label: "SPL LEADX Account ID",
      value: p.accountId || "Not available",
      mono: true,
      locked: true,
    },
    {
      label: "Referral Code",
      value: p.referralCode || "Not available",
      mono: true,
      locked: true,
    },
    {
      label: "Account Registration Date",
      value: formattedRegDate,
      locked: true,
    },
    {
      label: "Account Status",
      value: p.accountStatus || "active",
      badge: true,
    },
  ];

  return (
    <section
      aria-label="Personal Information (View Only)"
      className="space-y-5 rounded-3xl border border-sky-400/25 bg-gradient-to-br from-[#081936]/95 via-[#061226]/95 to-[#040a17]/95 p-5 shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          {p.avatarUrl ? (
            <img
              src={p.avatarUrl}
              alt={p.fullLegalName || "Profile Photo"}
              className="h-12 w-12 rounded-2xl border border-emerald-400/35 object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/30 bg-sky-400/10 text-sky-300">
              <UserCheck size={22} />
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-black text-white sm:text-lg">
                Personal Information
              </h2>

              <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-400/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-200">
                <Eye size={11} />
                View Only
              </span>

              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-bold text-slate-300">
                <Lock size={11} className="text-emerald-300" />
                Protected
              </span>
            </div>

            <p className="mt-0.5 text-xs text-slate-400">
              Direct editing is disabled here. Manage updates via Security &amp; Account.
            </p>
          </div>
        </div>

        <Link
          to="/app/security/personal-info"
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-3.5 py-2 text-xs font-extrabold text-emerald-300 transition hover:bg-emerald-400/25"
        >
          <ShieldCheck size={14} />
          Personal Info &amp; Changes
          <ArrowUpRight size={14} />
        </Link>
      </div>

      {/* Public UID */}
      <div className="rounded-2xl border border-emerald-400/25 bg-gradient-to-r from-emerald-400/[0.10] to-sky-400/[0.06] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
              <Fingerprint size={21} />
            </div>

            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-300">
                Your Public Identity
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                Unique SPL LEADX User ID
              </p>
            </div>
          </div>

          {p.publicUid ? (
            <button
              type="button"
              onClick={copyPublicUid}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-400/20"
            >
              {copied ? (
                <CheckCircle2 size={14} />
              ) : (
                <Copy size={14} />
              )}
              {copied ? "Copied" : "Copy UID"}
            </button>
          ) : (
            <span className="rounded-lg border border-amber-400/20 bg-amber-400/10 px-3 py-1.5 text-[10px] font-bold text-amber-200">
              UID Not Available
            </span>
          )}
        </div>

        <div className="mt-4 rounded-xl border border-white/10 bg-[#030b18]/80 px-4 py-3">
          <p className="break-all font-mono text-base font-black tracking-wide text-emerald-300 sm:text-lg">
            {p.publicUid || "Not generated"}
          </p>
        </div>

        <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
          This is your public SPL LEADX identity. It is separate from your
          internal Account ID and Referral Code.
        </p>
      </div>

      {/* Verification Status */}
      <div className="flex flex-wrap gap-2.5 text-xs">
        <span
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold ${
            p.emailVerified
              ? "border border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
              : "border border-amber-300/30 bg-amber-400/10 text-amber-200"
          }`}
        >
          {p.emailVerified ? (
            <CheckCircle2 size={13} />
          ) : (
            <Clock size={13} />
          )}
          Email: {p.emailVerified ? "Verified" : "Unverified"}
        </span>

        <span
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold ${
            p.mobileVerified
              ? "border border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
              : "border border-amber-300/30 bg-amber-400/10 text-amber-200"
          }`}
        >
          {p.mobileVerified ? (
            <CheckCircle2 size={13} />
          ) : (
            <Clock size={13} />
          )}
          Mobile: {p.mobileVerified ? "Verified" : "Unverified"}
        </span>
      </div>

      {/* Read-Only Identity Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-white/10 bg-[#040d1d]/90 p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-400">
                {item.label}
              </span>

              {item.locked && (
                <Lock size={12} className="text-slate-500" />
              )}
            </div>

            <p
              className={`mt-1 break-words text-xs font-bold ${
                item.mono
                  ? "font-mono text-emerald-300"
                  : "text-white"
              } ${
                item.badge
                  ? "uppercase tracking-wider text-sky-300"
                  : ""
              }`}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
