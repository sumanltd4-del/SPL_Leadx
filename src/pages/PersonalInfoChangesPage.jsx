import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";

import {
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronRight,
  Copy,
  CreditCard,
  Fingerprint,
  Headphones,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Phone,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  Sparkles,
  UserRound,
  AlertCircle,
  CircleCheck,
} from "lucide-react";

import {
  useAuth,
} from "../context/AuthContext";

import {
  supabase,
  isSupabaseConfigured,
} from "../lib/supabase";

import {
  fetchMyAddress,
  submitUserAddress,
} from "../services/addressService";

import AddressForm from
  "../components/AddressForm";

import AddressConfirmationModal from
  "../components/AddressConfirmationModal";

import VerifiedAddressCard from
  "../components/VerifiedAddressCard";

/* =========================================
   CONFIGURATION
========================================= */

const KYC_ENABLED =
  import.meta.env.VITE_KYC_ENABLED === "true";

const EMPTY_KYC = {
  pan: "unavailable",
  face: "locked",
  registeredName: "",
};

/* =========================================
   EMAIL MASKING
========================================= */

function maskEmail(email) {
  if (typeof email !== "string") {
    return "Email unavailable";
  }

  const parts = email.trim().split("@");

  const [name, domain] = parts;

  if (
    parts.length !== 2 ||
    !name ||
    !domain
  ) {
    return "Email unavailable";
  }

  if (name.length <= 2) {
    return `xxx@${domain}`;
  }

  if (name.length <= 4) {
    return `${name[0]}xxx@${domain}`;
  }

  return (
    name.slice(0, 2) +
    "xxx" +
    name.slice(-2) +
    "@" +
    domain
  );
}

/* =========================================
   PROFILE INITIALS
========================================= */

function getInitials(name) {
  if (!name) return "S";

  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) return "S";

  if (words.length === 1) {
    return words[0].charAt(0).toUpperCase();
  }

  return (
    words[0].charAt(0) +
    words[words.length - 1].charAt(0)
  ).toUpperCase();
}

/* =========================================
   MOBILE NUMBER FORMAT
========================================= */

function formatMobile(value) {
  if (!value) return "Not added";

  const digits = String(value).replace(
    /\D/g,
    ""
  );

  if (
    digits.length === 12 &&
    digits.startsWith("91")
  ) {
    return (
      "+91 " +
      digits.slice(2, 7) +
      " " +
      digits.slice(7)
    );
  }

  if (digits.length === 10) {
    return (
      "+91 " +
      digits.slice(0, 5) +
      " " +
      digits.slice(5)
    );
  }

  return String(value);
}

function normalizePhone(value) {
  const digits = String(value || "")
    .replace(/\D/g, "");

  return digits.length === 10
    ? `91${digits}`
    : digits;
}

/* =========================================
   PROFILE LOADING SCREEN
========================================= */

function ProfileLoading() {
  return (
    <div
      role="status"
      className="
        flex min-h-[100dvh]
        flex-col items-center
        justify-center gap-4
        bg-[#050b15] text-white
      "
    >
      <div
        className="
          flex h-20 w-20
          items-center justify-center
          rounded-[26px]
          border border-emerald-400/15
          bg-emerald-400/[0.06]
        "
      >
        <LoaderCircle
          size={34}
          className="
            animate-spin
            text-emerald-300
            motion-reduce:animate-none
          "
        />
      </div>

      <p className="text-sm text-slate-400">
        Loading your personal information...
      </p>
    </div>
  );
}

/* =========================================
   VERIFICATION BADGE
========================================= */

function StatusBadge({
  verified = false,
  label,
}) {
  return (
    <span
      className={`
        inline-flex shrink-0
        items-center gap-1
        rounded-full border
        px-2.5 py-1.5
        text-[10px] font-bold
        ${
          verified
            ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
            : "border-amber-400/20 bg-amber-400/10 text-amber-300"
        }
      `}
    >
      {verified ? (
        <BadgeCheck size={14} />
      ) : (
        <AlertCircle size={13} />
      )}

      {label || (
        verified ? "Verified" : "Unverified"
      )}
    </span>
  );
}

/* =========================================
   PERSONAL INFORMATION ROW
========================================= */

function InformationRow({
  icon: Icon,
  label,
  value,
  badge,
  children,
}) {
  return (
    <div
      className="
        flex items-start gap-3
        border-b border-white/[0.06]
        px-4 py-5
        last:border-b-0
        sm:px-5
      "
    >
      <div
        className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-[14px]
          border border-cyan-400/10
          bg-cyan-400/[0.06]
          text-cyan-300
        "
      >
        <Icon
          size={19}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div
          className="
            flex flex-wrap items-center
            justify-between gap-2
          "
        >
          <p
            className="
              flex items-center gap-1.5
              text-xs font-medium
              text-slate-400
            "
          >
            {label}

            <LockKeyhole
              size={11}
              aria-label="Read-only"
            />
          </p>

          {badge}
        </div>

        <p
          className="
            mt-2 break-words
            text-[15px] font-semibold
            leading-6 text-slate-100
          "
        >
          {value}
        </p>

        {children}
      </div>
    </div>
  );
}

/* =========================================
   KYC STEP COMPONENT
========================================= */

function KYCStep({
  number,
  icon: Icon,
  title,
  status,
}) {
  const statuses = {
    verified: {
      label: "Verified",
      color: "text-emerald-300",
    },

    pending: {
      label: "Under review",
      color: "text-amber-300",
    },

    rejected: {
      label: "Rejected",
      color: "text-red-300",
    },

    required: {
      label: "Required",
      color: "text-cyan-300",
    },

    locked: {
      label: "Locked",
      color: "text-slate-400",
    },

    unavailable: {
      label: "Unavailable",
      color: "text-slate-400",
    },
  };

  const config =
    statuses[status] || statuses.unavailable;

  const verified = status === "verified";

  return (
    <div
      className="
        flex items-center
        justify-between gap-3
        rounded-2xl
        border border-white/[0.06]
        bg-black/10 p-4
      "
    >
      <div className="flex items-center gap-3">
        <div
          className={`
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-2xl border
            ${
              verified
                ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                : "border-white/10 bg-white/[0.04] text-slate-300"
            }
          `}
        >
          {verified ? (
            <CircleCheck size={21} />
          ) : (
            <Icon size={21} />
          )}
        </div>

        <div>
          <p
            className="
              text-[10px] font-semibold
              uppercase tracking-widest
              text-slate-500
            "
          >
            Step {number}
          </p>

          <p
            className="
              mt-1 text-sm
              font-semibold text-white
            "
          >
            {title}
          </p>
        </div>
      </div>

      <span
        className={`
          text-right text-[11px]
          font-semibold ${config.color}
        `}
      >
        {config.label}
      </span>
    </div>
  );
}

/* =========================================
   MAIN AUTHENTICATED PAGE
========================================= */

function PersonalProfile({ user }) {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const copyTimer = useRef(null);
  const submissionLock = useRef(false);
  const addressRequest = useRef(0);
  const mounted = useRef(false);
  const confirmedSubmission = useRef(false);

  const [profile, setProfile] =
    useState(null);

  const [profileLoading, setProfileLoading] =
    useState(true);

  const [profileError, setProfileError] =
    useState("");

  const [reload, setReload] =
    useState(0);

  const [copyStatus, setCopyStatus] =
    useState("");

  const [kyc, setKyc] =
    useState(EMPTY_KYC);

  const [kycLoading, setKycLoading] =
    useState(KYC_ENABLED);

  const [address, setAddress] =
    useState(undefined);

  const [addressLoading, setAddressLoading] =
    useState(true);

  const [addressError, setAddressError] =
    useState("");

  const [showAddressForm, setShowAddressForm] =
    useState(false);

  const [reviewAddress, setReviewAddress] =
    useState(null);

  const [submitting, setSubmitting] =
    useState(false);

  const [submitError, setSubmitError] =
    useState("");

  const [notice, setNotice] =
    useState("");

  /* =====================================
     COMPONENT LIFECYCLE
  ===================================== */

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;

      addressRequest.current += 1;

      if (copyTimer.current) {
        clearTimeout(copyTimer.current);
      }
    };
  }, []);

  /* =====================================
     LOAD PROFILE
  ===================================== */

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setProfileLoading(true);
      setProfileError("");

      try {
        if (!supabase || !isSupabaseConfigured) {
          throw new Error();
        }

        const { data, error } = await supabase
          .from("profiles")
          .select(`
            id,
            public_uid,
            full_legal_name,
            verified_legal_name,
            email,
            email_verified,
            mobile_number,
            mobile_verified
          `)
          .eq("id", user.id)
          .single();

        if (
          error ||
          !data ||
          data.id !== user.id
        ) {
          throw new Error();
        }

        if (!cancelled) {
          let verifiedBySms = false;
          if (data.mobile_verified && data.mobile_number) {
            try {
              const check = await supabase.functions.invoke("mobile-otp", {
                body: { action: "status" }
              });
              verifiedBySms = !check.error && check.data?.verified === true;
            } catch { /* Keep the original Auth check available. */ }
          }
          if (!cancelled) setProfile({ ...data, verifiedBySms });
        }
      } catch {
        if (!cancelled) {
          setProfileError(
            "Unable to load your personal information."
          );
        }
      } finally {
        if (!cancelled) {
          setProfileLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [user.id, reload]);

  /* =====================================
     LOAD TRUSTED KYC STATUS
  ===================================== */

  useEffect(() => {
    let cancelled = false;

    async function loadKyc() {
      if (
        !KYC_ENABLED ||
        !supabase ||
        !isSupabaseConfigured
      ) {
        setKyc(EMPTY_KYC);
        setKycLoading(false);
        return;
      }

      setKycLoading(true);

      try {
        const { data, error } =
          await supabase.functions.invoke(
            "kyc-status",
            {
              body: {},
            }
          );

        if (
          error ||
          !data ||
          data.user_id !== user.id
        ) {
          throw new Error();
        }

        const allowed = [
          "verified",
          "pending",
          "required",
          "rejected",
          "unavailable",
        ];

        const pan = allowed.includes(
          data.pan_status
        )
          ? data.pan_status
          : "unavailable";

        const face =
          pan === "verified" &&
          allowed.includes(data.face_status)
            ? data.face_status
            : "locked";

        if (!cancelled) {
          setKyc({
            pan,
            face,

            registeredName:
              pan === "verified" &&
              typeof data.registered_name === "string"
                ? data.registered_name.trim()
                : "",
          });
        }
      } catch {
        if (!cancelled) {
          setKyc(EMPTY_KYC);
        }
      } finally {
        if (!cancelled) {
          setKycLoading(false);
        }
      }
    }

    loadKyc();

    return () => {
      cancelled = true;
    };
  }, [user.id, reload]);

  /* =====================================
     LOAD RESIDENTIAL ADDRESS
  ===================================== */

  async function loadAddress() {
    const requestId = ++addressRequest.current;

    setAddressLoading(true);
    setAddressError("");

    try {
      const data = await fetchMyAddress();

      if (
        !mounted.current ||
        requestId !== addressRequest.current
      ) {
        return;
      }

      if (
        confirmedSubmission.current &&
        data === null
      ) {
        throw new Error();
      }

      setAddress(data);

      if (data) {
        confirmedSubmission.current = true;
        setShowAddressForm(false);
        setReviewAddress(null);
      }
    } catch {
      if (
        mounted.current &&
        requestId === addressRequest.current
      ) {
        setAddressError(
          "Unable to retrieve your address."
        );

        setAddress(undefined);
      }
    } finally {
      if (
        mounted.current &&
        requestId === addressRequest.current
      ) {
        setAddressLoading(false);
      }
    }
  }

  useEffect(() => {
    loadAddress();
  }, [user.id]);

  /* =====================================
     COPY PUBLIC UID
  ===================================== */

  async function copyPublicUid() {
    if (!profile?.public_uid) return;

    try {
      await navigator.clipboard.writeText(
        profile.public_uid
      );

      setCopyStatus("Copied");
    } catch {
      setCopyStatus(
        "Select the UID to copy manually."
      );
    }

    if (copyTimer.current) {
      clearTimeout(copyTimer.current);
    }

    copyTimer.current = setTimeout(() => {
      setCopyStatus("");
    }, 3000);
  }

  /* =====================================
     ADDRESS REVIEW
  ===================================== */

  function openAddressReview(value) {
    if (
      address !== null ||
      submitting ||
      confirmedSubmission.current
    ) {
      return;
    }

    setSubmitError("");
    setReviewAddress(value);
  }

  /* =====================================
     SECURE ADDRESS SUBMISSION
  ===================================== */

  async function confirmAddress(
    value,
    confirmed
  ) {
    if (
      confirmed !== true ||
      submissionLock.current ||
      confirmedSubmission.current ||
      address !== null ||
      !reviewAddress
    ) {
      return;
    }

    submissionLock.current = true;
    setSubmitting(true);
    setSubmitError("");
    setNotice("");

    try {
      const { data, error } =
        await supabase.auth.getUser();

      if (
        error ||
        data?.user?.id !== user.id
      ) {
        throw new Error(
          "Your session has changed. Please sign in again."
        );
      }

      await submitUserAddress(value, true);

      confirmedSubmission.current = true;

      if (!mounted.current) return;

      setReviewAddress(null);
      setShowAddressForm(false);
      setAddress(undefined);

      setNotice(
        "Address submitted successfully. Verification is pending."
      );

      await loadAddress();
    } catch (error) {
      if (!mounted.current) return;

      const message = error?.message || "";

      if (
        message.includes("already been submitted")
      ) {
        confirmedSubmission.current = true;

        setReviewAddress(null);
        setShowAddressForm(false);

        setNotice(
          "Your address has already been submitted."
        );

        await loadAddress();
      } else if (
        message.includes("Unable to confirm") ||
        message.includes("Failed to fetch")
      ) {
        setReviewAddress(null);
        setShowAddressForm(false);

        setNotice(
          "Submission could not be confirmed. Check your saved address before trying again."
        );

        await loadAddress();
      } else {
        setSubmitError(
          message ||
          "Unable to submit your address."
        );
      }
    } finally {
      submissionLock.current = false;

      if (mounted.current) {
        setSubmitting(false);
      }
    }
  }

  /* =====================================
     LOADING & ERROR
  ===================================== */

  if (profileLoading) {
    return <ProfileLoading />;
  }

  if (profileError || !profile) {
    return (
      <main
        className="
          flex min-h-[100dvh]
          items-center justify-center
          bg-[#050b15] p-5
        "
      >
        <div
          role="alert"
          className="
            w-full max-w-md
            rounded-3xl
            border border-red-400/15
            bg-[#0a1727] p-6
            text-center
          "
        >
          <AlertCircle
            size={40}
            className="mx-auto text-red-300"
          />

          <h1 className="mt-4 text-lg font-bold text-white">
            Unable to load profile
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Please check your connection and try again.
          </p>

          <button
            type="button"
            onClick={() => {
              setReload((value) => value + 1);
              loadAddress();
            }}
            className="
              mt-5 flex w-full
              items-center justify-center
              gap-2 rounded-xl
              bg-emerald-400 p-3
              font-semibold text-slate-950
            "
          >
            <RefreshCw size={17} />
            Try Again
          </button>
        </div>
      </main>
    );
  }

  /* =====================================
     TRUSTED DISPLAY VALUES
  ===================================== */

  const fullName =
    kyc.registeredName ||
    profile.verified_legal_name?.trim() ||
    profile.full_legal_name?.trim() ||
    "Name not available";

  const email =
    user.email || profile.email || "";

  const emailVerified = Boolean(
    user.email_confirmed_at &&
    user.email &&
    profile.email_verified === true &&
    profile.email?.trim().toLowerCase() ===
      user.email.trim().toLowerCase()
  );

  const mobile =
    profile.mobile_number || "";

  const mobileVerified = Boolean(
    profile.mobile_verified === true &&
    (profile.verifiedBySms || (user.phone_confirmed_at &&
    user.phone &&
    mobile &&
    normalizePhone(user.phone) ===
      normalizePhone(mobile)))
  );

  const panVerified =
    kyc.pan === "verified";

  const faceVerified =
    kyc.face === "verified";

  const completeKyc =
    panVerified && faceVerified;

  const completedSteps =
    Number(panVerified) +
    Number(faceVerified);

  /*
    Private verified selfie will be connected
    after the trusted backend provides a
    consent-approved photo URL.

    Never use editable user metadata here.
  */

  const verifiedPhoto = null;

  return (
    <main
      className="
        relative min-h-[100dvh]
        overflow-x-hidden
        bg-[#050b15] text-white
      "
    >
      {/* Background lighting */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          inset-x-0 top-0 h-[450px]
          bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.08),transparent_70%)]
        "
      />

      {/* Header */}

      <header
        className="
          sticky top-0 z-30
          border-b border-white/[0.06]
          bg-[#050b15]/90
          backdrop-blur-xl
        "
      >
        <div
          className="
            mx-auto flex min-h-[68px]
            max-w-2xl items-center
            justify-between gap-3
            px-4
          "
        >
          <Link
            to="/app/profile"
            aria-label="Back to profile"
            className="
              flex h-11 w-11
              items-center justify-center
              rounded-2xl
              border border-white/10
              bg-white/[0.04]
              text-slate-200
              transition-colors
              hover:bg-white/10
            "
          >
            <ArrowLeft size={20} />
          </Link>

          <h1
            className="
              text-[17px] font-bold
              tracking-tight
            "
          >
            Personal Information
          </h1>

          <Link
            to="/app/support"
            aria-label="Help and support"
            className="
              flex h-11 w-11
              items-center justify-center
              rounded-2xl
              border border-emerald-400/15
              bg-emerald-400/[0.06]
              text-emerald-300
            "
          >
            <Headphones size={20} />
          </Link>
        </div>
      </header>

      <motion.div
        initial={
          reduceMotion
            ? false
            : { opacity: 0, y: 12 }
        }
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="
          relative mx-auto
          max-w-2xl space-y-6
          px-4 pb-24 pt-5
          sm:px-6
        "
      >
        {/* =================================
            PREMIUM IDENTITY CARD
        ================================= */}

        <section
          className="
            relative overflow-hidden
            rounded-[28px]
            border border-emerald-400/15
            bg-gradient-to-br
            from-[#07302e]
            via-[#081b30]
            to-[#071222]
            px-5 py-7
            text-center
            shadow-[0_16px_50px_rgba(0,0,0,0.25)]
          "
        >
          <div
            aria-hidden="true"
            className="
              absolute inset-x-0 top-0
              h-px bg-gradient-to-r
              from-transparent
              via-emerald-300/60
              to-transparent
            "
          />

          <div
            aria-hidden="true"
            className="
              absolute -right-16 -top-16
              h-48 w-48 rounded-full
              bg-cyan-400/10 blur-3xl
            "
          />

          <div className="relative">
            <div
              className="
                inline-flex items-center
                gap-1.5 rounded-full
                border border-amber-300/20
                bg-amber-300/[0.06]
                px-3 py-1.5
                text-[10px] font-bold
                uppercase tracking-[0.2em]
                text-amber-200
              "
            >
              <Sparkles size={12} />
              SPL LEADX MEMBER
            </div>

            {/* Profile photo */}

            <div
              className="
                relative mx-auto mt-6
                h-[112px] w-[112px]
              "
            >
              <div
                className={`
                  h-full w-full
                  rounded-full p-[3px]
                  ${
                    completeKyc
                      ? "bg-gradient-to-br from-emerald-300 via-teal-400 to-cyan-400"
                      : "bg-gradient-to-br from-amber-200 via-yellow-400 to-orange-500"
                  }
                `}
              >
                <div
                  className="
                    h-full w-full
                    rounded-full
                    bg-[#081727] p-1
                  "
                >
                  {verifiedPhoto && completeKyc ? (
                    <img
                      src={verifiedPhoto}
                      alt="Verified profile"
                      referrerPolicy="no-referrer"
                      className="
                        h-full w-full
                        rounded-full object-cover
                      "
                    />
                  ) : (
                    <div
                      className="
                        flex h-full w-full
                        items-center justify-center
                        rounded-full
                        bg-gradient-to-br
                        from-amber-200
                        via-yellow-400
                        to-orange-500
                        text-3xl font-extrabold
                        text-[#141007]
                      "
                    >
                      {getInitials(fullName)}
                    </div>
                  )}
                </div>
              </div>

              <div
                className="
                  absolute bottom-0 right-0
                  flex h-9 w-9
                  items-center justify-center
                  rounded-full
                  border-[3px]
                  border-[#081727]
                  bg-[#102b39]
                "
              >
                {completeKyc ? (
                  <BadgeCheck
                    size={21}
                    className="text-emerald-300"
                  />
                ) : (
                  <LockKeyhole
                    size={16}
                    className="text-amber-300"
                  />
                )}
              </div>
            </div>

            {/* Name */}

            <h2
              className="
                mt-5 break-words
                text-[24px] font-bold
                tracking-tight text-white
              "
            >
              {fullName}
            </h2>

            {/* Masked email */}

            <p
              className="
                mt-1.5 break-all
                text-sm text-slate-300
              "
            >
              {maskEmail(email)}
            </p>

            <div className="mt-4">
              {kycLoading ? (
                <span className="text-xs text-slate-400">
                  Checking KYC status...
                </span>
              ) : (
                <StatusBadge
                  verified={completeKyc}
                  label={
                    completeKyc
                      ? "KYC Verified"
                      : kyc.pan === "unavailable"
                        ? "KYC Unavailable"
                        : "KYC Incomplete"
                  }
                />
              )}
            </div>

            {/* Public UID */}

            <div
              className="
                mx-auto mt-6
                flex max-w-sm
                items-center justify-between
                gap-3 rounded-2xl
                border border-white/[0.08]
                bg-black/20
                px-4 py-3 text-left
              "
            >
              <div className="min-w-0">
                <p
                  className="
                    flex items-center gap-1.5
                    text-[10px] font-semibold
                    uppercase tracking-[0.16em]
                    text-slate-400
                  "
                >
                  <Fingerprint size={13} />
                  Public UID
                </p>

                <p
                  className="
                    mt-1.5 select-all
                    break-all font-mono
                    text-[13px] font-semibold
                    text-cyan-200
                  "
                >
                  {profile.public_uid ||
                    "Unavailable"}
                </p>
              </div>

              <button
                type="button"
                onClick={copyPublicUid}
                disabled={!profile.public_uid}
                aria-label="Copy public UID"
                className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl
                  border border-emerald-400/20
                  bg-emerald-400/10
                  text-emerald-300
                  transition-all
                  active:scale-95
                  disabled:opacity-40
                "
              >
                {copyStatus === "Copied" ? (
                  <Check size={19} />
                ) : (
                  <Copy size={18} />
                )}
              </button>
            </div>

            <p
              role="status"
              className="
                mt-2 text-xs
                text-emerald-300
              "
            >
              {copyStatus}
            </p>

            <p
              className="
                mt-3 text-[11px]
                leading-5 text-slate-400
              "
            >
              Profile photos are managed through
              identity verification.
            </p>
          </div>
        </section>

        {/* =================================
            PERSONAL DETAILS
        ================================= */}

        <section>
          <div
            className="
              mb-4 flex items-center
              justify-between gap-3
            "
          >
            <h2 className="text-lg font-bold">
              Personal Details
            </h2>

            <span
              className="
                inline-flex items-center
                gap-1.5 rounded-full
                border border-white/[0.08]
                bg-white/[0.04]
                px-3 py-1.5
                text-[11px] text-slate-400
              "
            >
              <LockKeyhole size={12} />
              Read-only
            </span>
          </div>

          <div
            className="
              overflow-hidden
              rounded-[22px]
              border border-white/[0.08]
              bg-gradient-to-br
              from-[#0b1c2e]
              to-[#071220]
            "
          >
            <InformationRow
              icon={UserRound}
              label="Full Name"
              value={fullName}
              badge={
                <StatusBadge
                  verified={
                    panVerified &&
                    Boolean(kyc.registeredName)
                  }
                  label={
                    panVerified &&
                    kyc.registeredName
                      ? "PAN Verified"
                      : "Not verified"
                  }
                />
              }
            />

            <InformationRow
              icon={Mail}
              label="Email Address"
              value={maskEmail(email)}
              badge={
                <StatusBadge
                  verified={emailVerified}
                />
              }
            />

            <InformationRow
              icon={Fingerprint}
              label="Public UID"
              value={
                profile.public_uid ||
                "Unavailable"
              }
              badge={
                <span
                  className="
                    text-[11px] font-semibold
                    text-cyan-300
                  "
                >
                  System assigned
                </span>
              }
            />

            <InformationRow
              icon={Phone}
              label="Mobile Number"
              value={formatMobile(mobile)}
              badge={
                <StatusBadge
                  verified={mobileVerified}
                  label={
                    mobileVerified
                      ? "Verified"
                      : mobile
                        ? "Unverified"
                        : "Not added"
                  }
                />
              }
            >
              {!mobileVerified && (
                <MobileOtp key={user.id} hasMobile={Boolean(mobile)}
                  onVerified={() => setReload(value => value + 1)} />
              )}
            </InformationRow>
          </div>
        </section>

        {/* =================================
            RESIDENTIAL ADDRESS
        ================================= */}

        <section>
          <h2 className="mb-4 text-lg font-bold">
            Address Information
          </h2>

          {notice && (
            <div
              role="status"
              className="
                mb-4 rounded-2xl
                border border-cyan-400/15
                bg-cyan-400/[0.06]
                p-4 text-sm leading-6
                text-cyan-200
              "
            >
              {notice}
            </div>
          )}

          {showAddressForm &&
          address === null &&
          !addressLoading &&
          !addressError ? (
            <AddressForm
              loading={submitting}
              onReview={openAddressReview}
              onCancel={() => {
                if (submitting) return;

                setShowAddressForm(false);
                setReviewAddress(null);
                setSubmitError("");
              }}
            />
          ) : (
            <VerifiedAddressCard
              address={address}
              loading={addressLoading}
              error={addressError}
              onRetry={loadAddress}
              onAddAddress={() => {
                if (
                  address !== null ||
                  confirmedSubmission.current ||
                  submitting
                ) {
                  return;
                }

                setNotice("");
                setShowAddressForm(true);
              }}
              onContactSupport={() => {
                navigate("/app/support");
              }}
            />
          )}

          <AddressConfirmationModal
            open={Boolean(reviewAddress)}
            address={reviewAddress}
            loading={submitting}
            error={submitError}
            onConfirm={confirmAddress}
            onClose={() => {
              if (submitting) return;

              setReviewAddress(null);
              setSubmitError("");
            }}
          />
        </section>

        {/* =================================
            TWO STEP KYC
        ================================= */}

        <section
          className="
            rounded-[24px]
            border border-emerald-400/15
            bg-gradient-to-br
            from-[#09262b]
            via-[#091a2a]
            to-[#07121f]
            p-5
          "
        >
          <div
            className="
              flex items-center
              justify-between gap-3
            "
          >
            <div>
              <div
                className="
                  flex items-center gap-2
                  text-emerald-300
                "
              >
                <ShieldCheck size={21} />

                <h2 className="text-lg font-bold text-white">
                  KYC Verification
                </h2>
              </div>

              <p
                className="
                  mt-2 text-xs text-slate-400
                "
              >
                Two-step identity verification
              </p>
            </div>

            <div
              className="
                rounded-2xl
                border border-emerald-400/15
                bg-emerald-400/[0.07]
                px-3 py-2
                text-sm font-bold
                text-emerald-300
              "
            >
              {kycLoading ||
              kyc.pan === "unavailable"
                ? "—"
                : `${completedSteps}/2`}
            </div>
          </div>

          {/* Progress bar */}

          <div
            className="
              mt-5 h-1.5
              overflow-hidden rounded-full
              bg-white/[0.07]
            "
          >
            <motion.div
              initial={false}
              animate={{
                width: `${completedSteps * 50}%`,
              }}
              transition={{
                duration: reduceMotion ? 0 : 0.5,
              }}
              className="
                h-full rounded-full
                bg-gradient-to-r
                from-emerald-400
                to-cyan-300
              "
            />
          </div>

          <div className="mt-5 space-y-3">
            <KYCStep
              number="01"
              icon={CreditCard}
              title="PAN Verification"
              status={kyc.pan}
            />

            <KYCStep
              number="02"
              icon={ScanFace}
              title="Face Verification"
              status={kyc.face}
            />
          </div>

          <Link
            to="/app/profile/kyc"
            className="
              mt-5 flex min-h-[50px]
              w-full items-center
              justify-center gap-2
              rounded-2xl
              bg-gradient-to-r
              from-emerald-400
              to-teal-300
              px-4 py-3
              text-sm font-bold
              text-slate-950
              transition-all
              active:scale-[0.98]
            "
          >
            <ShieldCheck size={18} />

            {completeKyc ||
            kyc.pan === "unavailable"
              ? "View KYC Status"
              : "Continue KYC Verification"}

            <ChevronRight size={17} />
          </Link>
        </section>

        {/* =================================
            ACCOUNT PROTECTION
        ================================= */}

        <section
          className="
            flex items-start gap-3
            rounded-[20px]
            border border-white/[0.06]
            bg-white/[0.025]
            p-4
          "
        >
          <div
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl
              bg-amber-300/[0.08]
              text-amber-300
            "
          >
            <LockKeyhole size={19} />
          </div>

          <div>
            <h3 className="text-sm font-semibold">
              Protected Personal Information
            </h3>

            <p
              className="
                mt-2 text-xs leading-5
                text-slate-400
              "
            >
              Your personal details are read-only.
              If you notice incorrect information,
              please contact our support team.
            </p>

            <Link
              to="/app/support"
              className="
                mt-3 inline-flex
                items-center gap-1
                text-xs font-semibold
                text-emerald-300
              "
            >
              Contact Support
              <ChevronRight size={14} />
            </Link>
          </div>
        </section>
      </motion.div>
    </main>
  );
}

/* =========================================
   AUTHENTICATION GUARD
========================================= */

export default function PersonalInfoChangesPage() {
  const {
    user,
    loading,
  } = useAuth();

  if (loading) {
    return <ProfileLoading />;
  }

  if (!user?.id) {
    return <Navigate to="/login" replace />;
  }

  return (
    <PersonalProfile
      key={user.id}
      user={user}
    />
  );
}

function MobileOtp({ hasMobile, onVerified }) {
  const [mobile, setMobile] = useState("");
  const [requestId, setId] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [until, setUntil] = useState(0);
  const [retryAt, setRetryAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!requestId || !retryAt) return;
    const tick = () => setSeconds(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [requestId, retryAt]);
  const active = Boolean(requestId);
  useEffect(() => {
    if (!requestId) return;
    const timer = setTimeout(() => {
      setId(""); setOtp(""); setNotice("Code expired. Request a new code.");
    }, Math.max(0, until - Date.now()));
    return () => clearTimeout(timer);
  }, [requestId, until]);
  async function submit(retry = false) {
    if (busy || (retry && (!requestId || remaining < 1 || Date.now() < retryAt))) return;
    if (requestId && Date.now() >= until) {
      setId(""); setOtp(""); setNotice("Code expired. Request a new code."); return;
    }
    setBusy(true);
    setNotice("");
    try {
      const { data, error } = await supabase.functions.invoke("mobile-otp", {
        body: retry ? { action: "retry", requestId } : active ? { action: "verify", requestId, otp } : { action: "send", mobile }
      });
      if (error) {
        const result = await error.context?.json?.().catch(() => null);
        if (error.context?.status === 409) setId("");
        setNotice(result?.error || "Verification unavailable. Please try later.");
      } else if (retry && data?.resent) {
        setRemaining(data.remaining);
        setSeconds(60); setRetryAt(Date.now() + 60000);
        setNotice("New SMS requested. Enter the latest code.");
      } else if (!active && data?.requestId) {
        setRemaining(2);
        setSeconds(60); setRetryAt(Date.now() + 60000);
        setId(data.requestId);
        setUntil(Date.now() + 900000);
        setNotice("SMS requested. Enter the six-digit code within 15 minutes.");
      } else if (active && data?.verified === true) {
        onVerified();
      } else {
        setNotice("Unable to confirm verification.");
      }
    } catch {
      setNotice("Check your connection and try again.");
    } finally {
      setBusy(false); setOtp("");
    }
  }
  return (
    <div className="mt-3 space-y-2">
      {(active || !hasMobile) && (
        <input key={active ? "otp" : "mobile"} type="text" inputMode="numeric"
          autoComplete={active ? "one-time-code" : "tel-national"}
          aria-label={active ? "SMS verification code" : "Indian mobile number"}
          placeholder={active ? "6-digit SMS code" : "10-digit mobile number"}
          className="w-full rounded-xl border border-slate-600 bg-slate-900 px-3 py-3 text-white"
          value={active ? otp : mobile} disabled={busy}
          onChange={e => (active ? setOtp : setMobile)(e.target.value.replace(/\D/g, "").slice(0,active ? 6 : 10))} />
      )}
      <button type="button" onClick={() => submit(false)}
        disabled={busy || (active ? otp.length !== 6 : !hasMobile && !/^[6-9]\d{9}$/.test(mobile))}
        className="rounded-xl bg-cyan-400 px-4 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">
        {busy ? "Please wait…" : active ? "Verify OTP" : "Send OTP"}
      </button>
      {active && remaining > 0 && (
        <button type="button" disabled={busy || seconds > 0} onClick={() => submit(true)}
          className="ml-3 py-3 text-xs font-semibold text-cyan-300 disabled:text-slate-400">
          {seconds > 0 ? "Resend in " + seconds + "s" : "Resend SMS"}
        </button>
      )}
      <p className="text-xs leading-5 text-slate-400">Verify only your own number. Once verified, it cannot be changed.</p>
      <p role="status" className="text-xs leading-5 text-slate-300">{notice}</p>
    </div>
  );
}
