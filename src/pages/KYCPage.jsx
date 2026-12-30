import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  motion,
  AnimatePresence,
} from "framer-motion";

import {
  ShieldCheck,
  CreditCard,
  ScanFace,
  Check,
  CheckCircle2,
  AlertCircle,
  Lock,
  Camera,
  CameraOff,
  ChevronRight,
  ArrowLeft,
  Sparkles,
  LoaderCircle,
  RefreshCw,
  Fingerprint,
  UserRound,
  Info,
  X,
  Clock3,
  BadgeCheck,
  Shield,
  Sun,
  Eye,
} from "lucide-react";

import DocumentKycWizard from "../components/DocumentKycWizard";
import ManualPanCheck from "../components/ManualPanCheck";

import {
  useAuth,
} from "../context/AuthContext";

import {
  supabase,
  isSupabaseConfigured,
} from "../lib/supabase";

/* =========================================
   KYC CONFIGURATION
========================================= */

// Legacy direct PAN and face endpoints are not deployed. Hosted checks use server readiness.
const KYC_ENABLED = false;

const KYC_PROVIDER_ORIGIN =
  import.meta.env.VITE_KYC_PROVIDER_ORIGIN || "";

/* =========================================
   PAN FORMAT VALIDATION

   Individual PAN format.
========================================= */

const PAN_PATTERN =
  /^[A-Z]{3}P[A-Z][0-9]{4}[A-Z]$/;

/* =========================================
   ANIMATIONS
========================================= */

const pageVariants = {
  hidden: {
    opacity: 0,
  },

  visible: {
    opacity: 1,

    transition: {
      staggerChildren: 0.07,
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
   STATUS BADGE
========================================= */

function StatusBadge({ status }) {
  const statuses = {
    requested: { label: "Request received", icon: Clock3, style: "border-sky-400/25 bg-sky-400/10 text-sky-300" },
    acknowledged: { label: "Acknowledged", icon: Check, style: "border-sky-400/25 bg-sky-400/10 text-sky-300" },
    initial: { label: "Not started", icon: Clock3, style: "border-slate-400/25 bg-slate-400/10 text-slate-300" },
    verified: {
      label: "Verified",
      icon: BadgeCheck,
      style:
        "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
    },

    pending: {
      label: "Under Review",
      icon: Clock3,
      style:
        "border-sky-400/25 bg-sky-400/10 text-sky-300",
    },

    rejected: {
      label: "Verification Failed",
      icon: AlertCircle,
      style:
        "border-red-400/25 bg-red-400/10 text-red-300",
    },

    required: {
      label: "Action Required",
      icon: AlertCircle,
      style:
        "border-amber-400/25 bg-amber-400/10 text-amber-300",
    },

    locked: {
      label: "Locked",
      icon: Lock,
      style:
        "border-slate-400/20 bg-slate-400/10 text-slate-400",
    },

    unavailable: {
      label: "Unavailable",
      icon: Info,
      style:
        "border-slate-400/20 bg-slate-400/10 text-slate-300",
    },
  };

  const config =
    statuses[status] ||
    statuses.unavailable;

  const Icon = config.icon;

  return (
    <span
      className={`
        inline-flex items-center
        gap-1.5 rounded-full border
        px-3 py-1.5
        text-[10px] font-bold
        ${config.style}
      `}
    >
      <Icon size={13} />

      {config.label}
    </span>
  );
}

/* =========================================
   STEP INDICATOR
========================================= */

function StepIndicator({
  number,
  title,
  icon: Icon,
  completed,
  active,
}) {
  return (
    <div className="flex flex-1 flex-col items-center">
      <div
        className={`
          relative flex h-14 w-14
          items-center justify-center
          rounded-2xl border
          transition-all duration-500
          ${
            completed
              ? "border-emerald-300/40 bg-emerald-400 text-slate-950"
              : active
              ? "border-amber-300/40 bg-amber-400/15 text-amber-300"
              : "border-white/10 bg-white/5 text-slate-500"
          }
        `}
      >
        {completed ? (
          <Check size={25} />
        ) : (
          <Icon size={24} />
        )}

        <span
          className="
            absolute -right-2 -top-2
            flex h-6 w-6
            items-center justify-center
            rounded-full
            border border-white/10
            bg-[#102238]
            text-[10px] font-bold text-white
          "
        >
          {number}
        </span>
      </div>

      <p
        className={`
          mt-3 text-center text-xs font-bold
          ${
            completed
              ? "text-emerald-300"
              : active
              ? "text-white"
              : "text-slate-500"
          }
        `}
      >
        {title}
      </p>
    </div>
  );
}

/* =========================================
   INFORMATION MESSAGE
========================================= */

function MessageBox({
  type = "info",
  children,
}) {
  const styles = {
    error:
      "border-red-400/20 bg-red-400/10 text-red-300",

    success:
      "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",

    info:
      "border-sky-400/20 bg-sky-400/10 text-sky-300",

    warning:
      "border-amber-400/20 bg-amber-400/10 text-amber-300",
  };

  const Icon =
    type === "success"
      ? CheckCircle2
      : type === "error"
      ? AlertCircle
      : Info;

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      role={type === "error" ? "alert" : "status"}
      className={`
        flex items-start gap-2.5
        rounded-2xl border p-3.5
        text-xs leading-relaxed
        ${styles[type]}
      `}
    >
      <Icon
        size={17}
        className="mt-0.5 shrink-0"
      />

      <div>{children}</div>
    </motion.div>
  );
}

/* =========================================
   FACE INSTRUCTION ROW
========================================= */

function FaceInstruction({
  icon: Icon,
  title,
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
        <Icon size={17} />
      </div>

      <p className="text-xs font-medium text-slate-300">
        {title}
      </p>
    </div>
  );
}

/* =========================================
   AUTHENTICATION WRAPPER
========================================= */

export default function KYCPage() {
  const {
    user,
    session,
    loading,
  } = useAuth();

  const navigate = useNavigate();

  const activeUser =
    user || session?.user || null;

  if (loading) {
    return (
      <div
        role="status"
        className="flex min-h-[60vh] items-center justify-center"
      >
        <LoaderCircle
          size={34}
          className="animate-spin text-emerald-400"
        />
      </div>
    );
  }

  if (!activeUser?.id) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#091727] p-6 text-center">
        <Lock
          size={32}
          className="mx-auto text-amber-300"
        />

        <h2 className="mt-4 font-bold text-white">
          Sign In Required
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
    <KYCContent
      key={activeUser.id}
      userId={activeUser.id}
    />
  );
}

/* =========================================
   MAIN KYC COMPONENT
========================================= */

function KYCContent({ userId }) {
  const navigate = useNavigate();

  const videoRef = useRef(null);

  const streamRef = useRef(null);

  const mountedRef = useRef(false);

  const cameraRequestRef = useRef(0);

  const [panNumber, setPanNumber] =
    useState("");

  const [panConsent, setPanConsent] =
    useState(false);

  const [faceConsent, setFaceConsent] =
    useState(false);

  const [photoConsent, setPhotoConsent] =
    useState(false);

  const [registeredName, setRegisteredName] =
    useState("");

  const [maskedPan, setMaskedPan] =
    useState("");

  const [panStatus, setPanStatus] =
    useState("unavailable");

  const [faceStatus, setFaceStatus] =
    useState("unavailable");

  const [statusLoading, setStatusLoading] =
    useState(true);
  const [ticket, setTicket] = useState(null);
  const [providerReady, setProviderReady] = useState(false);
  const statusSeq = useRef(0);

  async function changeTicket(action) {
    if (busy || statusLoading) return false;
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.rpc("spl_kyc_self", { p_action: action });
      if (error) throw error;
      await loadKYCStatus();
      return true;
    } catch {
      setError("Could not confirm your request. Refresh before retrying.");
      return false;
    } finally { setBusy(false); }
  }

  async function openHostedCheck(action) {
    if (busy || !providerReady || (action === "start" && !panConsent)) return;
    setBusy(true);
    setError("");
    try {
      const { data, error } = await supabase.functions.invoke("kyc-cashfree", {
        body: { action, consent: action === "start" && panConsent }
      });
      if (error) throw error;
      await loadKYCStatus();
      if (!mountedRef.current || !data?.link) return;
      const link = new URL(data.link);
      if (link.origin !== "https://forms.cashfree.com" || link.username || link.password ||
          !link.pathname.startsWith("/verification/")) throw new Error();
      window.location.assign(link.href);
    } catch (error) {
      await loadKYCStatus();
      const code = error?.context?.status;
      setError(code === 409 ? "Check your verified mobile number and refresh your request."
        : code === 429 ? "Please wait before retrying. New checks are limited to one per day."
        : "Cashfree could not confirm the check. Refresh your status before retrying.");
    } finally { setBusy(false); }
  }

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [cameraOpen, setCameraOpen] =
    useState(false);

  const [cameraLoading, setCameraLoading] =
    useState(false);

  const [cameraError, setCameraError] =
    useState("");

  const [cameraReady, setCameraReady] =
    useState(false);

  const panValid =
    PAN_PATTERN.test(panNumber);

  const panVerified =
    panStatus === "verified";

  const faceVerified =
    faceStatus === "verified";

  const kycVerified =
    panVerified && faceVerified;

  const progress =
    kycVerified
      ? 100
      : panVerified
      ? 50
      : 0;

  /* =========================================
     STOP CAMERA
  ========================================= */

  function stopCamera() {
    cameraRequestRef.current += 1;

    if (streamRef.current) {
      streamRef.current
        .getTracks()
        .forEach((track) => track.stop());

      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    if (mountedRef.current) {
      setCameraOpen(false);
      setCameraReady(false);
      setCameraLoading(false);
    }
  }

  /* =========================================
     LOAD TRUSTED KYC STATUS
  ========================================= */

  async function loadKYCStatus() {
    const seq = ++statusSeq.current;
    if (
      !isSupabaseConfigured ||
      !supabase
    ) {
      setStatusLoading(false);
      return;
    }

    setStatusLoading(true);
    setError("");

    try {
      const {
        data,
        error: apiError,
      } = await supabase.rpc("spl_kyc_self", { p_action: "status" });
      if (seq !== statusSeq.current) return;

      if (!mountedRef.current) {
        return;
      }

      if (
        apiError ||
        !data ||
        data.user_id !== userId
      ) {
        throw new Error(
          "Invalid verification status"
        );
      }

      setTicket(data);
      const allowedStatuses = [
        "verified",
        "pending",
        "required",
        "rejected",
        "unavailable",
      ];

      const nextPanStatus =
        allowedStatuses.includes(
          data.pan_status
        )
          ? data.pan_status
          : "unavailable";

      const nextFaceStatus =
        nextPanStatus === "verified" &&
        allowedStatuses.includes(
          data.face_status
        )
          ? data.face_status
          : "locked";

      setPanStatus(nextPanStatus);

      setFaceStatus(nextFaceStatus);

      setRegisteredName(
        nextPanStatus === "verified" &&
        typeof data.registered_name === "string"
          ? data.registered_name
          : ""
      );

      setMaskedPan(
        nextPanStatus === "verified" &&
        typeof data.masked_pan === "string" &&
        /[*X]{4,}/.test(data.masked_pan)
          ? data.masked_pan
          : ""
      );

      if (nextPanStatus === "verified") {
        setPanNumber("");
        setPanConsent(false);
      }

      if (
        nextFaceStatus === "verified"
      ) {
        stopCamera();
      }
    } catch {
      if (!mountedRef.current) {
        return;
      }

      if (seq !== statusSeq.current) return;
      setTicket(null);
      setPanStatus("unavailable");
      setFaceStatus("unavailable");

      setRegisteredName("");
      setMaskedPan("");

      setError(
        "Unable to retrieve verification status. Please try again."
      );
    } finally {
      if (mountedRef.current && seq === statusSeq.current) {
        setStatusLoading(false);
      }
    }
  }

  /* =========================================
     INITIAL LOAD AND CLEANUP
  ========================================= */

  useEffect(() => {
    mountedRef.current = true;

    loadKYCStatus();
    let active = true;
    if (supabase && window.location.origin === "https://splleadx.vercel.app") {
      supabase.functions.invoke("kyc-cashfree", { body: { action: "availability" } })
        .then(({ data, error }) => { if (active) setProviderReady(!error && data?.ready === true); })
        .catch(() => { if (active) setProviderReady(false); });
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        stopCamera();
      }
    }

    function handlePageHide() {
      stopCamera();
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    window.addEventListener(
      "pagehide",
      handlePageHide
    );

    return () => {
      active = false;
      mountedRef.current = false;
      statusSeq.current += 1;

      stopCamera();

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      window.removeEventListener(
        "pagehide",
        handlePageHide
      );
    };
  }, [userId]);

  /* =========================================
     PAN NUMBER INPUT
  ========================================= */

  function handlePANChange(event) {
    const value = event.target.value
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 10);

    setPanNumber(value);
    setPanConsent(false);
    setError("");
  }

  /* =========================================
     PAN VERIFICATION REQUEST
  ========================================= */

  async function handlePANVerification(event) {
    event.preventDefault();

    if (
      busy ||
      statusLoading ||
      panVerified
    ) {
      return;
    }

    if (!panValid) {
      setError(
        "Enter a valid 10-character individual PAN."
      );

      return;
    }

    if (!panConsent) {
      setError(
        "Please provide your verification consent."
      );

      return;
    }

    if (
      !KYC_ENABLED ||
      !isSupabaseConfigured ||
      !supabase
    ) {
      setError(
        "PAN verification is currently unavailable. Your PAN has not been submitted."
      );

      return;
    }

    if (
      !["required", "rejected"].includes(
        panStatus
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      const {
        error: apiError,
      } = await supabase.functions.invoke(
        "kyc-verify-pan",
        {
          body: {
            pan: panNumber,
            consent: true,
          },
        }
      );

      if (!mountedRef.current) {
        return;
      }

      if (apiError) {
        throw apiError;
      }

      setPanNumber("");
      setPanConsent(false);

      await loadKYCStatus();
    } catch {
      if (mountedRef.current) {
        setError(
          "PAN verification could not be completed. Please check your details and try again."
        );
      }
    } finally {
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  }

  /* =========================================
     FRONT CAMERA PREVIEW
  ========================================= */

  async function startCamera() {
    if (cameraLoading || cameraOpen) {
      return;
    }

    setCameraError("");

    if (!window.isSecureContext) {
      setCameraError(
        "Camera access requires a secure HTTPS connection."
      );

      return;
    }

    if (
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        "Camera access is not supported by this browser."
      );

      return;
    }

    const requestID =
      ++cameraRequestRef.current;

    setCameraOpen(true);
    setCameraLoading(true);
    setCameraReady(false);

    let stream;

    try {
      stream =
        await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: {
              ideal: "user",
            },

            width: {
              ideal: 720,
            },

            height: {
              ideal: 720,
            },
          },

          audio: false,
        });

      if (
        !mountedRef.current ||
        requestID !== cameraRequestRef.current ||
        document.hidden
      ) {
        stream
          .getTracks()
          .forEach((track) => track.stop());

        return;
      }

      streamRef.current = stream;

      if (!videoRef.current) {
        throw new Error(
          "Camera preview unavailable"
        );
      }

      videoRef.current.srcObject = stream;

      await videoRef.current.play();

      if (
        mountedRef.current &&
        requestID === cameraRequestRef.current
      ) {
        setCameraReady(true);
      }
    } catch (cameraException) {
      if (
        !mountedRef.current ||
        requestID !== cameraRequestRef.current
      ) {
        return;
      }

      stopCamera();

      if (
        cameraException.name ===
        "NotAllowedError"
      ) {
        setCameraError(
          "Camera permission denied. Please allow camera access in your browser settings."
        );
      } else if (
        cameraException.name ===
        "NotFoundError"
      ) {
        setCameraError(
          "No camera was found on this device."
        );
      } else if (
        cameraException.name ===
        "NotReadableError"
      ) {
        setCameraError(
          "Camera is currently in use. Close other camera applications and try again."
        );
      } else {
        setCameraError(
          "Unable to open your camera. Please try again."
        );
      }
    } finally {
      if (
        mountedRef.current &&
        requestID === cameraRequestRef.current
      ) {
        setCameraLoading(false);
      }
    }
  }

  /* =========================================
     SECURE HOSTED FACE VERIFICATION
  ========================================= */

  async function startFaceVerification() {
    if (
      busy ||
      !panVerified ||
      faceVerified ||
      !faceConsent
    ) {
      return;
    }

    if (
      !KYC_ENABLED ||
      !isSupabaseConfigured ||
      !supabase ||
      !KYC_PROVIDER_ORIGIN
    ) {
      setError(
        "Secure face verification is currently unavailable."
      );

      return;
    }

    if (
      !["required", "rejected"].includes(
        faceStatus
      )
    ) {
      return;
    }

    stopCamera();

    setBusy(true);
    setError("");

    try {
      const {
        data,
        error: apiError,
      } = await supabase.functions.invoke(
        "kyc-face-session",
        {
          body: {
            face_consent: true,

            profile_photo_consent:
              photoConsent,
          },
        }
      );

      if (!mountedRef.current) {
        return;
      }

      if (
        apiError ||
        !data?.verification_url
      ) {
        throw new Error(
          "Session unavailable"
        );
      }

      const verificationURL =
        new URL(data.verification_url);

      const allowedOrigin =
        new URL(KYC_PROVIDER_ORIGIN);

      if (
        verificationURL.protocol !== "https:" ||
        allowedOrigin.protocol !== "https:" ||
        verificationURL.origin !==
          allowedOrigin.origin ||
        verificationURL.username ||
        verificationURL.password
      ) {
        throw new Error(
          "Invalid verification destination"
        );
      }

      window.location.assign(
        verificationURL.href
      );
    } catch {
      if (mountedRef.current) {
        setError(
          "Unable to start secure face verification. Please try again."
        );
      }
    } finally {
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  }

  /* =========================================
     PAGE INTERFACE
  ========================================= */

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={pageVariants}
      className="
        mx-auto w-full max-w-2xl
        space-y-5 pb-24 text-white
      "
    >
      {/* HEADER */}

      <motion.div
        variants={itemVariants}
        className="flex items-center justify-between gap-3"
      >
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
            "
          >
            <ArrowLeft size={20} />
          </motion.button>

          <div>
            <div className="mb-1 flex items-center gap-1.5">
              <Sparkles
                size={12}
                className="text-amber-300"
              />

              <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-amber-200">
                SPL LEADX IDENTITY
              </span>
            </div>

            <h1 className="text-xl font-black sm:text-2xl">
              KYC{" "}
              <span className="text-emerald-400">
                Verification
              </span>
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={loadKYCStatus}
          disabled={
            statusLoading || busy
          }
          aria-label="Refresh KYC status"
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-2xl
            border border-emerald-400/20
            bg-emerald-400/10
            text-emerald-300
            disabled:opacity-40
          "
        >
          <RefreshCw
            size={19}
            className={
              statusLoading
                ? "animate-spin"
                : ""
            }
          />
        </button>
      </motion.div>

      {/* =====================================
          PREMIUM PROGRESS CARD
      ===================================== */}

      <motion.section
        variants={itemVariants}
        className="
          relative isolate overflow-hidden
          rounded-[28px]
          border border-emerald-400/20
          bg-gradient-to-br
          from-[#063937]
          via-[#09243b]
          to-[#071323]
          p-5
          shadow-[0_18px_45px_rgba(0,0,0,0.25)]
        "
      >
        <div
          aria-hidden="true"
          className="
            absolute -right-24 -top-24
            -z-10 h-64 w-64
            rounded-full
            border border-emerald-300/10
            bg-emerald-400/5
          "
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold">
              Identity Verification
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Complete both verification steps
            </p>
          </div>

          {statusLoading ? (
            <LoaderCircle
              size={20}
              className="animate-spin text-emerald-300"
            />
          ) : (
            <StatusBadge
              status={
                kycVerified
                  ? "verified"
                  : panVerified
                  ? faceStatus
                  : panStatus !== "required" ? panStatus
                  : !ticket?.request_id ? "initial"
                  : ticket.acknowledged_at ? "acknowledged" : "requested"
              }
            />
          )}
        </div>

        <div className="mt-7 flex items-start justify-between gap-2">
          <StepIndicator
            number="1"
            title="PAN Verification"
            icon={CreditCard}
            completed={panVerified}
            active={!panVerified}
          />

          <div className="mt-7 h-[2px] flex-1 overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: panVerified
                  ? "100%"
                  : "0%",
              }}
              transition={{ duration: 0.5 }}
              className="h-full bg-emerald-400"
            />
          </div>

          <StepIndicator
            number="2"
            title="Face Verification"
            icon={ScanFace}
            completed={faceVerified}
            active={panVerified && !faceVerified}
          />
        </div>

        {ticket?.request_id && panStatus !== "unavailable" &&
          !statusLoading && (
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  Verification Progress
                </span>

                <span className="font-bold text-emerald-300">
                  {progress}%
                </span>
              </div>

              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="h-2 overflow-hidden rounded-full bg-white/10"
              >
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: `${progress}%`,
                  }}
                  transition={{ duration: 0.6 }}
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                />
              </div>
            </div>
          )}
      </motion.section>

      <DocumentKycWizard key={userId} userId={userId} />

      {/* SERVICE STATUS */}

      {ticket && !kycVerified && (
        <section className="space-y-3 rounded-3xl border border-emerald-400/20 bg-[#0b2030] p-5">
          <h2 className="font-bold" role="status">
            {!ticket.request_id ? "Start your KYC request" : ticket.acknowledged_at ? "Request acknowledged" : "Request received"}
          </h2>
          <p className="text-sm leading-6 text-slate-300">
            {ticket.request_id ? "Reference " + ticket.request_id.slice(0, 8).toUpperCase() + " · " +
              new Date(ticket.requested_at).toLocaleDateString("en-IN") :
              "Send your account ID to the SPL LEADX team to request verification. No PAN or photo is needed for this step."}
          </p>
          {!providerReady && <p className="text-xs leading-5 text-amber-200">Automated PAN checks are not available yet. Use the protected document workflow above when available, or the self-check below. A self-report does not verify identity.</p>}
          {!ticket.request_id ? (
            <button type="button" disabled={busy || statusLoading} onClick={() => changeTicket("request")}
              className="w-full rounded-xl bg-emerald-400 px-4 py-3 font-bold text-slate-950 disabled:opacity-50">Request KYC</button>
          ) : panStatus === "required" && (
            <button type="button" disabled={busy || statusLoading} className="py-2 text-xs text-slate-300 underline"
              onClick={() => changeTicket("cancel")}>Cancel request</button>
          )}
        </section>
      )}

      {error && (
        <MessageBox type="error">
          {error}
        </MessageBox>
      )}

      <ManualPanCheck key={ticket?.request_id || "new"} ticket={ticket} loading={statusLoading} busy={busy} onReport={changeTicket} providerReady={providerReady} />

      {/* =====================================
          STEP 01 PAN VERIFICATION
      ===================================== */}

      <motion.section
        variants={itemVariants}
        className="
          rounded-3xl
          border border-white/[0.08]
          bg-gradient-to-br
          from-[#0c2034]
          to-[#071321]
          p-5
        "
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="
                flex h-12 w-12
                items-center justify-center
                rounded-2xl
                border border-amber-300/20
                bg-amber-400/10
                text-amber-300
              "
            >
              <CreditCard size={23} />
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                Step 01
              </p>

              <h2 className="mt-1 text-base font-extrabold">
                PAN Verification
              </h2>
            </div>
          </div>

          <StatusBadge status={!providerReady && panStatus === "required" ? "unavailable" : panStatus} />
        </div>

        <AnimatePresence mode="wait">
          {panVerified ? (
            <motion.div
              key="verified-pan"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-5 space-y-3"
            >
              <MessageBox type="success">
                Your PAN has been successfully
                verified.
              </MessageBox>

              <div className="rounded-2xl border border-emerald-300/15 bg-emerald-400/5 p-4">
                <div className="flex items-center gap-2">
                  <UserRound
                    size={16}
                    className="text-emerald-300"
                  />

                  <p className="text-xs text-slate-400">
                    Registered Legal Name
                  </p>

                  <Lock
                    size={12}
                    className="text-slate-500"
                  />
                </div>

                <p className="mt-2 break-words text-lg font-extrabold">
                  {registeredName ||
                    "Name unavailable"}
                </p>

                {maskedPan && (
                  <p className="mt-2 font-mono text-sm tracking-widest text-slate-300">
                    {maskedPan}
                  </p>
                )}
              </div>
            </motion.div>
          ) : ticket?.request_id && providerReady ? (
            <div className="mt-5 space-y-4">
              {panStatus !== "pending" && (
                <label className="flex items-start gap-3 text-sm leading-6">
                  <input type="checkbox" checked={panConsent} onChange={e=>setPanConsent(e.target.checked)} className="mt-1" />
                  I consent to sharing my verified mobile number with Cashfree for a hosted PAN check. I will enter my PAN on Cashfree.
                </label>
              )}
              <button type="button" disabled={busy || statusLoading || (panStatus !== "pending" && !panConsent)}
                onClick={() => openHostedCheck(panStatus === "pending" ? "refresh" : "start")}
                className="min-h-12 w-full rounded-xl bg-emerald-400 px-4 font-bold text-slate-950 disabled:opacity-40">
                {panStatus === "pending" ? "Check status or resume" : "Continue to Cashfree"}
              </button>
            </div>
          ) : panStatus === "pending" ? (
            <div className="mt-5">
              <MessageBox type="info">
                Your PAN verification is under
                review. Refresh your status later.
              </MessageBox>
            </div>
          ) : !KYC_ENABLED ? (
            <p className="mt-4 text-sm leading-6 text-slate-300">Automated verification is not connected. Use the separate document workflow above when available, or the free self-check. Neither is government PAN verification.</p>
          ) : (
            <motion.form
              key="pan-form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              onSubmit={handlePANVerification}
              className="mt-5 space-y-4"
            >
              {panStatus === "rejected" && (
                <MessageBox type="error">
                  Your previous PAN verification
                  was unsuccessful. Please check
                  your details.
                </MessageBox>
              )}

              <div>
                <label
                  htmlFor="pan-number"
                  className="mb-2 block text-xs font-semibold text-slate-300"
                >
                  PAN Number
                </label>

                <div
                  className={`
                    flex items-center gap-3
                    rounded-2xl border
                    bg-[#040e1b]
                    px-4 py-4
                    transition-all duration-300
                    ${
                      panValid
                        ? "border-emerald-400/40"
                        : "border-white/10 focus-within:border-emerald-400/40"
                    }
                  `}
                >
                  <Fingerprint
                    size={21}
                    className="shrink-0 text-slate-400"
                  />

                  <input
                    id="pan-number"
                    type="text"
                    value={panNumber}
                    onChange={handlePANChange}
                    disabled={busy || statusLoading}
                    placeholder="Enter your PAN"
                    maxLength={10}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    className="
                      min-w-0 flex-1
                      bg-transparent
                      font-mono text-base
                      font-bold uppercase
                      tracking-[0.12em]
                      text-white outline-none
                      placeholder:text-xs
                      placeholder:font-normal
                      placeholder:normal-case
                      placeholder:tracking-normal
                      placeholder:text-slate-500
                    "
                  />

                  {panValid && (
                    <CheckCircle2
                      size={19}
                      className="shrink-0 text-emerald-400"
                    />
                  )}
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <span
                    className={`
                      text-[11px]
                      ${
                        panValid
                          ? "text-emerald-300"
                          : "text-slate-400"
                      }
                    `}
                  >
                    {panValid
                      ? "Valid PAN format"
                      : "Enter your individual PAN"}
                  </span>

                  <span className="text-[11px] text-slate-500">
                    {panNumber.length}/10
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
                <div className="flex items-center gap-2">
                  <UserRound
                    size={16}
                    className="text-slate-400"
                  />

                  <span className="text-xs text-slate-400">
                    Registered Name
                  </span>

                  <Lock
                    size={12}
                    className="text-slate-500"
                  />
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  Your registered name will
                  appear here when returned by
                  the verification provider.
                </p>
              </div>

              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={panConsent}
                  disabled={!KYC_ENABLED || busy}
                  onChange={(event) =>
                    setPanConsent(
                      event.target.checked
                    )
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-400"
                />

                <span className="text-xs leading-relaxed text-slate-400">
                  I confirm that this PAN belongs
                  to me and consent to its
                  verification through the
                  authorized identity verification
                  provider.
                </span>
              </label>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                disabled={
                  !KYC_ENABLED ||
                  !panValid ||
                  !panConsent ||
                  busy ||
                  statusLoading ||
                  !["required", "rejected"].includes(
                    panStatus
                  )
                }
                className="
                  flex w-full
                  items-center justify-center
                  gap-2 rounded-2xl
                  bg-gradient-to-r
                  from-emerald-400
                  to-teal-400
                  px-4 py-4
                  text-sm font-black
                  text-slate-950
                  shadow-[0_8px_24px_rgba(16,185,129,0.15)]
                  transition-all
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "
              >
                {busy ? (
                  <>
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />

                    Processing...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={19} />

                    Verify PAN

                    <ChevronRight size={17} />
                  </>
                )}
              </motion.button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.section>

      {/* =====================================
          STEP 02 FACE VERIFICATION
      ===================================== */}

      <motion.section
        variants={itemVariants}
        className="
          rounded-3xl
          border border-white/[0.08]
          bg-gradient-to-br
          from-[#0b2032]
          to-[#071321]
          p-5
        "
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
              <ScanFace size={24} />
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                Step 02
              </p>

              <h2 className="mt-1 text-base font-extrabold">
                Face Verification
              </h2>
            </div>
          </div>

          <StatusBadge
            status={
              panVerified
                ? faceStatus
                : "locked"
            }
          />
        </div>

        {faceVerified ? (
          <div className="mt-5">
            <MessageBox type="success">
              Your face verification has been
              completed successfully.
            </MessageBox>
          </div>
        ) : (
          <>
            {!panVerified && (
              <div className="mt-5">
                <MessageBox type="info">
                  Complete PAN verification to
                  unlock face verification.
                  You can preview your camera
                  before starting.
                </MessageBox>
              </div>
            )}

            {faceStatus === "pending" && (
              <div className="mt-5">
                <MessageBox type="info">
                  Your face verification is
                  currently under review.
                </MessageBox>
              </div>
            )}

            {faceStatus === "rejected" && (
              <div className="mt-5">
                <MessageBox type="error">
                  Face verification was
                  unsuccessful. Please retry in
                  good lighting.
                </MessageBox>
              </div>
            )}

            {/* CIRCULAR CAMERA PREVIEW */}

            <div className="relative mx-auto mt-7 aspect-square w-full max-w-[260px]">
              <div
                className="
                  absolute inset-0
                  rounded-full
                  border border-emerald-400/20
                "
              />

              <div
                className="
                  absolute inset-2
                  rounded-full
                  border-2
                  border-dashed
                  border-emerald-400/35
                "
              />

              <div
                className="
                  absolute inset-4
                  overflow-hidden
                  rounded-full
                  border-2
                  border-emerald-300/30
                  bg-[#040e19]
                  shadow-[0_0_30px_rgba(16,185,129,0.12)]
                "
              >
                <video
                  ref={videoRef}
                  muted
                  autoPlay
                  playsInline
                  className={`
                    h-full w-full
                    -scale-x-100 object-cover
                    ${
                      cameraReady
                        ? "block"
                        : "invisible"
                    }
                  `}
                />

                {!cameraReady && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    {cameraLoading ? (
                      <LoaderCircle
                        size={40}
                        className="animate-spin text-emerald-300"
                      />
                    ) : (
                      <>
                        <ScanFace
                          size={72}
                          strokeWidth={1.1}
                          className="text-emerald-300/50"
                        />

                        <p className="text-xs text-slate-400">
                          Camera Preview
                        </p>
                      </>
                    )}
                  </div>
                )}

                {cameraReady && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ top: "10%" }}
                    animate={{
                      top: ["10%", "90%", "10%"],
                    }}
                    transition={{
                      duration: 3.5,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="
                      pointer-events-none
                      absolute left-0 right-0
                      h-[2px]
                      bg-gradient-to-r
                      from-transparent
                      via-emerald-300
                      to-transparent
                      shadow-[0_0_14px_rgba(52,211,153,0.8)]
                    "
                  />
                )}
              </div>

              {cameraOpen && (
                <button
                  type="button"
                  onClick={stopCamera}
                  aria-label="Close camera"
                  className="
                    absolute right-0 top-0
                    flex h-11 w-11
                    items-center justify-center
                    rounded-full
                    border border-white/10
                    bg-[#122337]
                    text-white
                  "
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <p className="mt-5 text-center text-sm font-semibold text-white">
              {cameraReady
                ? "Position your face inside the circle"
                : "Prepare for face verification"}
            </p>

            <p className="mt-2 text-center text-[11px] leading-relaxed text-slate-400">
              Camera preview only. No image is
              captured, uploaded or verified
              during this preview.
            </p>

            {cameraError && (
              <div className="mt-4">
                <MessageBox type="error">
                  {cameraError}
                </MessageBox>
              </div>
            )}

            {!KYC_PROVIDER_ORIGIN && <p className="mt-3 text-center text-xs text-amber-200">Live face verification is not connected yet.</p>}
            {/* CAMERA CONTROLS */}

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={
                cameraOpen
                  ? stopCamera
                  : startCamera
              }
              className="
                mt-5 flex w-full
                items-center justify-center
                gap-2 rounded-2xl
                border border-sky-400/20
                bg-sky-400/10
                py-3.5 text-sm font-bold
                text-sky-300
                transition hover:bg-sky-400/20
              "
            >
              {cameraOpen ? (
                <>
                  <CameraOff size={18} />

                  Close Camera
                </>
              ) : (
                <>
                  <Camera size={18} />

                  Preview Front Camera
                </>
              )}
            </motion.button>

            {/* FACE INSTRUCTIONS */}

            <div className="mt-5 space-y-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
              <FaceInstruction
                icon={Sun}
                title="Use a well-lit environment."
              />

              <FaceInstruction
                icon={Eye}
                title="Look directly into the camera."
              />

              <FaceInstruction
                icon={ScanFace}
                title="Keep your entire face visible."
              />

              <FaceInstruction
                icon={UserRound}
                title="Remove sunglasses and face coverings."
              />
            </div>

            {/* VERIFICATION CONSENT */}

            <label className="mt-5 flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={faceConsent}
                disabled={
                  !panVerified ||
                  !KYC_ENABLED ||
                  busy
                }
                onChange={(event) =>
                  setFaceConsent(
                    event.target.checked
                  )
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-400"
              />

              <span className="text-xs leading-relaxed text-slate-400">
                I consent to live selfie
                capture, liveness detection
                and face matching against my
                verified identity document.
              </span>
            </label>

            {/* OPTIONAL PROFILE PHOTO CONSENT */}

            <label className="mt-4 flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={photoConsent}
                disabled={
                  !panVerified ||
                  !KYC_ENABLED ||
                  busy
                }
                onChange={(event) =>
                  setPhotoConsent(
                    event.target.checked
                  )
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-400"
              />

              <span className="text-xs leading-relaxed text-slate-400">
                I allow SPL LEADX to use my
                verified selfie as my private
                account profile picture.
                This is optional.
              </span>
            </label>

            {/* START SECURE VERIFICATION */}

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={startFaceVerification}
              disabled={
                !KYC_ENABLED ||
                !KYC_PROVIDER_ORIGIN ||
                !panVerified ||
                !faceConsent ||
                busy ||
                statusLoading ||
                !["required", "rejected"].includes(
                  faceStatus
                )
              }
              className="
                mt-5 flex w-full
                items-center justify-center
                gap-2 rounded-2xl
                bg-gradient-to-r
                from-emerald-400
                to-teal-400
                py-4 text-sm font-black
                text-slate-950
                transition-all
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              {busy ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : panVerified ? (
                <ScanFace size={20} />
              ) : (
                <Lock size={18} />
              )}

              Start Face Verification
            </motion.button>
          </>
        )}
      </motion.section>

      {/* =====================================
          SUCCESS CARD
      ===================================== */}

      {kycVerified && (
        <motion.section
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="
            rounded-3xl
            border border-emerald-400/25
            bg-emerald-400/[0.08]
            p-6 text-center
          "
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{
              type: "spring",
              stiffness: 180,
              damping: 15,
            }}
            className="
              mx-auto flex h-20 w-20
              items-center justify-center
              rounded-full
              bg-emerald-400/15
              text-emerald-300
            "
          >
            <BadgeCheck size={46} />
          </motion.div>

          <h2 className="mt-5 text-xl font-black text-emerald-300">
            Identity Verified
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Your PAN and face verification
            have been completed successfully.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate("/app/profile")
            }
            className="mt-5 w-full rounded-2xl bg-emerald-400 py-3.5 text-sm font-bold text-slate-950"
          >
            Return to Profile
          </button>
        </motion.section>
      )}

      {/* =====================================
          PRIVACY INFORMATION
      ===================================== */}

      <motion.section
        variants={itemVariants}
        className="
          flex items-start gap-3
          rounded-2xl
          border border-white/[0.06]
          bg-[#091624]
          p-4
        "
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
          <Shield size={20} />
        </div>

        <div>
          <h3 className="text-sm font-bold text-white">
            Privacy & Identity
          </h3>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Review how your identity information
            is collected, processed and stored
            before completing verification.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate("/app/legal")
            }
            className="mt-3 flex items-center gap-1 text-xs font-bold text-emerald-300"
          >
            View Privacy Policies

            <ChevronRight size={14} />
          </button>
        </div>
      </motion.section>

      <div className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-slate-500">
        <Lock size={12} />

        SPL LEADX · Identity Verification
      </div>
    </motion.div>
  );
}
