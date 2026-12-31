import { useState } from "react";

import {
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  MapPin,
  BadgeCheck,
  Clock3,
  ShieldCheck,
  LockKeyhole,
  Plus,
  ChevronDown,
  AlertCircle,
  CircleX,
  FileSearch,
  RefreshCw,
  Headphones,
  CalendarDays,
  LoaderCircle,
} from "lucide-react";

import {
  formatFullAddress,
} from "../services/addressService";

/* =========================================
   ADDRESS VERIFICATION STATUS
========================================= */

const STATUS_CONFIG = {
  verified: {
    label: "Verified",
    icon: BadgeCheck,
    style:
      "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    description:
      "Your residential address was manually verified by SPL LEADX.",
  },

  pending: {
    label: "Pending",
    icon: Clock3,
    style:
      "border-amber-400/20 bg-amber-400/10 text-amber-300",
    description:
      "Your address has been submitted and is awaiting verification.",
  },

  under_review: {
    label: "Under Review",
    icon: FileSearch,
    style:
      "border-sky-400/20 bg-sky-400/10 text-sky-300",
    description:
      "Your residential address is currently under review.",
  },

  rejected: {
    label: "Rejected",
    icon: CircleX,
    style:
      "border-red-400/20 bg-red-400/10 text-red-300",
    description:
      "Address verification was unsuccessful. Please contact support.",
  },

  verification_required: {
    label: "Action Required",
    icon: AlertCircle,
    style:
      "border-orange-400/20 bg-orange-400/10 text-orange-300",
    description:
      "The reviewer requested a correction. Update your address and submit it for a new review.",
  },

  unknown: {
    label: "Status Unavailable",
    icon: AlertCircle,
    style:
      "border-slate-400/20 bg-slate-400/10 text-slate-300",
    description:
      "Your verification status is currently unavailable.",
  },
};

/* =========================================
   DATE FORMATTER
========================================= */

function formatAddressDate(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

/* =========================================
   STATUS BADGE
========================================= */

function VerificationBadge({ config }) {
  const Icon = config.icon;

  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        rounded-full border
        px-2.5 py-1.5
        text-[11px] font-semibold
        ${config.style}
      `}
    >
      <Icon
        size={14}
        strokeWidth={2.2}
        aria-hidden="true"
      />

      {config.label}
    </span>
  );
}

/* =========================================
   ADDRESS DETAIL ROW
========================================= */

function AddressRow({ label, value }) {
  if (!value) return null;

  return (
    <div className="min-w-0">
      <dt
        className="
          text-[11px] font-medium
          uppercase tracking-wider
          text-slate-400
        "
      >
        {label}
      </dt>

      <dd
        className="
          mt-1 break-words
          text-sm font-semibold
          leading-6 text-slate-100
        "
      >
        {value}
      </dd>
    </div>
  );
}

/* =========================================
   MAIN ADDRESS CARD
========================================= */

export default function VerifiedAddressCard({
  address,
  loading = false,
  error = "",
  onAddAddress,
  onRetry,
  onContactSupport,
}) {
  const [expanded, setExpanded] =
    useState(false);

  const reduceMotion = useReducedMotion();

  const status = address?.verification_status;

  const config = Object.prototype.hasOwnProperty.call(
    STATUS_CONFIG,
    status
  )
    ? STATUS_CONFIG[status]
    : STATUS_CONFIG.unknown;

  const isVerified = status === "verified";

  const requiresSupport =
    status === "rejected" ||
    status === "verification_required";

  const submittedDate = formatAddressDate(
    address?.submitted_at
  );

  const verifiedDate = formatAddressDate(
    address?.verified_at
  );

  const fullAddress = address
    ? formatFullAddress(address)
    : "";

  /* =====================================
     LOADING STATE
  ===================================== */

  if (loading) {
    return (
      <section
        aria-busy="true"
        aria-label="Loading residential address"
        className="
          animate-pulse rounded-[22px]
          border border-white/[0.07]
          bg-[#081525] p-5
          motion-reduce:animate-none
        "
      >
        <div className="flex items-center gap-3">
          <div
            className="
              h-11 w-11 rounded-2xl
              bg-slate-700/50
            "
          />

          <div className="flex-1 space-y-2">
            <div
              className="
                h-4 w-36 rounded-lg
                bg-slate-700/50
              "
            />

            <div
              className="
                h-3 w-24 rounded-lg
                bg-slate-700/40
              "
            />
          </div>

          <LoaderCircle
            size={19}
            className="
              animate-spin text-emerald-300
              motion-reduce:animate-none
            "
          />
        </div>

        <div className="mt-5 space-y-3">
          <div className="h-3 rounded bg-slate-700/40" />
          <div className="h-3 w-4/5 rounded bg-slate-700/40" />
          <div className="h-3 w-3/5 rounded bg-slate-700/40" />
        </div>
      </section>
    );
  }

  /* =====================================
     ERROR STATE
  ===================================== */

  if (error || address === undefined) {
    return (
      <section
        role="alert"
        className="
          rounded-[22px]
          border border-red-400/15
          bg-red-400/[0.05] p-5
        "
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            size={21}
            className="shrink-0 text-red-300"
          />

          <div>
            <h3 className="font-semibold text-white">
              Residential Address
            </h3>

            <p
              className="
                mt-1 text-sm leading-6
                text-slate-400
              "
            >
              Unable to load your address.
              Please try again.
            </p>
          </div>
        </div>

        {typeof onRetry === "function" && (
          <button
            type="button"
            onClick={onRetry}
            className="
              mt-4 flex min-h-11 w-full
              items-center justify-center
              gap-2 rounded-xl
              border border-white/10
              bg-white/[0.05]
              text-sm font-semibold
              text-white
              hover:bg-white/10
            "
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        )}
      </section>
    );
  }

  /* =====================================
     NO ADDRESS SUBMITTED
  ===================================== */

  if (address === null) {
    return (
      <motion.section
        initial={
          reduceMotion
            ? false
            : { opacity: 0, y: 12 }
        }
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="
          relative overflow-hidden
          rounded-[22px]
          border border-cyan-400/15
          bg-gradient-to-br
          from-[#0b2134]
          via-[#081728]
          to-[#06111f]
          p-5
        "
      >
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -right-12 -top-12
            h-36 w-36 rounded-full
            bg-cyan-400/[0.06]
            blur-3xl
          "
        />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div
              className="
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-2xl
                border border-cyan-400/20
                bg-cyan-400/10
                text-cyan-300
              "
            >
              <MapPin size={22} />
            </div>

            <div>
              <h3
                className="
                  text-[15px] font-bold
                  text-white
                "
              >
                Residential Address
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Not added yet
              </p>
            </div>
          </div>

          <p
            className="
              mt-4 text-[13px]
              leading-6 text-slate-400
            "
          >
            Add your current residential address
            to complete your personal information.
          </p>

          <button
            type="button"
            onClick={onAddAddress}
            disabled={
              typeof onAddAddress !== "function"
            }
            className="
              mt-5 flex min-h-[48px]
              w-full items-center
              justify-center gap-2
              rounded-2xl
              border border-emerald-400/25
              bg-emerald-400/10
              px-4 py-3
              text-sm font-semibold
              text-emerald-300
              transition-all
              enabled:hover:bg-emerald-400/20
              enabled:active:scale-[0.98]
              disabled:opacity-40
            "
          >
            <Plus size={19} />
            Add Residential Address
          </button>

          <div
            className="
              mt-4 flex items-start gap-2
              text-xs leading-5
              text-slate-400
            "
          >
            <LockKeyhole
              size={14}
              className="mt-0.5 shrink-0 text-amber-300"
            />

            <span>
              Your address will be locked after
              submission.
            </span>
          </div>
        </div>
      </motion.section>
    );
  }

  /* =====================================
     SUBMITTED ADDRESS
  ===================================== */

  return (
    <motion.section
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 12 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`
        relative overflow-hidden
        rounded-[22px] border
        bg-gradient-to-br
        from-[#0b2031]
        via-[#081728]
        to-[#06111f]
        p-5
        ${
          isVerified
            ? "border-emerald-400/20"
            : "border-white/[0.09]"
        }
      `}
    >
      {/* Decorative accent */}

      <div
        aria-hidden="true"
        className={`
          absolute inset-x-0 top-0
          h-px bg-gradient-to-r
          from-transparent to-transparent
          ${
            isVerified
              ? "via-emerald-300/60"
              : "via-cyan-300/30"
          }
        `}
      />

      {/* Header */}

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-3
        "
      >
        <div className="flex items-center gap-3">
          <div
            className={`
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-2xl border
              ${
                isVerified
                  ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                  : "border-cyan-400/15 bg-cyan-400/10 text-cyan-300"
              }
            `}
          >
            <MapPin size={22} />
          </div>

          <div>
            <h3
              className="
                text-[15px] font-bold
                text-white
              "
            >
              Residential Address
            </h3>

            <div
              className="
                mt-1 flex items-center
                gap-1.5 text-[11px]
                text-slate-400
              "
            >
              <LockKeyhole size={12} />
              Read-only
            </div>
          </div>
        </div>

        <VerificationBadge config={config} />
      </div>

      {/* Complete address */}

      <div
        className="
          mt-5 rounded-2xl
          border border-white/[0.06]
          bg-black/15 p-4
        "
      >
        <p
          className="
            break-words text-sm
            font-medium leading-7
            text-slate-100
          "
        >
          {fullAddress}
        </p>
      </div>

      {/* Verification information */}

      <div
        className="
          mt-4 flex items-start gap-2.5
        "
      >
        {isVerified ? (
          <ShieldCheck
            size={17}
            className="
              mt-0.5 shrink-0
              text-emerald-300
            "
          />
        ) : (
          <config.icon
            size={17}
            className="
              mt-0.5 shrink-0
              text-slate-400
            "
          />
        )}

        <p
          className="
            text-xs leading-5
            text-slate-400
          "
        >
          {config.description}
        </p>
      </div>

      {/* Expandable details */}

      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          setExpanded((previous) => !previous);
        }}
        className="
          mt-4 flex min-h-11
          w-full items-center
          justify-between gap-3
          border-t border-white/[0.07]
          pt-3 text-sm font-medium
          text-cyan-300
        "
      >
        <span>
          {expanded
            ? "Hide Address Details"
            : "View Address Details"}
        </span>

        <ChevronDown
          size={18}
          className={`
            transition-transform
            motion-reduce:transition-none
            ${expanded ? "rotate-180" : ""}
          `}
        />
      </button>

      {expanded && (
        <motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: -5 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="
            mt-4 rounded-2xl
            border border-white/[0.06]
            bg-[#050f1d] p-4
          "
        >
          <dl
            className="
              grid grid-cols-1 gap-4
              sm:grid-cols-2
            "
          >
            <AddressRow
              label="House / Flat Number"
              value={address.house_number}
            />

            <AddressRow
              label="Street / Locality"
              value={address.street_locality}
            />

            <AddressRow
              label="City / Village"
              value={address.city_village}
            />

            <AddressRow
              label="Landmark"
              value={address.landmark}
            />

            <AddressRow
              label="Post Office"
              value={address.post_office}
            />

            <AddressRow
              label="District"
              value={address.district_name}
            />

            <AddressRow
              label="State / UT"
              value={address.state_name}
            />

            <AddressRow
              label="PIN Code"
              value={address.pin_code}
            />

            <AddressRow
              label="Country"
              value="India"
            />
          </dl>

          {(submittedDate || verifiedDate) && (
            <div
              className="
                mt-5 space-y-3
                border-t border-white/[0.07]
                pt-4
              "
            >
              {submittedDate && (
                <div
                  className="
                    flex flex-wrap items-center
                    gap-2 text-xs text-slate-400
                  "
                >
                  <CalendarDays size={14} />

                  <span>
                    Submitted on {submittedDate}
                  </span>
                </div>
              )}

              {isVerified && verifiedDate && (
                <div
                  className="
                    flex flex-wrap items-center
                    gap-2 text-xs text-emerald-300
                  "
                >
                  <BadgeCheck size={15} />

                  <span>
                    Verified on {verifiedDate}
                  </span>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}

      {/* Support action */}

      {requiresSupport &&
        typeof onContactSupport === "function" && (
          <button
            type="button"
            onClick={onContactSupport}
            className="
              mt-4 flex min-h-11
              w-full items-center
              justify-center gap-2
              rounded-xl
              border border-cyan-400/15
              bg-cyan-400/[0.08]
              px-4 py-3 text-sm
              font-semibold text-cyan-300
              hover:bg-cyan-400/15
            "
          >
            <Headphones size={17} />
            Contact Support
          </button>
        )}

      {status==="verification_required"&&typeof onAddAddress==="function"&&<button type="button" onClick={onAddAddress} className="mt-3 w-full rounded-xl bg-cyan-300 px-4 py-3 text-sm font-bold text-slate-950">Correct and resubmit address</button>}
      {address?.verification_note&&<p className="mt-3 text-xs text-amber-200">Review note: {({incomplete:"Incomplete address",mismatch:"Address details mismatch",evidence_required:"Independent evidence required",unverifiable:"Could not verify address"})[address.verification_note]||"Please contact support."}</p>}
      {/* Permanent lock notice */}

      <div
        className="
          mt-4 flex items-center
          gap-2 rounded-xl
          bg-white/[0.03]
          px-3 py-3
        "
      >
        <LockKeyhole
          size={15}
          className="shrink-0 text-amber-300"
        />

        <p
          className="
            text-[11px] font-medium
            leading-5 text-slate-400
          "
        >
          {status==="verification_required"?"Correction authorized by reviewer. Submit the corrected address to lock it again.":"Address locked after submission. Editing is disabled."}
        </p>
      </div>
    </motion.section>
  );
}
