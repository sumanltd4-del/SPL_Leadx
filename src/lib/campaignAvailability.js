// Presentation and preflight checks only. Server-side RLS and mutation
// policies must independently enforce campaign availability and access.
export function isCampaignAvailable(campaign, now = Date.now()) {
  if (!campaign || campaign.status !== "live" || campaign.visibility !== "all") return false;
  const start = campaign.start_date == null ? null : Date.parse(campaign.start_date);
  const end = campaign.end_date == null ? null : Date.parse(campaign.end_date);
  if (start !== null && (!Number.isFinite(start) || start > now)) return false;
  if (end !== null && (!Number.isFinite(end) || end <= now)) return false;
  if (start !== null && end !== null && start >= end) return false;
  return Number.isFinite(now);
}

export function fixedRewardAmount(value, type) {
  if (type !== "fixed" || (typeof value !== "number" && typeof value !== "string")) return null;
  if (typeof value === "string" && !value.trim()) return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

export function formatCampaignReward(amount, type) {
  if (type === "variable") return "Variable";
  const fixed = fixedRewardAmount(amount, type);
  if (fixed === null) return "See terms";
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(fixed);
}

export function compareCampaigns(left, right, order) {
  if (order === "featured") return Number(right.isFeatured) - Number(left.isFeatured);
  if (order === "reward") {
    const a = fixedRewardAmount(left.reward, left.rewardType);
    const b = fixedRewardAmount(right.reward, right.rewardType);
    if (a === null) return b === null ? 0 : 1;
    if (b === null) return -1;
    return b - a;
  }
  return 0; // Stable sort retains the database's newest-first order.
}

export function safeCampaignUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function formatCampaignDate(value) {
  if (!value) return "Not specified";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Unavailable";
  return date.toLocaleString("en-IN", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
  }) + " IST";
}
