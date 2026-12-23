import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  MapPin,
  Map,
  Search,
  X,
  Check,
  ChevronDown,
  Lock,
  RefreshCw,
  SearchX,
  AlertCircle,
  Navigation,
  Sparkles,
} from "lucide-react";

import {
  fetchIndiaStates,
  fetchIndiaDistricts,
} from "../services/addressService";

/* =========================================
   SEARCH NORMALIZATION
========================================= */

function normalizeText(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/* =========================================
   LOCATION LOADING SKELETON
========================================= */

function LoadingSkeleton() {
  return (
    <div
      role="status"
      className="space-y-2 p-4"
    >
      <span className="sr-only">
        Loading locations
      </span>

      {Array.from({ length: 6 }).map(
        (_, index) => (
          <div
            key={index}
            className="
              flex animate-pulse
              items-center gap-3
              rounded-2xl
              border border-white/5
              bg-white/[0.025]
              p-3
            "
          >
            <div className="h-10 w-10 rounded-xl bg-slate-700/60" />

            <div className="flex-1 space-y-2">
              <div className="h-3 w-3/5 rounded-full bg-slate-700/60" />

              <div className="h-2 w-2/5 rounded-full bg-slate-700/40" />
            </div>
          </div>
        )
      )}
    </div>
  );
}

/* =========================================
   LOCATION SELECTION BUTTON
========================================= */

function LocationField({
  label,
  placeholder,
  value,
  icon: Icon,
  disabled,
  onClick,
  error,
  expanded,
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-300">
          {label}

          <span className="ml-1 text-red-400">
            *
          </span>
        </span>

        {value && (
          <span
            className="
              inline-flex items-center
              gap-1 text-[10px]
              font-semibold text-emerald-300
            "
          >
            <Check size={12} />

            Selected
          </span>
        )}
      </div>

      <motion.button
        type="button"
        whileTap={
          disabled ? undefined : { scale: 0.985 }
        }
        disabled={disabled}
        onClick={onClick}
        aria-label={`${label}: ${
          value || placeholder
        }`}
        aria-haspopup="dialog"
        aria-expanded={expanded}
        aria-invalid={Boolean(error)}
        className={`
          group flex min-h-[64px]
          w-full items-center gap-3
          rounded-2xl border
          px-3.5 py-3
          text-left transition-all
          duration-300
          focus-visible:outline-2
          focus-visible:outline-emerald-400
          ${
            disabled
              ? "cursor-not-allowed border-white/5 bg-white/[0.02] opacity-50"
              : error
              ? "border-red-400/40 bg-red-400/5"
              : value
              ? "border-emerald-400/25 bg-emerald-400/[0.05]"
              : "border-white/10 bg-[#071526] hover:border-emerald-400/30"
          }
        `}
      >
        <div
          className={`
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl border
            ${
              value
                ? "border-emerald-300/20 bg-emerald-400/10 text-emerald-300"
                : "border-amber-300/15 bg-amber-300/10 text-amber-300"
            }
          `}
        >
          <Icon size={19} />
        </div>

        <span
          className={`
            min-w-0 flex-1 break-words
            text-sm font-semibold
            ${
              value
                ? "text-white"
                : "text-slate-500"
            }
          `}
        >
          {value || placeholder}
        </span>

        {disabled ? (
          <Lock
            size={16}
            className="shrink-0 text-slate-500"
          />
        ) : (
          <ChevronDown
            size={18}
            className={`
              shrink-0 transition-transform
              duration-300
              ${
                expanded
                  ? "rotate-180 text-emerald-300"
                  : "text-slate-400"
              }
            `}
          />
        )}
      </motion.button>

      {error && (
        <p
          role="alert"
          className="flex items-center gap-1.5 text-xs text-red-300"
        >
          <AlertCircle size={13} />

          {error}
        </p>
      )}
    </div>
  );
}

/* =========================================
   LOCATION PICKER MODAL
========================================= */

function LocationModal({
  type,
  stateCode,
  stateName,
  selectedCode,
  onSelect,
  onClose,
}) {
  const dialogRef = useRef(null);

  const titleId = useId();

  const reduceMotion = useReducedMotion();

  const [search, setSearch] =
    useState("");

  const [locations, setLocations] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [retry, setRetry] =
    useState(0);

  const isState = type === "state";

  const title = isState
    ? "Select State / UT"
    : "Select District";

  /* =========================================
     MODAL OPEN AND CLEANUP
  ========================================= */

  useEffect(() => {
    const dialog = dialogRef.current;

    const previousOverflow =
      document.body.style.overflow;

    const previousFocus =
      document.activeElement;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;

      if (dialog?.open) {
        dialog.close();
      }

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, []);

  /* =========================================
     FETCH REAL LOCATION DATA
  ========================================= */

  useEffect(() => {
    let active = true;

    async function loadLocations() {
      setLoading(true);
      setError("");
      setLocations([]);

      try {
        const data = isState
          ? await fetchIndiaStates()
          : await fetchIndiaDistricts(
              stateCode
            );

        if (!active) {
          return;
        }

        setLocations(data || []);
      } catch {
        if (active) {
          setError(
            isState
              ? "Unable to load states."
              : "Unable to load districts."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadLocations();

    return () => {
      active = false;
    };
  }, [isState, stateCode, retry]);

  /* =========================================
     LIVE SEARCH
  ========================================= */

  const filteredLocations = useMemo(() => {
    const query = normalizeText(search);

    if (!query) {
      return locations;
    }

    return locations.filter((item) => {
      const name = isState
        ? item.state_name
        : item.district_name;

      return normalizeText(name).includes(
        query
      );
    });
  }, [locations, search, isState]);

  /* =========================================
     MODAL INTERFACE
  ========================================= */

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="
        fixed inset-0 m-0
        h-[100dvh] max-h-none
        w-full max-w-none
        overflow-hidden
        border-0 bg-transparent
        p-0 text-white
        backdrop:bg-transparent
      "
    >
      <div
        className="
          relative flex h-full w-full
          items-end justify-center
          sm:items-center sm:p-5
        "
      >
        {/* DARK BACKDROP */}

        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="
            absolute inset-0
            bg-black/75
            backdrop-blur-md
          "
        />

        {/* PREMIUM BOTTOM SHEET */}

        <motion.div
          initial={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 65 }
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          exit={{
            opacity: 0,
            y: reduceMotion ? 0 : 45,
          }}
          transition={{
            duration: 0.25,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="
            relative z-10
            flex max-h-[86dvh]
            w-full max-w-lg
            flex-col overflow-hidden
            rounded-t-[30px]
            border border-white/10
            bg-gradient-to-b
            from-[#10263a]
            via-[#091929]
            to-[#06111f]
            shadow-[0_-20px_80px_rgba(0,0,0,0.5)]
            sm:max-h-[80dvh]
            sm:rounded-[30px]
          "
        >
          {/* MOBILE DRAG INDICATOR */}

          <div className="flex shrink-0 justify-center pt-3 sm:hidden">
            <div className="h-1.5 w-12 rounded-full bg-white/20" />
          </div>

          {/* HEADER */}

          <div className="shrink-0 px-5 pb-4 pt-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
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
                  {isState ? (
                    <Map size={23} />
                  ) : (
                    <MapPin size={23} />
                  )}
                </div>

                <div className="min-w-0">
                  <h2
                    id={titleId}
                    className="text-lg font-extrabold"
                  >
                    {title}
                  </h2>

                  <p className="mt-1 truncate text-xs text-slate-400">
                    {isState
                      ? "India"
                      : stateName}
                  </p>
                </div>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                aria-label="Close location selector"
                className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-2xl
                  border border-white/10
                  bg-white/5
                  text-slate-300
                  transition
                  hover:bg-red-400/10
                  hover:text-red-300
                "
              >
                <X size={19} />
              </motion.button>
            </div>

            {/* SEARCH INPUT */}

            <div
              className="
                mt-5 flex items-center
                gap-3 rounded-2xl
                border border-white/10
                bg-[#040e1b]
                px-4 py-1
                transition-all duration-300
                focus-within:border-emerald-400/40
                focus-within:shadow-[0_0_20px_rgba(16,185,129,0.08)]
              "
            >
              <Search
                size={19}
                className="shrink-0 text-emerald-300"
              />

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                autoComplete="off"
                spellCheck={false}
                aria-label={
                  isState
                    ? "Search states"
                    : "Search districts"
                }
                placeholder={
                  isState
                    ? "Search state or union territory..."
                    : "Search district..."
                }
                className="
                  h-12 min-w-0 flex-1
                  bg-transparent text-base
                  text-white outline-none
                  placeholder:text-sm
                  placeholder:text-slate-500
                "
              />

              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="
                    flex h-9 w-9 shrink-0
                    items-center justify-center
                    rounded-xl bg-white/5
                    text-slate-400
                  "
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* RESULT COUNTER */}

            {!loading && !error && (
              <div
                aria-live="polite"
                className="mt-3 flex items-center justify-between"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {search
                    ? "Search Results"
                    : "Available Locations"}
                </span>

                <span
                  className="
                    rounded-full
                    border border-emerald-400/15
                    bg-emerald-400/10
                    px-2.5 py-1
                    text-[11px] font-bold
                    text-emerald-300
                  "
                >
                  {filteredLocations.length}
                </span>
              </div>
            )}
          </div>

          {/* SCROLLABLE LOCATION LIST */}

          <div
            className="
              min-h-0 flex-1
              overflow-y-auto
              overscroll-contain
              border-t border-white/5
            "
          >
            {loading ? (
              <LoadingSkeleton />
            ) : error ? (
              <div className="px-6 py-10 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-400/10">
                  <AlertCircle
                    size={30}
                    className="text-red-300"
                  />
                </div>

                <h3 className="mt-4 text-base font-bold">
                  Connection Problem
                </h3>

                <p
                  role="alert"
                  className="mt-2 text-sm text-slate-400"
                >
                  {error}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setRetry((value) => value + 1)
                  }
                  className="
                    mx-auto mt-5 flex
                    items-center gap-2
                    rounded-xl
                    bg-emerald-400/10
                    px-5 py-3
                    text-sm font-bold
                    text-emerald-300
                  "
                >
                  <RefreshCw size={16} />

                  Try Again
                </button>
              </div>
            ) : filteredLocations.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-white/5">
                  <SearchX
                    size={30}
                    className="text-slate-400"
                  />
                </div>

                <h3 className="mt-4 font-bold">
                  No Locations Found
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  {search
                    ? "Try a different spelling."
                    : "No locations are available."}
                </p>

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="mt-4 text-sm font-bold text-emerald-300"
                  >
                    Clear Search
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2 p-3">
                {filteredLocations.map((item) => {
                  const code = isState
                    ? item.state_code
                    : item.district_code;

                  const name = isState
                    ? item.state_name
                    : item.district_name;

                  const selected =
                    Number(selectedCode) ===
                    Number(code);

                  return (
                    <motion.button
                      key={code}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      aria-pressed={selected}
                      onClick={() => onSelect(item)}
                      className={`
                        flex w-full items-center
                        gap-3 rounded-2xl
                        border p-3.5 text-left
                        transition-colors
                        duration-200
                        focus-visible:outline-2
                        focus-visible:outline-emerald-400
                        ${
                          selected
                            ? "border-emerald-400/35 bg-emerald-400/10"
                            : "border-white/[0.05] bg-white/[0.025] hover:border-emerald-300/20 hover:bg-white/[0.05]"
                        }
                      `}
                    >
                      <div
                        className={`
                          flex h-10 w-10
                          shrink-0 items-center
                          justify-center
                          rounded-xl
                          ${
                            selected
                              ? "bg-emerald-400/15 text-emerald-300"
                              : "bg-amber-400/[0.08] text-amber-300"
                          }
                        `}
                      >
                        {isState ? (
                          <Map size={18} />
                        ) : (
                          <MapPin size={18} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`
                            break-words text-sm
                            font-bold
                            ${
                              selected
                                ? "text-emerald-300"
                                : "text-white"
                            }
                          `}
                        >
                          {name}
                        </p>

                        <p className="mt-1 text-[11px] text-slate-400">
                          {isState
                            ? item.state_type ===
                              "union_territory"
                              ? "Union Territory"
                              : "State"
                            : stateName}
                        </p>
                      </div>

                      {selected && (
                        <motion.div
                          initial={{ scale: 0.5 }}
                          animate={{ scale: 1 }}
                          className="
                            flex h-7 w-7
                            shrink-0 items-center
                            justify-center
                            rounded-full
                            bg-emerald-400
                            text-slate-950
                          "
                        >
                          <Check
                            size={16}
                            strokeWidth={3}
                          />
                        </motion.div>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>

          {/* MODAL FOOTER */}

          <div
            className="
              flex shrink-0
              items-center justify-center
              gap-1.5
              border-t border-white/5
              px-4 pt-4
              text-[11px] text-slate-400
            "
            style={{
              paddingBottom:
                "calc(16px + env(safe-area-inset-bottom))",
            }}
          >
            <Navigation
              size={13}
              className="text-emerald-300"
            />

            SPL LEADX · India Locations
          </div>
        </motion.div>
      </div>
    </dialog>,

    document.body
  );
}

/* =========================================
   MAIN LOCATION SELECTOR
========================================= */

export default function PremiumLocationSelect({
  value = {},
  onChange,
  disabled = false,
  errors = {},
}) {
  const [openPicker, setOpenPicker] =
    useState(null);

  const stateCode = value.state_code || "";

  const districtCode =
    value.district_code || "";

  const stateName =
    value.state_name || "";

  const districtName =
    value.district_name || "";

  /* =========================================
     SELECT STATE
  ========================================= */

  function handleStateSelect(item) {
    if (disabled) {
      return;
    }

    const stateChanged =
      Number(stateCode) !==
      Number(item.state_code);

    onChange({
      state_code: item.state_code,

      state_name: item.state_name,

      district_code: stateChanged
        ? ""
        : districtCode,

      district_name: stateChanged
        ? ""
        : districtName,
    });

    setOpenPicker(null);
  }

  /* =========================================
     SELECT DISTRICT
  ========================================= */

  function handleDistrictSelect(item) {
    if (
      disabled ||
      !stateCode ||
      Number(item.state_code) !==
        Number(stateCode)
    ) {
      return;
    }

    onChange({
      district_code: item.district_code,
      district_name: item.district_name,
    });

    setOpenPicker(null);
  }

  useEffect(() => {
    if (disabled) {
      setOpenPicker(null);
    }
  }, [disabled]);

  return (
    <div className="space-y-4">
      {/* LOCATION HEADER */}

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Navigation
            size={16}
            className="text-emerald-300"
          />

          <h3 className="text-sm font-bold text-white">
            Address Location
          </h3>
        </div>

        <Sparkles
          size={15}
          className="text-amber-300"
        />
      </div>

      {/* COUNTRY */}

      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-300">
          Country
        </p>

        <div
          className="
            flex min-h-[64px]
            items-center gap-3
            rounded-2xl
            border border-white/[0.08]
            bg-[#071526]
            px-3.5 py-3
          "
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-2xl">
            🇮🇳
          </div>

          <div className="flex-1">
            <p className="text-sm font-bold text-white">
              India
            </p>

            <p className="mt-0.5 text-[11px] text-slate-500">
              Country Code · IN
            </p>
          </div>

          <Lock
            size={16}
            className="text-slate-500"
          />
        </div>
      </div>

      {/* STATE */}

      <LocationField
        label="State / Union Territory"
        placeholder="Select your state"
        value={stateName}
        icon={Map}
        disabled={disabled}
        error={errors.state_code}
        expanded={openPicker === "state"}
        onClick={() =>
          setOpenPicker("state")
        }
      />

      {/* DISTRICT */}

      <LocationField
        label="District"
        placeholder={
          stateCode
            ? "Select your district"
            : "Select a state first"
        }
        value={districtName}
        icon={MapPin}
        disabled={disabled || !stateCode}
        error={errors.district_code}
        expanded={openPicker === "district"}
        onClick={() => {
          if (stateCode) {
            setOpenPicker("district");
          }
        }}
      />

      {/* LOCATION SUMMARY */}

      <AnimatePresence>
        {stateName && districtName && (
          <motion.div
            initial={{
              opacity: 0,
              y: 8,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
            }}
            className="
              flex items-center gap-2.5
              rounded-2xl
              border border-emerald-400/15
              bg-emerald-400/[0.05]
              p-3.5
            "
          >
            <MapPin
              size={17}
              className="shrink-0 text-emerald-300"
            />

            <span className="break-words text-xs font-semibold text-emerald-200">
              {districtName}, {stateName}, India
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PICKER MODAL */}

      <AnimatePresence>
        {openPicker && !disabled && (
          <LocationModal
            key={`${openPicker}-${stateCode}`}
            type={openPicker}
            stateCode={stateCode}
            stateName={stateName}
            selectedCode={
              openPicker === "state"
                ? stateCode
                : districtCode
            }
            onSelect={
              openPicker === "state"
                ? handleStateSelect
                : handleDistrictSelect
            }
            onClose={() => setOpenPicker(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
