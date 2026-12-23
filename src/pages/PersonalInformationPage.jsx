import React, {
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  motion,
} from "framer-motion";

import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  MapPin,
  Fingerprint,
  Copy,
  Check,
  Lock,
  ShieldCheck,
  BadgeCheck,
  AlertCircle,
  CreditCard,
  ScanFace,
  ChevronRight,
  Sparkles,
  RefreshCw,
  Headset,
  Shield,
  Clock3,
  LoaderCircle,
} from "lucide-react";

import {
  useAuth,
} from "../context/AuthContext";

import {
  fetchUserIdentityProfile,
} from "../services/personalIdentityService";

/* =========================================
   ANIMATIONS
========================================= */

const containerVariants = {
  hidden: {
    opacity: 0,
  },

  visible: {
    opacity: 1,

    transition: {
      staggerChildren: 0.065,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 16,
  },

  visible: {
    opacity: 1,
    y: 0,

    transition: {
      duration: 0.35,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

/* =========================================
   USER INITIALS
========================================= */

function getInitials(name) {
  if (!name?.trim()) {
    return "U";
  }

  const parts = name.trim().split(/\s+/);

  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }

  return (
    parts[0].charAt(0) +
    parts[parts.length - 1].charAt(0)
  ).toUpperCase();
}

/* =========================================
   MASKED EMAIL
========================================= */

function maskEmail(email) {
  if (!email || !email.includes("@")) {
    return "Email unavailable";
  }

  const [name, domain] = email.split("@");

  if (!name || !domain) {
    return "Email unavailable";
  }

  if (name.length <= 2) {
    return `xxx@${domain}`;
  }

  if (name.length <= 4) {
    return `${name[0]}xxx@${domain}`;
  }

  return `${name.slice(0, 2)}xxx${name.slice(-2)}@${domain}`;
}

/* =========================================
   PREMIUM VERIFICATION BADGE
========================================= */

function VerificationBadge({ status }) {
  const configurations = {
    verified: {
      label: "Verified",
      icon: BadgeCheck,
      style:
        "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
    },

    unverified: {
      label: "Unverified",
      icon: AlertCircle,
      style:
        "border-amber-400/25 bg-amber-400/10 text-amber-300",
    },

    pending: {
      label: "Pending",
      icon: Clock3,
      style:
        "border-sky-400/25 bg-sky-400/10 text-sky-300",
    },

    locked: {
      label: "Locked",
      icon: Lock,
      style:
        "border-slate-400/20 bg-slate-400/10 text-slate-300",
    },

    unavailable: {
      label: "Unavailable",
      icon: AlertCircle,
      style:
        "border-slate-400/20 bg-slate-400/10 text-slate-400",
    },

    missing: {
      label: "Not Provided",
      icon: AlertCircle,
      style:
        "border-orange-400/20 bg-orange-400/10 text-orange-300",
    },
  };

  const config =
    configurations[status] ||
    configurations.unavailable;

  const Icon = config.icon;

  return (
    <span
      className={`
        inline-flex shrink-0
        items-center gap-1
        rounded-full border
        px-2.5 py-1
        text-[10px] font-bold
        ${config.style}
      `}
    >
      <Icon
        size={13}
        strokeWidth={2}
      />

      {config.label}
    </span>
  );
}

/* =========================================
   INFORMATION ROW
========================================= */

function InformationRow({
  icon: Icon,
  label,
  value,
  status,
  isUID = false,
  onCopy,
  copied,
}) {
  return (
    <motion.div
      variants={itemVariants}
      className="
        group relative overflow-hidden
        rounded-2xl
        border border-white/[0.07]
        bg-gradient-to-r
        from-[#0c2033]
        via-[#09192a]
        to-[#071422]
        p-4
        transition-all duration-300
        hover:border-emerald-400/20
      "
    >
      <div className="flex items-start gap-3">
        <div
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-2xl
            border border-amber-300/20
            bg-gradient-to-br
            from-amber-300/15
            to-amber-500/5
            text-amber-300
          "
        >
          <Icon
            size={20}
            strokeWidth={1.8}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-medium text-slate-400">
                {label}
              </p>

              <Lock
                size={11}
                className="text-slate-500"
              />
            </div>

            <VerificationBadge status={status} />
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <p
              className={`
                min-w-0 flex-1
                break-words text-sm
                font-semibold leading-relaxed
                text-white
                ${
                  isUID
                    ? "select-all break-all font-mono tracking-wider"
                    : "[overflow-wrap:anywhere]"
                }
              `}
            >
              {value || "Not provided"}
            </p>

            {isUID && value && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={onCopy}
                aria-label="Copy public UID"
                className={`
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl border
                  transition-all duration-300
                  ${
                    copied
                      ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                      : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                  }
                `}
              >
                {copied ? (
                  <Check size={17} />
                ) : (
                  <Copy size={17} />
                )}
              </motion.button>
            )}
          </div>

          {isUID && copied && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              role="status"
              className="mt-1 text-xs text-emerald-300"
            >
              UID copied successfully
            </motion.p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/* =========================================
   SECTION HEADING
========================================= */

function SectionHeading({
  title,
  description,
}) {
  return (
    <motion.div
      variants={itemVariants}
      className="pt-1"
    >
      <div className="flex items-center gap-2.5">
        <div className="h-5 w-1 rounded-full bg-emerald-400" />

        <h2 className="text-base font-extrabold text-white">
          {title}
        </h2>
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
        {description}
      </p>
    </motion.div>
  );
}

/* =========================================
   KYC VERIFICATION ROW
========================================= */

function VerificationRow({
  icon: Icon,
  title,
  description,
  status,
}) {
  return (
    <div
      className="
        flex flex-wrap items-center
        justify-between gap-3
        rounded-2xl
        border border-white/[0.06]
        bg-white/[0.025]
        p-3.5
      "
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl
            border border-sky-400/15
            bg-sky-400/10
            text-sky-300
          "
        >
          <Icon size={20} />
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-bold text-white">
            {title}
          </h3>

          <p className="mt-1 text-[11px] text-slate-400">
            {description}
          </p>
        </div>
      </div>

      <VerificationBadge status={status} />
    </div>
  );
}

/* =========================================
   MAIN COMPONENT
========================================= */

export default function PersonalInfoChangesPage() {
  const navigate = useNavigate();

  const {
    user,
    session,
    loading,
  } = useAuth();

  const activeUser =
    user || session?.user || null;

  const [profile, setProfile] =
    useState(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [copied, setCopied] =
    useState(false);

  const [copyError, setCopyError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [photoError, setPhotoError] =
    useState(false);

  /* =========================================
     LOAD USER INFORMATION
  ========================================= */

  useEffect(() => {
    let active = true;

    async function loadIdentity() {
      if (!activeUser?.id) {
        setProfile(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");
      setPhotoError(false);

      try {
        const data =
          await fetchUserIdentityProfile(
            activeUser
          );

        if (!active) {
          return;
        }

        if (
          !data ||
          data.id !== activeUser.id
        ) {
          throw new Error(
            "Invalid profile response"
          );
        }

        setProfile(data);
      } catch {
        if (!active) {
          return;
        }

        setProfile(null);

        setError(
          "Unable to load personal information."
        );
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadIdentity();

    return () => {
      active = false;
    };
  }, [activeUser, refreshKey]);

  /* =========================================
     COPY MESSAGE TIMER
  ========================================= */

  useEffect(() => {
    if (!copied && !copyError) {
      return;
    }

    const timer = window.setTimeout(() => {
      setCopied(false);
      setCopyError("");
    }, 2500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [copied, copyError]);

  /* =========================================
     COPY PUBLIC UID
  ========================================= */

  async function handleCopyUID() {
    if (
      !profile?.publicUid ||
      profile.id !== activeUser?.id
    ) {
      return;
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error(
          "Clipboard unavailable"
        );
      }

      await navigator.clipboard.writeText(
        String(profile.publicUid)
      );

      setCopied(true);
      setCopyError("");
    } catch {
      setCopied(false);

      setCopyError(
        "Select the UID to copy it manually."
      );
    }
  }

  /* =========================================
     LOADING SCREEN
  ========================================= */

  if (loading || isLoading) {
    return (
      <div
        role="status"
        className="
          flex min-h-screen
          items-center justify-center
          bg-[#040914]
        "
      >
        <div className="text-center">
          <LoaderCircle
            size={36}
            className="mx-auto animate-spin text-emerald-400"
          />

          <p className="mt-4 text-sm text-slate-400">
            Loading personal information...
          </p>
        </div>
      </div>
    );
  }

  /* =========================================
     AUTHENTICATION REQUIRED
  ========================================= */

  if (!activeUser?.id) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#040914] p-5">
        <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#0a1728] p-6 text-center">
          <Lock
            size={36}
            className="mx-auto text-amber-300"
          />

          <h1 className="mt-4 text-xl font-bold text-white">
            Sign In Required
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Sign in to view your information.
          </p>

          <button
            type="button"
            onClick={() => navigate("/login")}
            className="mt-5 w-full rounded-xl bg-emerald-400 py-3 font-bold text-slate-950"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  /* =========================================
     ERROR SCREEN
  ========================================= */

  if (
    error ||
    !profile ||
    profile.id !== activeUser.id
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#040914] p-5">
        <div className="w-full max-w-sm rounded-3xl border border-red-400/20 bg-[#0a1728] p-6 text-center">
          <AlertCircle
            size={36}
            className="mx-auto text-red-300"
          />

          <h2 className="mt-4 font-bold text-white">
            Profile Unavailable
          </h2>

          <p
            role="alert"
            className="mt-2 text-sm text-slate-400"
          >
            {error || "Please refresh your profile."}
          </p>

          <button
            type="button"
            onClick={() =>
              setRefreshKey((value) => value + 1)
            }
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 py-3 font-bold text-slate-950"
          >
            <RefreshCw size={17} />

            Try Again
          </button>
        </div>
      </div>
    );
  }

  /* =========================================
     REAL PROFILE DATA
  ========================================= */

  const fullName =
    profile.fullLegalName || "";

  const email =
    activeUser.email ||
    profile.email ||
    "";

  const publicUid =
    profile.publicUid || "";

  const mobileNumber =
    activeUser.phone ||
    profile.mobileNumber ||
    "";

  const fullAddress = [
    profile.cityVillage,
    profile.districtName,
    profile.stateName,
    profile.pinCode,
  ]
    .filter(Boolean)
    .join(", ");

  /* =========================================
     AUTH VERIFICATION STATUS
  ========================================= */

  const emailVerified = Boolean(
    activeUser.email &&
    activeUser.email_confirmed_at
  );

  const mobileVerified = Boolean(
    activeUser.phone &&
    activeUser.phone_confirmed_at
  );

  /* =========================================
     TRUSTED KYC BACKEND INTEGRATION

     Future server-controlled verification
     values will be connected here.

     Do not use editable user metadata
     as proof of verification.
  ========================================= */

  const panStatus = "unavailable";

  const faceStatus = "unavailable";

  const addressStatus = fullAddress
    ? "unavailable"
    : "missing";

  const verifiedProfilePhoto = null;

  const identityVerified =
    panStatus === "verified" &&
    faceStatus === "verified";

  /* =========================================
     PAGE UI
  ========================================= */

  return (
    <div
      className="
        min-h-screen
        bg-[#040914]
        text-white
      "
    >
      {/* APP HEADER */}

      <header
        className="
          sticky top-0 z-30
          border-b border-white/[0.07]
          bg-[#050b16]/95
          backdrop-blur-xl
        "
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() =>
                navigate("/app/profile")
              }
              aria-label="Back to profile"
              className="
                flex h-11 w-11
                items-center justify-center
                rounded-2xl
                border border-white/10
                bg-white/5
                text-white
              "
            >
              <ArrowLeft size={20} />
            </motion.button>

            <div>
              <h1 className="text-base font-extrabold">
                Personal Information
              </h1>

              <p className="mt-0.5 text-[11px] text-slate-400">
                Identity & contact details
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            aria-label="Refresh information"
            onClick={() =>
              setRefreshKey((value) => value + 1)
            }
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-2xl
              border border-emerald-400/15
              bg-emerald-400/10
              text-emerald-300
            "
          >
            <RefreshCw size={18} />
          </motion.button>
        </div>
      </header>

      {/* MAIN CONTENT */}

      <motion.main
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="
          mx-auto w-full max-w-2xl
          space-y-5
          px-4 pb-16 pt-5
        "
      >
        {/* =====================================
            PREMIUM IDENTITY CARD
        ===================================== */}

        <motion.section
          variants={itemVariants}
          className="
            relative isolate overflow-hidden
            rounded-[30px]
            border border-emerald-300/20
            bg-gradient-to-br
            from-[#063a39]
            via-[#09223a]
            to-[#081425]
            px-5 py-6
            text-center
            shadow-[0_20px_50px_rgba(0,0,0,0.28)]
          "
        >
          {/* Decorative elements */}

          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute
              -right-20 -top-20
              -z-10 h-56 w-56
              rounded-full
              border border-emerald-300/10
            "
          />

          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute
              -bottom-24 -left-20
              -z-10 h-64 w-64
              rounded-full
              bg-emerald-400/10 blur-3xl
            "
          />

          <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-400/10 px-3 py-1.5">
            <Sparkles
              size={12}
              className="text-amber-300"
            />

            <span className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-amber-200">
              SPL LEADX IDENTITY
            </span>
          </div>

          {/* PROFILE PHOTO */}

          <div className="relative mx-auto w-fit">
            <div
              className="
                rounded-full
                bg-gradient-to-br
                from-emerald-300
                via-teal-400
                to-sky-500
                p-[3px]
                shadow-[0_0_35px_rgba(16,185,129,0.2)]
              "
            >
              <div className="rounded-full bg-[#071727] p-[5px]">
                {verifiedProfilePhoto &&
                identityVerified &&
                !photoError ? (
                  <img
                    src={verifiedProfilePhoto}
                    alt="Verified identity"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setPhotoError(true)
                    }
                    className="
                      h-24 w-24 rounded-full
                      object-cover
                      sm:h-28 sm:w-28
                    "
                  />
                ) : (
                  <div
                    className="
                      flex h-24 w-24
                      items-center justify-center
                      rounded-full
                      bg-gradient-to-br
                      from-amber-200
                      via-yellow-400
                      to-orange-500
                      text-3xl font-black
                      text-slate-950
                      sm:h-28 sm:w-28
                    "
                  >
                    {getInitials(fullName)}
                  </div>
                )}
              </div>
            </div>

            <div
              className="
                absolute bottom-1 right-1
                flex h-8 w-8
                items-center justify-center
                rounded-full
                border-2 border-[#09223a]
                bg-[#102c3f]
              "
            >
              {identityVerified ? (
                <BadgeCheck
                  size={19}
                  className="text-emerald-300"
                />
              ) : (
                <Lock
                  size={15}
                  className="text-amber-300"
                />
              )}
            </div>
          </div>

          {/* USER NAME */}

          <div className="mt-5 flex items-center justify-center gap-2">
            <h2 className="break-words text-2xl font-black tracking-tight text-white">
              {fullName || "SPL LEADX Member"}
            </h2>

            {identityVerified && (
              <BadgeCheck
                size={22}
                className="shrink-0 text-emerald-300"
              />
            )}
          </div>

          <p className="mt-2 break-all text-sm text-slate-300">
            {maskEmail(email)}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/20 bg-teal-400/10 px-3 py-1.5 text-[11px] font-semibold text-teal-200">
              <Shield size={14} />

              SPL LEADX Member
            </span>

            {identityVerified && (
              <VerificationBadge status="verified" />
            )}
          </div>

          {/* PHOTO INFORMATION */}

          <div className="mt-5 flex items-start justify-center gap-2 border-t border-white/10 pt-4">
            <ScanFace
              size={16}
              className="mt-0.5 shrink-0 text-slate-400"
            />

            <p className="text-xs leading-relaxed text-slate-400">
              {verifiedProfilePhoto &&
              identityVerified
                ? "Your profile photo comes from your verified identity."
                : "Your verified selfie can appear here after face verification and your consent."}
            </p>
          </div>
        </motion.section>

        {/* =====================================
            PERSONAL INFORMATION
        ===================================== */}

        <SectionHeading
          title="Personal Details"
          description="Your registered identity information."
        />

        <div className="space-y-3">
          <InformationRow
            icon={UserRound}
            label="Full Legal Name"
            value={fullName}
            status={
              !fullName
                ? "missing"
                : panStatus
            }
          />

          <InformationRow
            icon={Mail}
            label="Email Address"
            value={email}
            status={
              !email
                ? "missing"
                : emailVerified
                ? "verified"
                : "unverified"
            }
          />

          <InformationRow
            icon={Fingerprint}
            label="Public UID"
            value={publicUid}
            status={
              publicUid
                ? "locked"
                : "unavailable"
            }
            isUID={true}
            copied={copied}
            onCopy={handleCopyUID}
          />

          {copyError && (
            <p
              role="alert"
              className="px-2 text-xs text-amber-300"
            >
              {copyError}
            </p>
          )}
        </div>

        {/* =====================================
            CONTACT INFORMATION
        ===================================== */}

        <SectionHeading
          title="Contact Information"
          description="Your registered mobile number and residential address."
        />

        <div className="space-y-3">
          <InformationRow
            icon={Phone}
            label="Mobile Number"
            value={mobileNumber}
            status={
              !mobileNumber
                ? "missing"
                : mobileVerified
                ? "verified"
                : "unverified"
            }
          />

          <InformationRow
            icon={MapPin}
            label="Residential Address"
            value={fullAddress}
            status={addressStatus}
          />
        </div>

        {/* =====================================
            IDENTITY VERIFICATION
        ===================================== */}

        <SectionHeading
          title="Identity Verification"
          description="Review your PAN and face verification status."
        />

        <motion.section
          variants={itemVariants}
          className="
            space-y-3 rounded-3xl
            border border-white/[0.07]
            bg-gradient-to-br
            from-[#0b1e31]
            to-[#071321]
            p-4
          "
        >
          <VerificationRow
            icon={CreditCard}
            title="PAN Verification"
            description="Step 01 · Legal identity"
            status={panStatus}
          />

          <VerificationRow
            icon={ScanFace}
            title="Face Verification"
            description="Step 02 · Live face match"
            status={faceStatus}
          />

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() =>
              navigate("/app/profile/kyc")
            }
            className="
              flex w-full
              items-center justify-center
              gap-2 rounded-2xl
              border border-emerald-400/20
              bg-emerald-400/10
              px-4 py-3.5
              text-sm font-bold
              text-emerald-300
              transition-all duration-300
              hover:bg-emerald-400/20
            "
          >
            <ShieldCheck size={18} />

            View KYC Verification

            <ChevronRight size={17} />
          </motion.button>
        </motion.section>

        {/* =====================================
            READ ONLY INFORMATION
        ===================================== */}

        <motion.section
          variants={itemVariants}
          className="
            rounded-3xl
            border border-amber-300/15
            bg-gradient-to-br
            from-amber-400/[0.07]
            to-amber-400/[0.025]
            p-5
          "
        >
          <div className="flex items-start gap-3">
            <div
              className="
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-2xl
                border border-amber-300/20
                bg-amber-400/10
                text-amber-300
              "
            >
              <Lock size={20} />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-extrabold text-amber-200">
                Read-only Information
              </h2>

              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Your personal details cannot be
                edited from this page. If any
                information is incorrect, contact
                our support team for assistance.
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() =>
              navigate("/app/support")
            }
            className="
              mt-4 flex w-full
              items-center justify-center
              gap-2 rounded-xl
              border border-amber-300/20
              bg-amber-400/10
              py-3
              text-sm font-bold
              text-amber-300
              transition hover:bg-amber-400/15
            "
          >
            <Headset size={17} />

            Contact Support

            <ChevronRight size={16} />
          </motion.button>
        </motion.section>

        {/* =====================================
            ACCOUNT SECURITY
        ===================================== */}

        <motion.button
          variants={itemVariants}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={() =>
            navigate("/app/security")
          }
          className="
            flex w-full
            items-center gap-3
            rounded-2xl
            border border-white/[0.07]
            bg-[#091727]
            p-4 text-left
          "
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300">
            <ShieldCheck size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-white">
              Account Security
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Manage password and security settings
            </p>
          </div>

          <ChevronRight
            size={18}
            className="text-slate-400"
          />
        </motion.button>

        {/* FOOTER */}

        <motion.footer
          variants={itemVariants}
          className="pt-3 text-center"
        >
          <div className="flex items-center justify-center gap-1.5 text-slate-500">
            <Lock size={12} />

            <span className="text-[11px]">
              SPL LEADX · Personal Information
            </span>
          </div>
        </motion.footer>
      </motion.main>
    </div>
  );
}
