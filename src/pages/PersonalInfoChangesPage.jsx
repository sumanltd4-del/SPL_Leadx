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

import {useProfileAvatar} from "../hooks/useProfileAvatar";
import ProfilePhotoControl from "../components/ProfilePhotoControl";
import MaskedPanCard from "../components/MaskedPanCard";
import {manualIdentityStatus,manualReviewLabel} from "../utils/manualIdentityStatus";

import AddressForm from
  "../components/AddressForm";

import AddressConfirmationModal from
  "../components/AddressConfirmationModal";

import VerifiedAddressCard from
  "../components/VerifiedAddressCard";

/* =========================================
   CONFIGURATION
========================================= */

const EMPTY_KYC = {status:"unavailable",nameVerified:false,name:"",panMask:"",steps:0};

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
  const profilePhoto = useProfileAvatar(user.id);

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
    useState(true);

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
          // Read server-bound phone proof for this exact account; never infer verification
          // from local state, user metadata, or another session's OTP response.
          let mobileProof = null;
          try {
            const check = await supabase.rpc("spl_my_mobile_status");
            if (!check.error && check.data?.user_id === user.id &&
                typeof check.data.verified === "boolean" &&
                normalizePhone(check.data.mobile_number) === normalizePhone(data.mobile_number)) {
              mobileProof = check.data;
            }
          } catch { /* Fail closed; retry without changing the number or verification state. */ }
          if (!cancelled) setProfile({ ...data, mobileProof });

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

  useEffect(() => {
    let cancelled=false, sequence=0;
    async function loadKyc(){
      const request=++sequence;setKycLoading(true);
      try{const {data,error}=await supabase.rpc("spl_document_self",{p_action:"status"});
        if(!cancelled&&request===sequence)setKyc(error?EMPTY_KYC:manualIdentityStatus(data,user.id));
      }catch{if(!cancelled&&request===sequence)setKyc(EMPTY_KYC);}
      finally{if(!cancelled&&request===sequence)setKycLoading(false);}
    }
    loadKyc();
    const visible=()=>{if(document.visibilityState==="visible")loadKyc();};
    window.addEventListener("focus",visible);
    document.addEventListener("visibilitychange",visible);
    return()=>{cancelled=true;window.removeEventListener("focus",visible);document.removeEventListener("visibilitychange",visible);};
  },[user.id,reload]);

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
        confirmedSubmission.current = data.verification_status !== "verification_required";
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
    const visible=()=>{if(document.visibilityState==="visible"&&!submissionLock.current)loadAddress();};
    window.addEventListener("focus",visible);
    return()=>window.removeEventListener("focus",visible);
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
      !(address===null||address?.verification_status==="verification_required") ||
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
      !(address===null||address?.verification_status==="verification_required") ||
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
    kyc.name ||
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

  const mobileVerified = profile.mobileProof?.verified === true &&
    profile.mobileProof?.user_id === user.id;
  const mobileStatusUnavailable = !profile.mobileProof;


  const completeKyc=kyc.status==="approved";
  const nameVerified=!kycLoading&&kyc.nameVerified;
  const completedSteps=kyc.steps;
  const documentStep=completeKyc?"verified":kyc.status==="pending"?"pending":kyc.status==="rejected"?"rejected":kyc.status==="unavailable"?"unavailable":"required";
  const correctionAllowed=address===null||address?.verification_status==="verification_required";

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

        <MemberCard
          name={fullName}
          email={email}
          uid={profile.public_uid}
          photo={profilePhoto}
          uidAccount={user.id}
          complete={completeKyc}
          nameVerified={nameVerified}
          loading={kycLoading}
          status={kyc.status}
          copy={copyPublicUid}
          feedback={copyStatus}
        />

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
                  verified={nameVerified}
                  label={kycLoading?"Checking name…":nameVerified?"Verified · manual review":completeKyc?"Name review required":"Not verified"}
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

            {mobileStatusUnavailable ? (
              <div role="status" className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4">
                <p className="text-sm font-bold text-amber-200">Mobile verification status unavailable</p>
                <p className="mt-2 text-xs text-slate-300">We could not confirm this account’s current verification record. No number was changed.</p>
                <button type="button" onClick={() => setReload(value => value + 1)} className="mt-3 rounded-xl border border-white/15 px-4 py-2 text-sm font-bold">Check again</button>
              </div>
            ) : <MobileOtp key={user.id} registered={mobile} verified={mobileVerified}
              onVerified={() => setReload(value => value + 1)} />}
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
          correctionAllowed &&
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
                  !correctionAllowed ||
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
                PAN document and camera selfie · manual review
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
              kyc.status === "unavailable"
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
              title="PAN document review"
              status={documentStep}
            />

            <KYCStep
              number="02"
              icon={ScanFace}
              title="Camera selfie review"
              status={documentStep}
            />
          </div>

          {kyc.panMask&&!kycLoading&&<div className="mt-4"><MaskedPanCard mask={kyc.panMask} status={kyc.status} name={nameVerified?kyc.name:undefined} reviewedAt={kyc.reviewedAt}/></div>}
          <p className="mt-3 text-xs leading-5 text-slate-400">Approval means SPL LEADX manually reviewed both documents. It is not government PAN validation, biometric verification or a change to payout eligibility.</p>
          <button type="button" onClick={()=>setReload(x=>x+1)} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-cyan-200"><RefreshCw size={14}/>Refresh status</button>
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
            kyc.status === "unavailable"
              ? "View KYC Status"
              : "Continue KYC Verification"}

            <ChevronRight size={17} />
          </Link>
        </section>

        <Link to="/app/profile/partner-card" className="flex items-center gap-3 rounded-[20px] border border-amber-200/20 bg-gradient-to-br from-[#16363c] to-[#091928] p-4 text-white"><div className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-200/10 text-amber-200"><CreditCard size={22}/></div><div className="min-w-0 flex-1"><p className="font-bold">My Partner Card</p><p className="mt-1 text-xs text-slate-400">Complete your profile to unlock your digital membership card.</p></div><ChevronRight size={18}/></Link>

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

function MemberCard({ name, email, uid, uidAccount, photo, complete, nameVerified, loading, status:reviewStatus, copy, feedback }) {
  const copied = feedback === "Copied";
  const status = loading ? "Checking KYC…" : complete&&!nameVerified?"Document approved · name review required":manualReviewLabel(reviewStatus);
  const confirmed = !loading && complete && nameVerified;
  return (
    <section aria-label="SPL LEADX member profile" className="spl-member">
      <style>{memberCardStyles}</style>
      <div className="spl-member__body">
        <svg aria-hidden="true" className="spl-member__art" viewBox="0 0 600 220"
          preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth=".9">
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d={`M-20 ${50 + i * 7} C145 ${30 + i * 5},65 ${245 - i * 6},295 182 S480 ${-12 + i * 8},620 ${30 + i * 7}`} />
          ))}
        </svg>
        <div className="spl-member__brand">
          <Sparkles size={15} aria-hidden="true" /> SPL LEADX
          <span>Member</span>
        </div>
        <div className="spl-member__identity">
          <div className="spl-member__portrait" data-confirmed={confirmed} aria-hidden="true">
            {photo ? (
              <img src={photo} alt="" referrerPolicy="no-referrer" />
            ) : <span>{getInitials(name)}</span>}

          </div>
          <div className="spl-member__details">
            <h2 dir="auto">{name}</h2>
            <p dir="ltr">{maskEmail(email)}</p>
            <span className="spl-member__kyc" role="status" data-confirmed={confirmed} data-loading={loading}>
              {confirmed ? <BadgeCheck size={14} aria-hidden="true" /> :
                <AlertCircle size={14} aria-hidden="true" />}
              {status}
            </span>
          </div>
        </div>
        <div className="spl-member__uid">
          <div>
            <span><Fingerprint size={14} aria-hidden="true" /> Public UID</span>
            <code dir="ltr">{uid || "Unavailable"}</code>
          </div>
          <button type="button" onClick={copy} disabled={!uid} aria-label="Copy public UID"
            title={copied ? "Copied" : "Copy public UID"}>
            {copied ? <Check size={17} /> : <Copy size={17} />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
        <ProfilePhotoControl key={uidAccount} uid={uidAccount} hasPhoto={Boolean(photo)}/>
        {feedback&&<p className="spl-member__note" role="status">{feedback}</p>}
      </div>
    </section>
  );
}

const memberCardStyles = `
.spl-member { container-type:inline-size; min-width:0; color:#f8fafc; }
.spl-member__body {
  position:relative; isolation:isolate; overflow:hidden; text-align:center;
  border:1px solid #297a784f; border-radius:24px; padding:20px 16px 14px;
  background:radial-gradient(ellipse at 5% 0%,#08524a99,transparent 65%),
    linear-gradient(140deg,#062936,#091d34 55%,#071426);
  box-shadow:inset 0 1px 0 #9dfcff13,0 14px 34px #0003;
}
.spl-member__art { position:absolute; top:0; left:0; width:100%; height:210px;
  color:#5ce6dc; opacity:.15; pointer-events:none; z-index:-1;
  mask-image:linear-gradient(90deg,#000,transparent 39%,transparent 61%,#000); }
.spl-member :is(p,h2) { margin:0; }
.spl-member svg { flex-shrink:0; }
.spl-member__brand, .spl-member__kyc, .spl-member__uid span, .spl-member__uid button {
  display:inline-flex; align-items:center; justify-content:center; gap:6px; max-width:100%;
}
.spl-member__brand { font-size:.6875rem; line-height:1.4; color:#ffdc86; letter-spacing:.14em;
  font-weight:800; text-transform:uppercase; flex-wrap:wrap; }
.spl-member__brand span { border-left:1px solid #ffdc865c; padding-left:10px; margin-left:4px;
  font-weight:600; color:#d3e7eb; letter-spacing:.12em; font-size:.625rem; }
.spl-member__identity { margin:18px 0 20px; display:flex; align-items:center; flex-direction:column; gap:14px; }
.spl-member__portrait {
  position:relative; flex:none; width:88px; width:clamp(76px,24cqi,98px); aspect-ratio:1;
  border-radius:50%; padding:6px; border:2px solid #f7c457; background:#081c2b;
  box-shadow:0 0 0 5px #ffd9800a,0 8px 22px #0209105c; color:#ffe09a;
}
.spl-member__portrait > :is(span,img) { display:grid; place-items:center; width:100%; height:100%;
  border-radius:50%; object-fit:cover; color:#251b09; font:800 1.65rem/1 Outfit,sans-serif;
  background:linear-gradient(145deg,#fff1bf,#ffcf58 52%,#e99620); }
.spl-member__portrait > div { display:grid; place-items:center; position:absolute; bottom:-3px; right:-4px;
  width:30px; height:30px; border-radius:50%; border:3px solid #082033; background:#123949; }
.spl-member__portrait[data-confirmed=true] { border-color:#55eac4; color:#65f7ce; }
.spl-member__details { min-width:0; max-width:100%; overflow-wrap:anywhere; }
.spl-member__details h2 { font-size:1.45rem; font-size:clamp(1.3rem,6.6cqi,1.75rem);
  font-weight:700; letter-spacing:-.025em; line-height:1.22; text-wrap:balance; }
.spl-member__details p { font-size:.875rem; line-height:1.5; color:#c0d3e1; margin-top:4px; }
.spl-member__kyc { margin-top:11px; padding:5px 10px; border-radius:99px; line-height:1.35;
  font-size:.6875rem; font-weight:700; color:#ffda80; border:1px solid #ffcd5c40; background:#fbbf2410; }
.spl-member__kyc[data-confirmed=true] { color:#67f3ce; background:#11db9814; border-color:#2dd4bf40; }
.spl-member__kyc[data-loading=true] { color:#cde5ef; border-color:#b0cfd333; background:#ffffff08; }
.spl-member__uid { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center;
  gap:8px; padding:12px 10px 12px 14px; text-align:left;
  background:#020e1c80; border:1px solid #80cfd22b; border-radius:16px; }
.spl-member__uid > div > span { color:#a7c3d4; font-size:.625rem; line-height:1.4; font-weight:700;
  text-transform:uppercase; letter-spacing:.14em; vertical-align:top; }
.spl-member__uid code { display:block; overflow-wrap:anywhere; user-select:all; color:#9debf1;
  font:600 .8125rem/1.5 ui-monospace,monospace; }
.spl-member__uid button { min-width:44px; min-height:44px; border-radius:12px; color:#60efd1;
  background:#0c3339; border:1px solid #37cdbf42; font-weight:700; font-size:.75rem; }
.spl-member__uid button span { display:none; }
.spl-member__uid button:hover { background:#10464b; }
.spl-member__uid button:focus-visible { outline:2px solid #6cf3db; outline-offset:3px; }
.spl-member__body .spl-member__note { margin-top:11px; font-size:.6875rem; line-height:1.5;
  color:#a3bacb; overflow-wrap:anywhere; text-align:center; }
@container (min-width: 23rem) {
  .spl-member__body { padding:22px 22px 16px; }
  .spl-member__uid button { min-width:92px; }
  .spl-member__uid button span { display:inline; }
}
@container (min-width: 30rem) {
  .spl-member__body { padding:24px 28px 18px; text-align:left; }
  .spl-member__art { mask-image:linear-gradient(90deg,transparent 40%, #000); height:100%; }
  .spl-member__identity { flex-direction:row; gap:22px; margin:22px 0; }
  .spl-member__uid { padding:12px 14px 12px 18px; }
  .spl-member__uid code { font-size:.9rem; }
}
@container (max-width: 18rem) {
  .spl-member__body { padding:16px 12px 12px; border-radius:20px; }
  .spl-member__uid { padding:10px 8px 10px 11px; }
  .spl-member__uid code { font-size:.75rem; }
}
`;

function MobileOtp({ registered, verified, onVerified }) {
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [errorText, setError] = useState("");
  const lock = useRef(false);
  const field = useRef(null);
  const active = Boolean(challenge);
  const number = registered || mobile;
  const seconds = Math.max(0, Math.ceil(((challenge?.expires || 0) - now) / 1000));
  const cooldown = Math.max(0, Math.ceil(((challenge?.retryAt || 0) - now) / 1000));
  const ready = active ? otp.length === 6 : Boolean(registered) || /^[6-9]\d{9}$/.test(mobile);
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const clock = minutes + ":" + String(seconds % 60).padStart(2, "0");

  function expire() {
    setChallenge(null);
    setOtp("");
    setNotice("");
    setError("This code has expired. Request a new code.");
  }

  useEffect(() => {
    if (!challenge || verified) return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (!lock.current && time >= challenge.expires) expire();
    };
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [challenge, verified]);

  useEffect(() => {
    if (active && !busy) field.current?.focus({ preventScroll: true });
  }, [active, busy]);

  async function submit(retry = false) {
    if (lock.current || verified) return;
    const start = Date.now();
    if (challenge && start >= challenge.expires) return expire();
    if (retry ? !challenge?.remaining || start < challenge.retryAt : !ready) return;
    const action = retry ? "retry" : active ? "verify" : "send";
    lock.current = true;
    setBusy(action);
    setError("");
    setNotice("");
    try {
      const body = active ? { action, requestId: challenge.id } : { action, mobile };
      if (action === "verify") body.otp = otp;
      const { data, error } = await supabase.functions.invoke("mobile-otp", { body });
      if (error) {
        const result = await error.context?.json?.().catch(() => null);
        if (error.context?.status === 409) setChallenge(null);
        if (retry) setChallenge(old => old && ({ ...old, retryAt: Date.now() + 60000 }));
        setError(result?.error || "We could not confirm your request. Please try again.");
      } else if (action === "send" && data?.requestId) {
        const time = Date.now();
        setNow(time);
        setChallenge({ id: data.requestId, expires: start + 900000, retryAt: time + 60000, remaining: 2 });
        setNotice("SMS requested. Use the latest code you receive.");
      } else if (retry && data?.resent) {
        const time = Date.now();
        setNow(time);
        setChallenge({ ...challenge, retryAt: time + 60000, remaining: data.remaining });
        setNotice("New SMS requested. Use the latest code.");
      } else if (action === "verify" && data?.verified === true) {
        setChallenge(null);
        onVerified();
      } else {
        setError("Verification could not be confirmed. Please try again.");
      }
    } catch {
      setError("Check your connection and try again.");
    } finally {
      lock.current = false;
      setBusy("");
      setOtp("");
    }
  }

  return (
    <section aria-label="Mobile verification"
      className="relative isolate overflow-hidden rounded-2xl border border-teal-400/20 p-4 sm:p-5"
      style={{background:"radial-gradient(ellipse at top right, #0c4147 0%, transparent 62%),linear-gradient(120deg,#062334,#061829)"}}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.18em] text-amber-300">
          <Sparkles size={14} aria-hidden="true" /> SPL LEADX
        </div>
        {verified ? <StatusBadge verified label="Verified" /> : active ? (
          <span role="timer" aria-label={"Time remaining " + clock}
            className={`rounded-full border px-2.5 py-1 text-xs font-bold tabular-nums ${seconds <= 60 ? "border-amber-300/30 text-amber-300" : "border-cyan-200/20 text-cyan-100"}`}>
            {clock}
          </span>
        ) : <span className="text-xs font-medium text-cyan-100">SMS verification</span>}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-teal-300/20 bg-teal-300/10 text-teal-300">
          {verified ? <BadgeCheck size={24} aria-hidden="true" /> : <Phone size={20} aria-hidden="true" />}
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-bold text-white">
            {verified ? "Mobile number verified" : active ? "Enter your SMS code" : "Verify your mobile number"}
          </h3>
          {(active || registered) && <p className="mt-1 text-sm tabular-nums text-cyan-100">
            {active ? "+91 •••••• " + number.replace(/\D/g, "").slice(-4) : formatMobile(number)}
          </p>}
        </div>
      </div>
      {verified ? (
        <p className="mt-4 flex items-start gap-2 border-t border-white/10 pt-3 text-xs leading-5 text-slate-300">
          <LockKeyhole className="mt-1 shrink-0" size={13} aria-hidden="true" />
          This number is linked to your account and cannot be changed.
        </p>
      ) : (
        <form className="mt-4" onSubmit={event => { event.preventDefault(); submit(); }} aria-busy={Boolean(busy)}>
          {active ? (
            <div className="relative rounded-xl focus-within:ring-2 focus-within:ring-cyan-300 focus-within:ring-offset-2 focus-within:ring-offset-slate-900">
              <div aria-hidden="true" className="grid grid-cols-6 gap-1.5 sm:gap-2">
                {Array.from({length:6},(_,i) => (
                  <span key={i} className={`grid h-12 place-items-center rounded-lg border bg-slate-950/60 text-xl font-bold tabular-nums ${otp[i] ? "border-teal-400/50 text-white" : i===otp.length ? "border-cyan-300 text-cyan-300" : "border-slate-600 text-slate-500"}`}>
                    {otp[i] || "·"}
                  </span>
                ))}
              </div>
              <input ref={field} aria-label="Six-digit SMS code" type="text" inputMode="numeric"
                className="absolute inset-0 h-full w-full cursor-text text-base opacity-0"
                autoComplete="one-time-code" value={otp} disabled={Boolean(busy)}
                onChange={event=>setOtp(event.target.value.replace(/\D/g,"").slice(0,6))}
                onFocus={event=>event.target.select()} />
            </div>
          ) : !registered && (
            <label className="flex items-center gap-3 rounded-xl border border-slate-600 bg-slate-950/50 px-3 py-3 focus-within:border-cyan-300">
              <span className="border-r border-slate-600 pr-3 text-sm font-semibold text-cyan-200">+91</span>
              <input type="tel" inputMode="numeric" aria-label="Indian mobile number" autoComplete="tel-national"
                className="min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-slate-400"
                placeholder="10-digit number" value={mobile} disabled={Boolean(busy)}
                onChange={event=>setMobile(event.target.value.replace(/\D/g,"").replace(/^91(?=\d{10}$)/,"").slice(0,10))} />
            </label>
          )}
          <p className="my-3 text-xs leading-5 text-slate-300">
            {active ? "Enter the 6-digit code. Never share it with anyone, including support." :
             "Use your own number. Once verified, it cannot be changed."}
          </p>
          <button type="submit" disabled={Boolean(busy) || !ready}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-cyan-300 to-teal-300 px-3 py-3 text-sm font-bold text-slate-950 transition disabled:opacity-55">
            {busy ? <LoaderCircle size={18} className="animate-spin" /> : active ? <BadgeCheck size={18} /> : <Phone size={16} />}
            {busy === "verify" ? "Verifying…" : busy ? "Requesting SMS…" : active ? "Verify OTP" : "Send OTP"}
          </button>
          {active && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 text-xs">
              <span className="text-slate-400">{challenge.remaining} {challenge.remaining === 1 ? "resend" : "resends"} left</span>
              {challenge.remaining > 0 && <button type="button" className="min-h-11 font-semibold text-cyan-300 disabled:text-slate-400"
                disabled={Boolean(busy) || cooldown > 0} onClick={()=>submit(true)}>
                {cooldown ? "Resend in " + cooldown + "s" : "Resend SMS"}
              </button>}
            </div>
          )}
          {errorText && <p role="alert" className="mt-2 text-xs leading-5 text-amber-200">{errorText}</p>}
          {notice && <p role="status" className="mt-2 text-xs leading-5 text-teal-200">{notice}</p>}
        </form>
      )}
    </section>
  );
}
