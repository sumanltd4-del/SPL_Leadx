
/**
 * SPL LEADX
 * Currency, date, number and status formatters
 */

const INDIA_LOCALE = "en-IN";
const INDIA_CURRENCY = "INR";

// Format Indian Rupees
export function formatCurrency(value, options = {}) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "₹0.00";
  }

  return new Intl.NumberFormat(INDIA_LOCALE, {
    style: "currency",
    currency: INDIA_CURRENCY,
    minimumFractionDigits: options.decimals ?? 2,
    maximumFractionDigits: options.decimals ?? 2,
    ...options,
  }).format(amount);
}

// Format compact currency
export function formatCompactCurrency(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) return "₹0";

  return new Intl.NumberFormat(INDIA_LOCALE, {
    style: "currency",
    currency: INDIA_CURRENCY,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);
}

// Format ordinary numbers
export function formatNumber(value, decimals = 0) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "0";

  return new Intl.NumberFormat(INDIA_LOCALE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(number);
}

// Format percentage
export function formatPercentage(value, decimals = 1) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "0%";

  return `${number.toFixed(decimals)}%`;
}

// Format date
export function formatDate(value, options = {}) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(INDIA_LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
    ...options,
  }).format(date);
}

// Format date and time
export function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(INDIA_LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

// Format time only
export function formatTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(INDIA_LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

// Relative time
export function formatRelativeTime(value) {
  if (!value) return "—";

  const date = new Date(value);
  const timestamp = date.getTime();

  if (Number.isNaN(timestamp)) return "—";

  const difference = timestamp - Date.now();
  const seconds = Math.round(difference / 1000);

  const units = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
    ["second", 1],
  ];

  const formatter = new Intl.RelativeTimeFormat(INDIA_LOCALE, {
    numeric: "auto",
  });

  for (const [unit, unitSeconds] of units) {
    if (Math.abs(seconds) >= unitSeconds || unit === "second") {
      return formatter.format(
        Math.round(seconds / unitSeconds),
        unit
      );
    }
  }

  return "Just now";
}

// Format mobile number for display
export function formatMobile(value) {
  const digits = String(value || "").replace(/\D/g, "");

  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }

  return value || "—";
}

// Mask mobile number
export function maskMobile(value) {
  const digits = String(value || "").replace(/\D/g, "");

  if (digits.length !== 10) return "**********";

  return `${digits.slice(0, 2)}******${digits.slice(-2)}`;
}

// Mask email address
export function maskEmail(value) {
  const email = String(value || "").trim();
  const parts = email.split("@");

  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return "—";
  }

  const username = parts[0];

  return `${username.slice(0, 2)}***@${parts[1]}`;
}

// Format transaction reference
export function formatReference(value) {
  const reference = String(value || "").trim();

  if (!reference) return "—";

  return reference.toUpperCase();
}

// Format status label
export function formatStatus(value) {
  if (!value) return "Unknown";

  return String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

// Format file size
export function formatFileSize(bytes) {
  const size = Number(bytes);

  if (!Number.isFinite(size) || size < 0) return "0 Bytes";
  if (size === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB", "TB"];
  const index = Math.min(
    Math.floor(Math.log(size) / Math.log(1024)),
    units.length - 1
  );

  const formatted = size / Math.pow(1024, index);

  return `${formatted.toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

// Format duration in seconds
export function formatDuration(value) {
  const totalSeconds = Math.max(0, Math.floor(Number(value) || 0));

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }

  return `${seconds}s`;
}
