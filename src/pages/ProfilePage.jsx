import React, { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";

import { motion } from "framer-motion";

import {
  UserRound,
  Landmark,
  ShieldCheck,
  Wallet,
  Users,
  Bell,
  Headset,
  FileText,
  Lock,
  ChevronRight,
  Shield,
  LogOut,
  Settings,
  Sparkles,
  Copy,
  Check,
  Mail,
  Fingerprint,
  BadgeCheck,
  ScanFace,
  CreditCard,
  ArrowUpRight,
  AlertCircle,
  RefreshCw,
  LoaderCircle,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { useStaffAccess } from "../hooks/useStaffAccess";
import {useProfileAvatar} from "../hooks/useProfileAvatar";
import ProfilePhotoControl from "../components/ProfilePhotoControl";

import {
  fetchUserIdentityProfile,
} from "../services/personalIdentityService";

/* =========================================
   PROFILE NAVIGATION
========================================= */

const profileOptions = [
  {
    title: "Personal Information",
    description: "View your identity and contact details",
    icon: UserRound,
    path: "/app/profile/personal",
  },
  {
    title: "Add / Manage Bank",
    description: "Manage your bank accounts",
    icon: Landmark,
    path: "/app/profile/bank",
  },
  {
    title: "KYC Verification",
    description: "Manual PAN document and selfie review",
    icon: ShieldCheck,
    path: "/app/profile/kyc",
  },
  {
    title: "My Partner Card",
    description: "Verified digital membership · download and share",
    icon: CreditCard,
    path: "/app/profile/partner-card",
  },
  {
    title: "Wallet & Payments",
    description: "Manage your payment preferences",
    icon: Wallet,
    path: "/app/wallet",
  },
  {
    title: "My Referrals",
    description: "Track your invited members",
    icon: Users,
    path: "/app/referrals",
  },
];

const preferenceOptions = [
  {
    title: "Notifications",
    description: "View your latest updates",
    icon: Bell,
    path: "/app/notifications",
  },
  {
    title: "Security & Account",
    description: "Password and account protection",
    icon: Lock,
    path: "/app/security",
  },
  {
    title: "Help & Support",
    description: "Get help from our support team",
    icon: Headset,
    path: "/app/support",
  },
  {
    title: "Legal & Policies",
    description: "Terms, privacy and policies",
    icon: FileText,
    path: "/app/legal",
  },
];

/* =========================================
   ANIMATION CONFIGURATION
========================================= */

const containerAnimation = {
  hidden: {
    opacity: 0,
  },

  visible: {
    opacity: 1,

    transition: {
      staggerChildren: 0.055,
    },
  },
};

const cardAnimation = {
  hidden: {
    opacity: 0,
    y: 14,
  },

  visible: {
    opacity: 1,
    y: 0,

    transition: {
      duration: 0.32,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

/* =========================================
   EMAIL MASKING
========================================= */

function maskEmail(email) {
  if (!email || !email.includes("@")) {
    return "Email unavailable";
  }

  const [username, domain] = email.split("@");

  if (!username || !domain) {
    return "Email unavailable";
  }

  if (username.length <= 2) {
    return `xxx@${domain}`;
  }

  if (username.length <= 4) {
    return `${username.charAt(0)}xxx@${domain}`;
  }

  return (
    username.slice(0, 2) +
    "xxx" +
    username.slice(-2) +
    "@" +
    domain
  );
}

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
   LOADING SKELETON
========================================= */

function ProfileSkeleton() {
  return (
    <div
      role="status"
      className="mx-auto w-full max-w-2xl space-y-5 pb-24"
    >
      <span className="sr-only">
        Loading your profile
      </span>

      <div className="animate-pulse space-y-5">
        <div className="h-8 w-40 rounded-xl bg-white/10" />

        <div className="h-52 rounded-3xl border border-white/5 bg-slate-900/80" />

        <div className="h-36 rounded-3xl border border-white/5 bg-slate-900/80" />

        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="h-20 rounded-2xl bg-slate-900/80"
          />
        ))}
      </div>
    </div>
  );
}

/* =========================================
   PROFILE MENU CARD
========================================= */

function ProfileOptionButton({ item, onClick }) {
  const Icon = item.icon;

  return (
    <motion.button
      variants={cardAnimation}
      whileTap={{ scale: 0.98 }}
      type="button"
      onClick={onClick}
      className="
        group relative flex w-full items-center
        gap-3.5 overflow-hidden rounded-2xl
        border border-slate-700/40
        bg-gradient-to-r
        from-[#0b1d30]
        via-[#081727]
        to-[#071321]
        p-3.5 text-left
        shadow-[0_5px_20px_rgba(0,0,0,0.12)]
        transition-all duration-300
        hover:border-emerald-400/30
        hover:shadow-[0_6px_24px_rgba(16,185,129,0.07)]
        focus-visible:outline-2
        focus-visible:outline-emerald-400
        sm:p-4
      "
    >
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
          transition-all duration-300
          group-hover:scale-105
          group-hover:border-amber-300/40
        "
      >
        <Icon
          size={21}
          strokeWidth={1.8}
        />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-bold text-white">
          {item.title}
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          {item.description}
        </p>
      </div>

      <div
        className="
          flex h-8 w-8 shrink-0
          items-center justify-center
          rounded-full bg-white/[0.03]
          text-slate-400
          transition-all duration-300
          group-hover:bg-emerald-400/10
          group-hover:text-emerald-300
        "
      >
        <ChevronRight size={17} />
      </div>
    </motion.button>
  );
}

/* =========================================
   SECTION HEADING
========================================= */

function SectionHeading({ title, description }) {
  return (
    <motion.div variants={cardAnimation}>
      <div className="flex items-center gap-2.5">
        <div className="h-5 w-1 rounded-full bg-emerald-400" />

        <h2 className="text-base font-extrabold text-white">
          {title}
        </h2>
      </div>

      <p className="mt-1.5 text-xs text-slate-400">
        {description}
      </p>
    </motion.div>
  );
}

/* =========================================
   MAIN PROFILE PAGE
========================================= */

export default function ProfilePage() {
  const navigate = useNavigate();

  const {
    user,
    logout,
    loading,
  } = useAuth();

  const { access } = useStaffAccess();
  const profilePhoto=useProfileAvatar(user?.id);
  const portalPath = access?.role === "staff" ? "/staff" : access?.role === "super_admin" ? "/admin" : "/partner-login";
  const [documentReview, setDocumentReview] = useState(null);

  const [profile, setProfile] = useState(null);

  const [profileLoading, setProfileLoading] =
    useState(true);

  const [profileError, setProfileError] =
    useState("");

  const [copied, setCopied] = useState(false);

  const [copyError, setCopyError] =
    useState("");

  const [logoutLoading, setLogoutLoading] =
    useState(false);

  const [logoutError, setLogoutError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  useEffect(() => {
    if (!user?.id || !supabase) return;
    let active = true;
    setDocumentReview(null);
    supabase.rpc("spl_document_self",{p_action:"status"}).then(({data,error})=>{
      if(active)setDocumentReview(error||data?.user_id!==user.id?{userId:user.id,error:true}:{userId:user.id,case:data?.case,ready:data?.ready});
    }).catch(()=>{if(active)setDocumentReview({userId:user.id,error:true});});
    return () => { active = false; };
  }, [user?.id, refreshKey]);

  useEffect(()=>{const visible=()=>{if(!document.hidden)setRefreshKey(n=>n+1);};window.addEventListener("focus",visible);document.addEventListener("visibilitychange",visible);return()=>{window.removeEventListener("focus",visible);document.removeEventListener("visibilitychange",visible);};},[]);

  /* =========================================
     FETCH REAL USER PROFILE
  ========================================= */

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!user?.id) {
        setProfile(null);
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      setProfileError("");

      try {
        const data =
          await fetchUserIdentityProfile(user);

        if (!active) {
          return;
        }

        setProfile(data);
      } catch {
        if (!active) {
          return;
        }

        setProfileError(
          "Unable to load your profile. Please try again."
        );
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [user, refreshKey]);

  /* =========================================
     RESET COPY MESSAGE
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
     PROFILE INFORMATION
  ========================================= */

  const currentProfile =
    profile?.id === user?.id ? profile : null;

  const displayName =
    currentProfile?.fullLegalName ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    "SPL LEADX Member";

  const userEmail =
    user?.email ||
    currentProfile?.email ||
    "";

  const maskedEmail = maskEmail(userEmail);

  const publicUid =
    currentProfile?.publicUid || "";

  const emailVerified = Boolean(
    user?.email && user?.email_confirmed_at
  );

  // Display-only photo is not KYC evidence.
  const verifiedProfilePhoto = profilePhoto;

  /* =========================================
     COPY PUBLIC UID
  ========================================= */

  async function handleCopyUID() {
    if (!publicUid) {
      return;
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }

      await navigator.clipboard.writeText(
        String(publicUid)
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
     SECURE LOGOUT
  ========================================= */

  async function handleLogout() {
    if (logoutLoading) {
      return;
    }

    setLogoutLoading(true);
    setLogoutError("");

    try {
      const result = await logout();

      if (result?.error) {
        throw result.error;
      }

      navigate("/login", {
        replace: true,
      });
    } catch {
      setLogoutError(
        "Unable to log out. Please try again."
      );
    } finally {
      setLogoutLoading(false);
    }
  }

  /* =========================================
     LOADING STATE
  ========================================= */

  if (loading || profileLoading) {
    return <ProfileSkeleton />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-slate-900 p-6 text-center">
        <Lock
          size={32}
          className="mx-auto text-amber-300"
        />

        <h2 className="mt-4 font-bold text-white">
          Sign in required
        </h2>

        <button
          type="button"
          onClick={() => navigate("/login")}
          className="mt-4 rounded-xl bg-emerald-400 px-6 py-3 font-bold text-slate-950"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerAnimation}
      initial="hidden"
      animate="visible"
      className="
        mx-auto w-full max-w-2xl
        space-y-5 pb-24 text-white
      "
    >
      {/* =====================================
          PREMIUM HEADER
      ===================================== */}

      <motion.div
        variants={cardAnimation}
        className="flex items-center justify-between gap-3"
      >
        <div>
          <div
            className="
              mb-2 inline-flex items-center
              gap-1.5 rounded-full
              border border-amber-300/20
              bg-amber-400/10
              px-3 py-1
            "
          >
            <Sparkles
              size={12}
              className="text-amber-300"
            />

            <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-amber-200">
              SPL LEADX ACCOUNT
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            My{" "}
            <span className="text-emerald-400">
              Profile
            </span>
          </h1>
        </div>

        <motion.button
          whileTap={{ scale: 0.92 }}
          type="button"
          aria-label="Account settings"
          onClick={() => navigate("/app/security")}
          className="
            group flex h-12 w-12
            items-center justify-center
            rounded-2xl
            border border-sky-300/15
            bg-sky-400/10
            text-amber-300
            transition-all duration-300
            hover:border-amber-300/30
          "
        >
          <Settings
            size={22}
            className="transition-transform duration-500 group-hover:rotate-90"
          />
        </motion.button>
      </motion.div>

      {/* =====================================
          PROFILE ERROR
      ===================================== */}

      {profileError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-400/20 bg-red-400/10 p-4"
        >
          <div className="flex items-center gap-2 text-sm text-red-300">
            <AlertCircle size={18} />
            {profileError}
          </div>

          <button
            type="button"
            onClick={() =>
              setRefreshKey((value) => value + 1)
            }
            className="mt-3 flex items-center gap-2 text-xs font-bold text-white"
          >
            <RefreshCw size={14} />
            Try Again
          </button>
        </div>
      )}

      {/* =====================================
          PREMIUM IDENTITY CARD
      ===================================== */}

      <motion.section
        variants={cardAnimation}
        className="
          relative isolate overflow-hidden
          rounded-[28px]
          border border-emerald-300/20
          bg-gradient-to-br
          from-[#063c3b]
          via-[#09233b]
          to-[#071323]
          p-5
          shadow-[0_18px_45px_rgba(0,0,0,0.28)]
          sm:p-6
        "
      >
        {/* Decorative background */}

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -right-20 -top-24
            -z-10 h-64 w-64
            rounded-full
            border border-emerald-300/10
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -right-12 -top-16
            -z-10 h-48 w-48
            rounded-full
            border border-emerald-300/10
            bg-emerald-400/5
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -bottom-24 -left-20
            -z-10 h-52 w-52
            rounded-full
            bg-sky-400/10 blur-3xl
          "
        />

        {/* Account identity */}

        <div className="flex flex-wrap items-center gap-4">
          <div className="relative shrink-0">
            <div
              className="
                rounded-full
                bg-gradient-to-br
                from-emerald-300
                via-teal-400
                to-sky-500
                p-[2px]
                shadow-[0_0_24px_rgba(16,185,129,0.16)]
              "
            >
              <div className="rounded-full bg-[#071727] p-[4px]">
                {verifiedProfilePhoto ? (
                  <img
                    src={verifiedProfilePhoto}
                    alt="Your profile photo"
                    referrerPolicy="no-referrer"
                    className="
                      h-[72px] w-[72px]
                      rounded-full object-cover
                      sm:h-20 sm:w-20
                    "
                  />
                ) : (
                  <div
                    className="
                      flex h-[72px] w-[72px]
                      items-center justify-center
                      rounded-full
                      bg-gradient-to-br
                      from-amber-200
                      via-yellow-400
                      to-orange-500
                      text-2xl font-black
                      text-slate-950
                      sm:h-20 sm:w-20
                    "
                  >
                    {getInitials(displayName)}
                  </div>
                )}
              </div>
            </div>

            <div
              className="
                absolute bottom-0 right-0
                flex h-7 w-7
                items-center justify-center
                rounded-full
                border-2 border-[#09233b]
                bg-[#102d42]
                text-amber-300
              "
              title="Private profile photo"
            >
              <Lock size={13} />
            </div>
          </div>

          <div className="min-w-0 flex-[1_1_145px]">
            <h2 className="break-words text-xl font-black tracking-tight text-white sm:text-2xl">
              {displayName}
            </h2>

            <div className="mt-1.5 flex min-w-0 items-center gap-1.5">
              <Mail
                size={14}
                className="shrink-0 text-slate-400"
              />

              <span className="break-all text-xs text-slate-300 sm:text-sm">
                {maskedEmail}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {documentReview?.userId===user?.id&&documentReview.case?.status==="approved"&&documentReview.case?.name_current===true&&<span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold text-emerald-300"><BadgeCheck size={13}/>Name verified · manual</span>}
              {emailVerified ? (
                <div
                  className="
                    inline-flex items-center
                    gap-1.5 rounded-full
                    border border-emerald-300/20
                    bg-emerald-400/10
                    px-2.5 py-1
                    text-[10px] font-bold
                    text-emerald-300
                  "
                >
                  <BadgeCheck size={13} />

                  Email Verified
                </div>
              ) : (
                <div
                  className="
                    inline-flex items-center
                    gap-1.5 rounded-full
                    border border-amber-300/20
                    bg-amber-400/10
                    px-2.5 py-1
                    text-[10px] font-bold
                    text-amber-300
                  "
                >
                  <AlertCircle size={13} />

                  Email Unverified
                </div>
              )}
            </div>
          </div>
        </div>

        <ProfilePhotoControl key={user?.id} uid={user?.id} hasPhoto={Boolean(profilePhoto)}/>

        {/* Public UID */}

        <div
          className="
            mt-5 rounded-2xl
            border border-white/[0.08]
            bg-black/15 p-3.5
            backdrop-blur-md
          "
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Fingerprint
                  size={15}
                  className="text-emerald-300"
                />

                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                  Public UID
                </span>
              </div>

              <p
                className="
                  mt-1.5 select-all
                  break-all font-mono
                  text-sm font-bold
                  tracking-wider text-white
                "
              >
                {publicUid || "Unavailable"}
              </p>
            </div>

            <motion.button
              whileTap={{ scale: 0.90 }}
              type="button"
              disabled={!publicUid}
              onClick={handleCopyUID}
              aria-label="Copy public UID"
              className={`
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-xl border
                transition-all duration-300
                disabled:cursor-not-allowed
                disabled:opacity-40
                ${
                  copied
                    ? "border-emerald-300/40 bg-emerald-400/20 text-emerald-300"
                    : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                }
              `}
            >
              {copied ? (
                <Check size={19} />
              ) : (
                <Copy size={18} />
              )}
            </motion.button>
          </div>

          <div aria-live="polite">
            {copied && (
              <motion.p
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-2 text-xs font-semibold text-emerald-300"
              >
                UID copied successfully
              </motion.p>
            )}

            {copyError && (
              <p className="mt-2 text-xs text-amber-300">
                {copyError}
              </p>
            )}
          </div>
        </div>

        {/* Card footer */}

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Shield
              size={14}
              className="text-teal-300"
            />

            <span className="text-[11px] font-semibold text-teal-200">
              SPL LEADX Member
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate("/app/profile/personal")
            }
            className="flex items-center gap-1 text-[11px] font-bold text-emerald-300"
          >
            View Details

            <ArrowUpRight size={14} />
          </button>
        </div>
      </motion.section>

      {/* =====================================
          KYC VERIFICATION CARD
      ===================================== */}

      <motion.section
        variants={cardAnimation}
        className="
          relative overflow-hidden
          rounded-3xl
          border border-amber-300/15
          bg-gradient-to-br
          from-[#122338]
          to-[#091522]
          p-5
        "
      >
        <div className="flex items-center gap-3">
          <div
            className="
              flex h-12 w-12 shrink-0
              items-center justify-center
              rounded-2xl
              border border-amber-300/20
              bg-amber-400/10
              text-amber-300
            "
          >
            <ShieldCheck
              size={24}
              strokeWidth={1.8}
            />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold">
              Identity Verification
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              {documentReview?.userId!==user?.id?"Checking status…":documentReview.error?"Status unavailable":
                documentReview.case?.status==="approved"?(documentReview.case?.name_current?"Document approved · profile name confirmed":"Approved document · name needs correction"):
                documentReview.case?.status==="pending"?"Document review pending":
                documentReview.case?.status==="rejected"?"Document rejected · resubmit":
                documentReview.case?.status==="expired"?"Request expired · resubmit":
                documentReview.case?.status==="withdrawn"?"Request withdrawn":documentReview.ready?"Not started":"Collection paused"}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3">
            <CreditCard
              size={21}
              className="text-sky-300"
            />

            <p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Step 01
            </p>

            <h3 className="mt-1 text-xs font-bold text-white">
              PAN document
            </h3>
          </div>

          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3">
            <ScanFace
              size={21}
              className="text-emerald-300"
            />

            <p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Step 02
            </p>

            <h3 className="mt-1 text-xs font-bold text-white">
              Camera selfie
            </h3>
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={() =>
            navigate("/app/profile/kyc")
          }
          className="
            mt-4 flex w-full
            items-center justify-center
            gap-2 rounded-2xl
            border border-emerald-300/20
            bg-emerald-400/10
            px-4 py-3.5
            text-sm font-bold
            text-emerald-300
            transition-all duration-300
            hover:bg-emerald-400/20
          "
        >
          View KYC Verification

          <ChevronRight size={17} />
        </motion.button>
      </motion.section>

      {/* =====================================
          ACCOUNT SETTINGS
      ===================================== */}

      <SectionHeading
        title="Account Settings"
        description="Manage your account and payment preferences"
      />

      <motion.div
        variants={containerAnimation}
        className="space-y-3"
      >
        {profileOptions.map((item) => (
          <ProfileOptionButton
            key={item.title}
            item={item}
            onClick={() => navigate(item.path)}
          />
        ))}
      </motion.div>

      {/* =====================================
          SECURITY AND SUPPORT
      ===================================== */}

      <SectionHeading
        title="Preferences & Support"
        description="Security, notifications and assistance"
      />

      <motion.div
        variants={containerAnimation}
        className="space-y-3"
      >
        {preferenceOptions.map((item) => (
          <ProfileOptionButton
            key={item.title}
            item={item}
            onClick={() => navigate(item.path)}
          />
        ))}
      </motion.div>

      {/* =====================================
          PARTNER LOGIN
      ===================================== */}

      <motion.section
        variants={cardAnimation}
        className="
          relative overflow-hidden
          rounded-3xl
          border border-amber-300/20
          bg-gradient-to-br
          from-[#252216]
          via-[#171e27]
          to-[#0b1726]
          p-5
        "
      >
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-400/10 text-amber-300">
            <Shield size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-base font-black text-white">
              Partner Portal
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Access your SPL LEADX partner account.
            </p>
          </div>

          <Sparkles
            size={20}
            className="shrink-0 text-amber-300"
          />
        </div>

        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={() => navigate(portalPath)}
          className="
            mt-5 flex w-full
            items-center justify-center
            gap-2 rounded-2xl
            bg-gradient-to-r
            from-amber-300
            via-yellow-400
            to-amber-500
            px-4 py-3.5
            text-sm font-black
            text-slate-950
            shadow-[0_8px_24px_rgba(245,196,81,0.15)]
            transition hover:brightness-105
          "
        >
          <ShieldCheck size={18} />

          {access?.role === "staff" ? "Open Staff Workspace" : access?.role === "super_admin" ? "Open Admin Dashboard" : "Partner Login"}

          <ChevronRight size={18} />
        </motion.button>
      </motion.section>

      {/* =====================================
          LOGOUT
      ===================================== */}

      <motion.div variants={cardAnimation}>
        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          disabled={loading || logoutLoading}
          onClick={handleLogout}
          className="
            flex w-full
            items-center justify-center
            gap-2 rounded-2xl
            border border-red-400/20
            bg-red-500/[0.08]
            p-4 text-sm font-bold
            text-red-300
            transition-all duration-300
            hover:bg-red-500/15
            disabled:opacity-50
          "
        >
          {logoutLoading ? (
            <>
              <LoaderCircle
                size={18}
                className="animate-spin"
              />

              Logging out...
            </>
          ) : (
            <>
              <LogOut size={18} />

              Logout
            </>
          )}
        </motion.button>

        {logoutError && (
          <p
            role="alert"
            className="mt-3 text-center text-xs text-red-300"
          >
            {logoutError}
          </p>
        )}
      </motion.div>

      {/* =====================================
          FOOTER
      ===================================== */}

      <motion.div
        variants={cardAnimation}
        className="pb-3 pt-2 text-center"
      >
        <div className="flex items-center justify-center gap-1.5 text-slate-500">
          <Lock size={12} />

          <span className="text-[11px]">
            SPL LEADX Account
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}
