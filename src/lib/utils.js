
// ============================================
// SPL LEADX - COMMON UTILITY FUNCTIONS
// ============================================

// Format Indian currency
export function formatCurrency(amount = 0) {
  const value = Number(amount);

  if (!Number.isFinite(value)) return "₹0.00";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

// Format compact currency
export function formatCompactCurrency(amount = 0) {
  const value = Number(amount);

  if (!Number.isFinite(value)) return "₹0";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

// Format date
export function formatDate(date, options = {}) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options,
  }).format(parsedDate);
}

// Format date and time
export function formatDateTime(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(parsedDate);
}

// Time ago
export function timeAgo(date) {
  if (!date) return "—";

  const timestamp = new Date(date).getTime();

  if (Number.isNaN(timestamp)) return "—";

  const seconds = Math.floor((Date.now() - timestamp) / 1000);

  if (seconds < 0) return "Just now";
  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} days ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months} months ago`;

  return `${Math.floor(months / 12)} years ago`;
}

// Generate initials from name
export function getInitials(name = "") {
  const words = String(name).trim().split(/\s+/).filter(Boolean);

  if (!words.length) return "U";

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

// Capitalize first letter
export function capitalize(value = "") {
  const text = String(value);

  if (!text) return "";

  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

// Convert text into URL-friendly slug
export function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Validate Indian mobile number
export function isValidIndianMobile(value = "") {
  return /^[6-9]\d{9}$/.test(String(value).trim());
}

// Validate email
export function isValidEmail(value = "") {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    String(value).trim()
  );
}

// Validate IFSC code
export function isValidIFSC(value = "") {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(
    String(value).trim().toUpperCase()
  );
}

// Validate UPI ID format
export function isValidUPI(value = "") {
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/.test(
    String(value).trim()
  );
}

// Generate a random reference identifier
export function generateReference(prefix = "SPL") {
  const randomPart = crypto.randomUUID()
    .replace(/-/g, "")
    .slice(0, 12)
    .toUpperCase();

  return `${prefix}-${randomPart}`;
}

// Safe text truncation
export function truncateText(value = "", limit = 60) {
  const text = String(value);

  if (text.length <= limit) return text;

  return `${text.slice(0, limit).trim()}...`;
}

// Normalize status text
export function normalizeStatus(status = "") {
  return String(status)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

// Get status color classes
export function getStatusClasses(status = "") {
  const normalized = normalizeStatus(status);

  const statusMap = {
    success: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    successful: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    approved: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    paid: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    received: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",

    pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    in_progress: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    processing: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    under_review: "bg-amber-500/10 text-amber-400 border-amber-500/20",

    rejected: "bg-red-500/10 text-red-400 border-red-500/20",
    failed: "bg-red-500/10 text-red-400 border-red-500/20",
    cancelled: "bg-red-500/10 text-red-400 border-red-500/20",

    active: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    published: "bg-blue-500/10 text-blue-400 border-blue-500/20",

    paused: "bg-slate-500/10 text-slate-400 border-slate-500/20",
    draft: "bg-slate-500/10 text-slate-400 border-slate-500/20",
    ended: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  };

  return (
    statusMap[normalized] ||
    "bg-slate-500/10 text-slate-400 border-slate-500/20"
  );
}

// Safe number conversion
export function toNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number) ? number : fallback;
}

// Safe array conversion
export function toArray(value) {
  return Array.isArray(value) ? value : [];
}

// Safe object conversion
export function toObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value;
}

// Copy text to clipboard
export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(String(text));
      return true;
    }

    return false;
  } catch (error) {
    console.error("Clipboard error:", error);
    return false;
  }
}

// Download data as a file
export function downloadFile(content, filename, mimeType = "text/plain") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

// Debounce function
export function debounce(callback, delay = 300) {
  let timeout;

  return (...args) => {
    clearTimeout(timeout);

    timeout = setTimeout(() => {
      callback(...args);
    }, delay);
  };
}

// Check whether a date has expired
export function isExpired(date) {
  if (!date) return false;

  const timestamp = new Date(date).getTime();

  if (Number.isNaN(timestamp)) return false;

  return timestamp < Date.now();
}

// Calculate percentage
export function calculatePercentage(value, total) {
  const amount = toNumber(value);
  const maximum = toNumber(total);

  if (maximum <= 0) return 0;

  return Math.min(100, Math.max(0, (amount / maximum) * 100));
}
