import React, {
  useMemo,
  useState,
} from "react";

import {
  motion,
} from "framer-motion";

import {
  House,
  MapPin,
  Building2,
  Navigation,
  Landmark,
  Mail,
  Fingerprint,
  Lock,
  ShieldCheck,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Eye,
  X,
  LoaderCircle,
} from "lucide-react";

import PremiumLocationSelect
  from "./PremiumLocationSelect";

import {
  isValidIndianPin,
  formatFullAddress,
} from "../services/addressService";

/* =========================================
   INITIAL ADDRESS
========================================= */

const initialAddress = {
  country_code: "IN",
  state_code: "",
  state_name: "",
  district_code: "",
  district_name: "",
  house_number: "",
  street_locality: "",
  city_village: "",
  landmark: "",
  post_office: "",
  pin_code: "",
};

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
      staggerChildren: 0.055,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 12,
  },

  visible: {
    opacity: 1,
    y: 0,

    transition: {
      duration: 0.28,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

/* =========================================
   PREMIUM INPUT FIELD
========================================= */

function AddressInput({
  label,
  name,
  value,
  onChange,
  onBlur,
  placeholder,
  icon: Icon,
  error,
  required = false,
  disabled = false,
  maxLength = 150,
  inputMode = "text",
  autoComplete = "off",
  valid = false,
}) {
  const [focused, setFocused] =
    useState(false);

  const errorId = `${name}-error`;

  return (
    <motion.div
      variants={itemVariants}
      className="space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={name}
          className="
            text-xs font-semibold
            text-slate-300
          "
        >
          {label}

          {required && (
            <span className="ml-1 text-red-400">
              *
            </span>
          )}
        </label>

        {!required && (
          <span
            className="
              text-[10px] font-medium
              text-slate-500
            "
          >
            Optional
          </span>
        )}
      </div>

      <div
        className={`
          flex min-h-[60px]
          items-center gap-3
          rounded-2xl border
          px-3.5 py-2.5
          transition-all duration-300
          ${
            error
              ? "border-red-400/40 bg-red-400/[0.04]"
              : focused
              ? "border-emerald-400/50 bg-emerald-400/[0.04] shadow-[0_0_20px_rgba(16,185,129,0.08)]"
              : valid
              ? "border-emerald-400/20 bg-[#081b26]"
              : "border-white/[0.08] bg-[#061321]"
          }
        `}
      >
        <div
          className={`
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl border
            transition-all duration-300
            ${
              error
                ? "border-red-400/15 bg-red-400/10 text-red-300"
                : focused
                ? "border-emerald-300/20 bg-emerald-400/10 text-emerald-300"
                : "border-amber-300/15 bg-amber-300/[0.08] text-amber-300"
            }
          `}
        >
          <Icon
            size={19}
            strokeWidth={1.8}
          />
        </div>

        <input
          id={name}
          name={name}
          type="text"
          value={value}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          inputMode={inputMode}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? errorId : undefined
          }
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className="
            min-w-0 flex-1
            bg-transparent
            text-base font-medium
            text-white outline-none
            placeholder:text-sm
            placeholder:font-normal
            placeholder:text-slate-500
            disabled:cursor-not-allowed
            disabled:opacity-60
          "
        />

        {valid && !error && (
          <motion.div
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
          >
            <CheckCircle2
              size={18}
              className="text-emerald-400"
            />
          </motion.div>
        )}
      </div>

      {error && (
        <motion.p
          id={errorId}
          role="alert"
          initial={{
            opacity: 0,
            y: -4,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          className="
            flex items-center gap-1.5
            text-xs text-red-300
          "
        >
          <AlertCircle
            size={13}
            className="shrink-0"
          />

          {error}
        </motion.p>
      )}
    </motion.div>
  );
}

/* =========================================
   ADDRESS VALIDATION
========================================= */

function validateAddress(address) {
  const errors = {};

  if (!Number.isInteger(
    Number(address.state_code)
  ) || Number(address.state_code) <= 0) {
    errors.state_code =
      "Please select your state.";
  }

  if (!Number.isInteger(
    Number(address.district_code)
  ) || Number(address.district_code) <= 0) {
    errors.district_code =
      "Please select your district.";
  }

  if (
    address.house_number.trim().length > 100
  ) {
    errors.house_number =
      "Maximum 100 characters allowed.";
  }

  const street =
    address.street_locality.trim();

  if (
    street.length < 2 ||
    street.length > 200
  ) {
    errors.street_locality =
      "Enter a valid street or locality.";
  }

  const city =
    address.city_village.trim();

  if (
    city.length < 2 ||
    city.length > 150
  ) {
    errors.city_village =
      "Enter a valid city or village.";
  }

  if (
    address.landmark.trim().length > 200
  ) {
    errors.landmark =
      "Maximum 200 characters allowed.";
  }

  const postOffice =
    address.post_office.trim();

  if (
    postOffice.length < 2 ||
    postOffice.length > 150
  ) {
    errors.post_office =
      "Enter a valid post office.";
  }

  if (!isValidIndianPin(address.pin_code)) {
    errors.pin_code =
      "Enter a valid 6-digit PIN code.";
  }

  return errors;
}

/* =========================================
   MAIN ADDRESS FORM
========================================= */

export default function AddressForm({
  onReview,
  onCancel,
  loading = false,
  initialValue = {},
}) {
  const [address, setAddress] = useState(
    () => ({
      ...initialAddress,
      ...initialValue,
      country_code: "IN",
    })
  );

  const [touched, setTouched] =
    useState({});

  const [submitted, setSubmitted] =
    useState(false);

  const [formError, setFormError] =
    useState("");

  /* =========================================
     UPDATE ADDRESS FIELDS
  ========================================= */

  function updateField(field, value) {
    if (loading) return;

    setAddress((previous) => ({
      ...previous,
      [field]: value,
    }));

    setFormError("");
  }

  function updateLocation(location) {
    if (loading) return;

    setAddress((previous) => ({
      ...previous,
      ...location,
    }));

    setFormError("");
  }

  function touchField(field) {
    setTouched((previous) => ({
      ...previous,
      [field]: true,
    }));
  }

  /* =========================================
     REAL-TIME VALIDATION
  ========================================= */

  const errors = useMemo(
    () => validateAddress(address),
    [address]
  );

  function getError(field) {
    return submitted || touched[field]
      ? errors[field]
      : "";
  }

  function isValidField(field) {
    return Boolean(
      address[field]?.trim() &&
      !errors[field]
    );
  }

  /* =========================================
     FORM COMPLETION PROGRESS
  ========================================= */

  const requiredFields = [
    "state_code",
    "district_code",
    "street_locality",
    "city_village",
    "post_office",
    "pin_code",
  ];

  const completedFields =
    requiredFields.filter(
      (field) => !errors[field]
    ).length;

  const progress = Math.round(
    (completedFields /
      requiredFields.length) * 100
  );

  /* =========================================
     COMPLETE ADDRESS PREVIEW
  ========================================= */

  const previewAddress = useMemo(() => {
    return formatFullAddress(address);
  }, [address]);

  const hasAddressData = Boolean(
    address.state_code ||
    address.district_code ||
    address.street_locality.trim() ||
    address.city_village.trim() ||
    address.post_office.trim() ||
    address.pin_code.trim() ||
    address.house_number.trim() ||
    address.landmark.trim()
  );

  /* =========================================
     REVIEW ADDRESS
  ========================================= */

  function handleReview(event) {
    event.preventDefault();

    if (loading) return;

    setSubmitted(true);
    setFormError("");

    if (Object.keys(errors).length > 0) {
      setFormError(
        "Please complete all required fields correctly."
      );

      window.requestAnimationFrame(() => {
        const firstError =
          document.querySelector(
            '#spl-address-form [aria-invalid="true"]'
          );

        firstError?.focus();
      });

      return;
    }

    if (typeof onReview !== "function") {
      setFormError(
        "Address review is currently unavailable."
      );

      return;
    }

    onReview({
      ...address,

      country_code: "IN",

      state_code:
        Number(address.state_code),

      district_code:
        Number(address.district_code),

      house_number:
        address.house_number.trim(),

      street_locality:
        address.street_locality.trim(),

      city_village:
        address.city_village.trim(),

      landmark:
        address.landmark.trim(),

      post_office:
        address.post_office.trim(),

      pin_code:
        address.pin_code.trim(),
    });
  }

  /* =========================================
     USER INTERFACE
  ========================================= */

  return (
    <motion.form
      id="spl-address-form"
      noValidate
      onSubmit={handleReview}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="
        mx-auto w-full max-w-2xl
        space-y-5 text-white
      "
    >
      {/* PREMIUM HEADER */}

      <motion.section
        variants={itemVariants}
        className="
          relative isolate overflow-hidden
          rounded-[28px]
          border border-emerald-300/20
          bg-gradient-to-br
          from-[#063b38]
          via-[#09243b]
          to-[#071423]
          p-5
          shadow-[0_14px_40px_rgba(0,0,0,0.22)]
        "
      >
        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute -right-20 -top-20
            -z-10 h-56 w-56
            rounded-full
            border border-emerald-300/10
            bg-emerald-300/5
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute -bottom-16 -left-20
            -z-10 h-44 w-44
            rounded-full
            bg-emerald-400/10 blur-3xl
          "
        />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div
              className="
                mb-3 inline-flex
                items-center gap-1.5
                rounded-full
                border border-amber-300/20
                bg-amber-400/10
                px-3 py-1
              "
            >
              <Sparkles
                size={11}
                className="text-amber-300"
              />

              <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-amber-200">
                SPL LEADX IDENTITY
              </span>
            </div>

            <h2 className="text-xl font-black tracking-tight sm:text-2xl">
              Residential{" "}
              <span className="text-emerald-300">
                Address
              </span>
            </h2>

            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Enter your current residential
              address carefully.
            </p>
          </div>

          {onCancel && (
            <motion.button
              type="button"
              disabled={loading}
              whileTap={{ scale: 0.9 }}
              onClick={onCancel}
              aria-label="Close address form"
              className="
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-2xl
                border border-white/10
                bg-white/5 text-slate-300
              "
            >
              <X size={19} />
            </motion.button>
          )}
        </div>

        {/* COMPLETION PROGRESS */}

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-medium text-slate-300">
              Form Completion
            </p>

            <span className="text-sm font-extrabold text-emerald-300">
              {progress}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Address form completion"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="
              h-2 overflow-hidden
              rounded-full bg-white/10
            "
          >
            <motion.div
              initial={{ width: "0%" }}
              animate={{
                width: `${progress}%`,
              }}
              transition={{
                duration: 0.35,
              }}
              className="
                h-full rounded-full
                bg-gradient-to-r
                from-emerald-500
                via-emerald-400
                to-teal-300
                shadow-[0_0_12px_rgba(52,211,153,0.35)]
              "
            />
          </div>

          <p className="mt-2 text-[11px] text-slate-400">
            {completedFields} of{" "}
            {requiredFields.length} required
            fields completed
          </p>
        </div>
      </motion.section>

      {/* LOCATION SELECTOR */}

      <motion.section
        variants={itemVariants}
        className="
          rounded-3xl
          border border-white/[0.07]
          bg-gradient-to-br
          from-[#0c2033]
          to-[#071321]
          p-4 sm:p-5
        "
      >
        <PremiumLocationSelect
          value={address}
          onChange={updateLocation}
          disabled={loading}
          errors={{
            state_code:
              getError("state_code"),

            district_code:
              getError("district_code"),
          }}
        />
      </motion.section>

      {/* RESIDENTIAL DETAILS */}

      <motion.section
        variants={itemVariants}
        className="
          space-y-5 rounded-3xl
          border border-white/[0.07]
          bg-gradient-to-br
          from-[#0b1f32]
          to-[#071321]
          p-4 sm:p-5
        "
      >
        <div className="flex items-center gap-3">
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
            <House size={21} />
          </div>

          <div>
            <h3 className="text-base font-extrabold">
              Address Details
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Complete your residential details
            </p>
          </div>
        </div>

        {/* HOUSE NUMBER */}

        <AddressInput
          label="House / Flat Number"
          name="house_number"
          icon={House}
          maxLength={100}
          value={address.house_number}
          placeholder="House, flat or building number"
          onChange={(value) =>
            updateField("house_number", value)
          }
          onBlur={() =>
            touchField("house_number")
          }
          error={getError("house_number")}
          valid={isValidField("house_number")}
          disabled={loading}
        />

        {/* STREET */}

        <AddressInput
          label="Street / Locality"
          name="street_locality"
          icon={Navigation}
          required
          maxLength={200}
          value={address.street_locality}
          placeholder="Street, road, para or locality"
          onChange={(value) =>
            updateField(
              "street_locality",
              value
            )
          }
          onBlur={() =>
            touchField("street_locality")
          }
          error={getError("street_locality")}
          valid={isValidField("street_locality")}
          disabled={loading}
        />

        {/* VILLAGE OR CITY */}

        <AddressInput
          label="Village / Town / City"
          name="city_village"
          icon={Building2}
          required
          value={address.city_village}
          placeholder="Enter your village or city"
          onChange={(value) =>
            updateField("city_village", value)
          }
          onBlur={() =>
            touchField("city_village")
          }
          error={getError("city_village")}
          valid={isValidField("city_village")}
          disabled={loading}
        />

        {/* LANDMARK */}

        <AddressInput
          label="Nearby Landmark"
          name="landmark"
          icon={Landmark}
          maxLength={200}
          value={address.landmark}
          placeholder="School, market, temple, etc."
          onChange={(value) =>
            updateField("landmark", value)
          }
          onBlur={() =>
            touchField("landmark")
          }
          error={getError("landmark")}
          valid={isValidField("landmark")}
          disabled={loading}
        />

        {/* POST OFFICE */}

        <AddressInput
          label="Post Office"
          name="post_office"
          icon={Mail}
          required
          value={address.post_office}
          placeholder="Enter your post office"
          onChange={(value) =>
            updateField("post_office", value)
          }
          onBlur={() =>
            touchField("post_office")
          }
          error={getError("post_office")}
          valid={isValidField("post_office")}
          disabled={loading}
        />

        {/* PIN CODE */}

        <AddressInput
          label="PIN Code"
          name="pin_code"
          icon={Fingerprint}
          required
          maxLength={6}
          inputMode="numeric"
          autoComplete="postal-code"
          value={address.pin_code}
          placeholder="Enter 6-digit PIN code"
          onChange={(value) =>
            updateField(
              "pin_code",
              value.replace(/\D/g, "").slice(0, 6)
            )
          }
          onBlur={() =>
            touchField("pin_code")
          }
          error={getError("pin_code")}
          valid={isValidIndianPin(
            address.pin_code
          )}
          disabled={loading}
        />

        <div className="flex items-center justify-between gap-2">
          <span
            className={`
              text-[11px]
              ${
                isValidIndianPin(address.pin_code)
                  ? "text-emerald-300"
                  : "text-slate-500"
              }
            `}
          >
            {isValidIndianPin(address.pin_code)
              ? "Valid PIN code format"
              : "Indian postal PIN code"}
          </span>

          <span className="text-[11px] text-slate-500">
            {address.pin_code.length}/6
          </span>
        </div>
      </motion.section>

      {/* LIVE ADDRESS PREVIEW */}

      <motion.section
        variants={itemVariants}
        className="
          relative overflow-hidden
          rounded-3xl
          border border-emerald-400/20
          bg-gradient-to-br
          from-[#082c2d]
          to-[#081828]
          p-5
        "
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Eye
              size={19}
              className="text-emerald-300"
            />

            <h3 className="text-sm font-extrabold">
              Address Preview
            </h3>
          </div>

          <span
            className="
              rounded-full
              border border-emerald-300/20
              bg-emerald-400/10
              px-2.5 py-1
              text-[9px] font-bold
              uppercase tracking-widest
              text-emerald-300
            "
          >
            Live
          </span>
        </div>

        <div
          className="
            mt-4 flex items-start gap-3
            rounded-2xl
            border border-white/[0.06]
            bg-black/15 p-4
          "
        >
          <MapPin
            size={20}
            className="mt-0.5 shrink-0 text-amber-300"
          />

          <p
            className={`
              min-w-0 break-words
              text-sm leading-7
              [overflow-wrap:anywhere]
              ${
                hasAddressData
                  ? "font-medium text-white"
                  : "text-slate-400"
              }
            `}
          >
            {hasAddressData
              ? previewAddress
              : "Your complete residential address will appear here as you fill in the form."}
          </p>
        </div>

        {progress === 100 && (
          <motion.div
            initial={{
              opacity: 0,
              y: 5,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            className="
              mt-3 flex items-center
              gap-2 text-xs font-semibold
              text-emerald-300
            "
          >
            <CheckCircle2 size={15} />

            Ready for review
          </motion.div>
        )}
      </motion.section>

      {/* PERMANENT LOCK WARNING */}

      <motion.section
        variants={itemVariants}
        className="
          flex items-start gap-3
          rounded-2xl
          border border-amber-300/20
          bg-amber-400/[0.06]
          p-4
        "
      >
        <div
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl
            bg-amber-400/10
            text-amber-300
          "
        >
          <Lock size={19} />
        </div>

        <div>
          <h3 className="text-sm font-bold text-amber-200">
            One-Time Address Submission
          </h3>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Please review your address carefully.
            After confirmation, your address
            will be locked and cannot be edited
            directly from your account.
          </p>
        </div>
      </motion.section>

      {/* ERROR MESSAGE */}

      {formError && (
        <motion.div
          role="alert"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="
            flex items-center gap-2
            rounded-2xl
            border border-red-400/20
            bg-red-400/10
            p-4 text-xs text-red-300
          "
        >
          <AlertCircle
            size={17}
            className="shrink-0"
          />

          {formError}
        </motion.div>
      )}

      {/* REVIEW BUTTON */}

      <motion.button
        variants={itemVariants}
        whileTap={{ scale: 0.98 }}
        type="submit"
        disabled={loading}
        className="
          flex min-h-[58px]
          w-full items-center justify-center
          gap-2 rounded-2xl
          bg-gradient-to-r
          from-emerald-400
          via-green-400
          to-teal-400
          px-5 py-4
          text-sm font-black
          text-slate-950
          shadow-[0_8px_30px_rgba(16,185,129,0.2)]
          transition-all duration-300
          hover:brightness-105
          disabled:cursor-not-allowed
          disabled:opacity-50
        "
      >
        {loading ? (
          <>
            <LoaderCircle
              size={20}
              className="animate-spin"
            />

            Processing...
          </>
        ) : (
          <>
            <ShieldCheck size={21} />

            Review Address

            <ChevronRight size={19} />
          </>
        )}
      </motion.button>

      {/* CANCEL BUTTON */}

      {onCancel && (
        <button
          type="button"
          disabled={loading}
          onClick={onCancel}
          className="
            flex w-full items-center
            justify-center rounded-2xl
            border border-white/[0.08]
            bg-white/[0.025]
            py-4 text-sm font-semibold
            text-slate-400
            transition hover:bg-white/5
            hover:text-white
          "
        >
          Cancel
        </button>
      )}

      {/* FOOTER */}

      <div className="flex items-center justify-center gap-1.5 pb-2">
        <Lock
          size={12}
          className="text-slate-500"
        />

        <span className="text-[11px] text-slate-500">
          SPL LEADX · Residential Information
        </span>
      </div>
    </motion.form>
  );
}
