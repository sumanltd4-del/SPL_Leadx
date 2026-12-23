import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";

import {
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  X,
  MapPin,
  ShieldCheck,
  LockKeyhole,
  PencilLine,
  LoaderCircle,
  AlertTriangle,
  CircleAlert,
  Check,
  Building2,
  MapPinned,
  Mail,
  Clock3,
} from "lucide-react";

import {
  formatFullAddress,
} from "../services/addressService";

function AddressDetail({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div
        className="
          flex h-9 w-9 shrink-0 items-center
          justify-center rounded-xl
          border border-cyan-400/10
          bg-cyan-400/[0.06]
          text-cyan-300
        "
      >
        <Icon size={17} aria-hidden="true" />
      </div>

      <div className="min-w-0">
        <p
          className="
            text-[11px] font-medium
            uppercase tracking-wider
            text-slate-400
          "
        >
          {label}
        </p>

        <p
          className="
            mt-1 break-words
            text-sm font-semibold
            leading-5 text-slate-100
          "
        >
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}

function ConfirmationContent({
  address,
  onClose,
  onConfirm,
  loading,
  error,
}) {
  const dialogRef = useRef(null);
  const headingRef = useRef(null);
  const submissionRef = useRef(false);

  const titleId = useId();
  const descriptionId = useId();
  const checkboxId = useId();

  const reduceMotion = useReducedMotion();

  const [confirmed, setConfirmed] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [localError, setLocalError] =
    useState("");

  const busy = loading || submitting;

  const displayError =
    localError || error;

  const fullAddress =
    formatFullAddress(address);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    const previousFocus =
      document.activeElement;

    const previousOverflow =
      document.body.style.overflow;

    if (!dialog.open) {
      dialog.showModal();
    }

    document.body.style.overflow = "hidden";

    headingRef.current?.focus({
      preventScroll: true,
    });

    return () => {
      document.body.style.overflow =
        previousOverflow;

      if (dialog.open) {
        dialog.close();
      }

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected
      ) {
        previousFocus.focus({
          preventScroll: true,
        });
      }
    };
  }, []);

  function handleClose() {
    if (busy || submissionRef.current) {
      return;
    }

    onClose?.();
  }

  async function handleConfirm(event) {
    event.preventDefault();

    if (
      !confirmed ||
      busy ||
      submissionRef.current
    ) {
      return;
    }

    if (typeof onConfirm !== "function") {
      setLocalError(
        "Address submission is currently unavailable."
      );

      return;
    }

    submissionRef.current = true;

    setSubmitting(true);
    setLocalError("");

    try {
      await onConfirm(address, true);
    } catch {
      setLocalError(
        "We could not confirm your submission. Please check your address status before trying again."
      );

      setConfirmed(false);
    } finally {
      submissionRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
      className="
        fixed inset-0 m-0
        h-[100dvh] max-h-none
        w-full max-w-none
        overflow-hidden border-0
        bg-transparent p-0
        text-white outline-none
        backdrop:bg-[#02060f]/85
        backdrop:backdrop-blur-md
        open:flex open:items-end
        open:justify-center
        sm:open:items-center
        sm:p-5
      "
    >
      <motion.form
        initial={
          reduceMotion
            ? false
            : {
                opacity: 0,
                y: 45,
                scale: 0.98,
              }
        }
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
        }}
        transition={{
          duration: reduceMotion ? 0 : 0.25,
          ease: "easeOut",
        }}
        onSubmit={handleConfirm}
        className="
          relative flex max-h-[94dvh]
          w-full max-w-lg
          flex-col overflow-hidden
          rounded-t-[28px]
          border border-slate-700/60
          bg-[#071322]
          shadow-[0_25px_100px_rgba(0,0,0,0.6)]
          sm:max-h-[90dvh]
          sm:rounded-[28px]
        "
      >
        {/* Premium top accent */}

        <div
          aria-hidden="true"
          className="
            absolute inset-x-0 top-0
            h-px bg-gradient-to-r
            from-transparent
            via-emerald-300/80
            to-transparent
          "
        />

        {/* Mobile handle */}

        <div
          aria-hidden="true"
          className="
            mx-auto mt-3 h-1
            w-12 shrink-0 rounded-full
            bg-slate-600 sm:hidden
          "
        />

        {/* Header */}

        <div
          className="
            flex shrink-0 items-center
            justify-between gap-3
            border-b border-white/[0.06]
            px-5 py-5
          "
        >
          <div className="flex items-center gap-3">
            <div
              className="
                flex h-12 w-12 shrink-0
                items-center justify-center
                rounded-2xl
                border border-emerald-400/20
                bg-emerald-400/10
                text-emerald-300
              "
            >
              <ShieldCheck
                size={25}
                aria-hidden="true"
              />
            </div>

            <div>
              <p
                className="
                  mb-1 text-[10px]
                  font-bold uppercase
                  tracking-[0.18em]
                  text-emerald-300
                "
              >
                SPL LEADX
              </p>

              <h2
                id={titleId}
                ref={headingRef}
                tabIndex={-1}
                className="
                  text-lg font-bold
                  tracking-tight
                  text-white outline-none
                  sm:text-xl
                "
              >
                Confirm Address
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            aria-label="Close address confirmation"
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl
              border border-white/10
              bg-white/[0.04]
              text-slate-300
              transition-colors
              hover:bg-white/10
              focus-visible:outline-2
              focus-visible:outline-emerald-400
              disabled:opacity-40
            "
          >
            <X size={19} />
          </button>
        </div>

        {/* Scrollable content */}

        <div
          className="
            min-h-0 flex-1
            space-y-5 overflow-y-auto
            overscroll-contain
            px-5 py-5
          "
        >
          <p
            id={descriptionId}
            className="
              text-sm leading-6
              text-slate-400
            "
          >
            Please review your residential address
            carefully before submitting it for
            verification.
          </p>

          {/* Full address preview */}

          <div
            className="
              relative overflow-hidden
              rounded-2xl
              border border-emerald-400/15
              bg-gradient-to-br
              from-emerald-400/[0.08]
              via-cyan-400/[0.04]
              to-slate-900/50
              p-4
            "
          >
            <div
              className="
                mb-3 flex items-center
                gap-2 text-emerald-300
              "
            >
              <MapPin
                size={18}
                aria-hidden="true"
              />

              <span
                className="
                  text-xs font-bold
                  uppercase tracking-wider
                "
              >
                Residential Address
              </span>
            </div>

            <p
              className="
                break-words text-[15px]
                font-medium leading-7
                text-slate-100
              "
            >
              {fullAddress}
            </p>

            <div
              className="
                mt-4 flex items-center
                gap-2 border-t
                border-white/[0.07] pt-3
              "
            >
              <Clock3
                size={14}
                className="text-amber-300"
                aria-hidden="true"
              />

              <span
                className="
                  text-xs font-medium
                  text-amber-200
                "
              >
                Verification will be pending
                after submission
              </span>
            </div>
          </div>

          {/* Location details */}

          <div
            className="
              grid grid-cols-1 gap-5
              rounded-2xl
              border border-white/[0.07]
              bg-[#050e1b] p-4
              sm:grid-cols-2
            "
          >
            <AddressDetail
              icon={Building2}
              label="State / UT"
              value={address.state_name}
            />

            <AddressDetail
              icon={MapPinned}
              label="District"
              value={address.district_name}
            />

            <AddressDetail
              icon={MapPin}
              label="City / Village"
              value={address.city_village}
            />

            <AddressDetail
              icon={Mail}
              label="PIN Code"
              value={address.pin_code}
            />
          </div>

          {/* Permanent lock warning */}

          <div
            className="
              flex items-start gap-3
              rounded-2xl
              border border-amber-400/20
              bg-amber-400/[0.06]
              p-4
            "
          >
            <AlertTriangle
              size={20}
              aria-hidden="true"
              className="
                mt-0.5 shrink-0
                text-amber-300
              "
            />

            <div>
              <h3
                className="
                  text-sm font-bold
                  text-amber-200
                "
              >
                Permanent Address Lock
              </h3>

              <p
                className="
                  mt-1.5 text-xs
                  leading-[1.7]
                  text-amber-100/75
                "
              >
                Once submitted, you will not be
                able to edit or replace this
                address from your profile.
                Please check every detail
                carefully.
              </p>
            </div>
          </div>

          {/* Mandatory confirmation */}

          <label
            htmlFor={checkboxId}
            className={`
              flex cursor-pointer
              items-start gap-3
              rounded-2xl border p-4
              transition-colors
              ${
                confirmed
                  ? "border-emerald-400/30 bg-emerald-400/[0.07]"
                  : "border-white/10 bg-white/[0.02]"
              }
              ${
                busy
                  ? "pointer-events-none opacity-60"
                  : ""
              }
            `}
          >
            <input
              id={checkboxId}
              type="checkbox"
              required
              checked={confirmed}
              disabled={busy}
              onChange={(event) => {
                setConfirmed(event.target.checked);
                setLocalError("");
              }}
              className="peer sr-only"
            />

            <span
              aria-hidden="true"
              className={`
                mt-0.5 flex h-5 w-5
                shrink-0 items-center
                justify-center rounded-md
                border transition-colors
                peer-focus-visible:ring-2
                peer-focus-visible:ring-emerald-300
                peer-focus-visible:ring-offset-2
                peer-focus-visible:ring-offset-slate-900
                ${
                  confirmed
                    ? "border-emerald-400 bg-emerald-400 text-slate-950"
                    : "border-slate-500 bg-slate-900"
                }
              `}
            >
              {confirmed && (
                <Check
                  size={15}
                  strokeWidth={3}
                />
              )}
            </span>

            <span
              className="
                text-[13px] font-medium
                leading-6 text-slate-200
              "
            >
              I confirm that this is my correct
              residential address and understand
              that I cannot change it after
              submission.
            </span>
          </label>

          {/* Error message */}

          {displayError && (
            <div
              role="alert"
              className="
                flex items-start gap-3
                rounded-2xl
                border border-red-400/20
                bg-red-400/[0.07]
                p-4 text-sm
                leading-6 text-red-200
              "
            >
              <CircleAlert
                size={18}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />

              <span>{displayError}</span>
            </div>
          )}
        </div>

        {/* Bottom action area */}

        <div
          className="
            shrink-0 space-y-3
            border-t border-white/[0.07]
            bg-[#081523] px-5 pt-4
          "
          style={{
            paddingBottom:
              "calc(16px + env(safe-area-inset-bottom))",
          }}
        >
          <button
            type="submit"
            disabled={
              !confirmed ||
              busy ||
              typeof onConfirm !== "function"
            }
            className="
              flex min-h-[52px] w-full
              items-center justify-center
              gap-2 rounded-2xl
              bg-gradient-to-r
              from-emerald-400
              to-teal-300
              px-4 py-3.5
              text-sm font-bold
              text-slate-950
              shadow-[0_8px_24px_rgba(16,185,129,0.15)]
              transition-all
              enabled:hover:brightness-110
              enabled:active:scale-[0.98]
              focus-visible:outline-2
              focus-visible:outline-emerald-300
              disabled:cursor-not-allowed
              disabled:opacity-40
              disabled:shadow-none
            "
          >
            {busy ? (
              <>
                <LoaderCircle
                  size={19}
                  aria-hidden="true"
                  className="
                    animate-spin
                    motion-reduce:animate-none
                  "
                />

                Submitting Address...
              </>
            ) : (
              <>
                <LockKeyhole
                  size={18}
                  aria-hidden="true"
                />

                Confirm & Submit Address
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            className="
              flex min-h-[44px] w-full
              items-center justify-center
              gap-2 rounded-xl
              text-sm font-semibold
              text-slate-300
              transition-colors
              hover:bg-white/[0.05]
              hover:text-white
              focus-visible:outline-2
              focus-visible:outline-emerald-300
              disabled:opacity-40
            "
          >
            <PencilLine
              size={16}
              aria-hidden="true"
            />

            Edit Address
          </button>
        </div>
      </motion.form>
    </dialog>
  );
}

export default function AddressConfirmationModal({
  open = false,
  address = null,
  onClose,
  onConfirm,
  loading = false,
  error = "",
}) {
  if (
    !open ||
    !address ||
    typeof document === "undefined"
  ) {
    return null;
  }

  return createPortal(
    <ConfirmationContent
      key={JSON.stringify(address)}
      address={address}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={loading}
      error={error}
    />,
    document.body
  );
}
