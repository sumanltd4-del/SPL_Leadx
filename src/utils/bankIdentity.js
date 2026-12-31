// Account-bound response; never use Auth user_metadata as an identity source.
const sources = new Set(["manual_document", "verified_profile", "registered_profile", "identity_conflict", "unavailable"]);
export const normalizeBankName = value => typeof value === "string" ? value.trim().replace(/\s+/g, " ").toLowerCase() : "";
export function readBankContext(data, uid) {
  if (!uid || data?.user_id !== uid || !sources.has(data.source) || typeof data.pending_change !== "boolean") return null;
  const name = typeof data.name === "string" && data.name.trim().length >= 2 && data.name.length <= 120 && !["identity_conflict", "unavailable"].includes(data.source) ? data.name.trim() : "";
  return {userId:uid, name, source:data.source, pendingChange:data.pending_change, approvedBankMatches:typeof data.approved_bank_matches === "boolean" ? data.approved_bank_matches : null};
}
export function bankNameLabel(source) {
  if (source === "manual_document") return "PAN document name · manually approved";
  if (source === "verified_profile") return "Verified legal name";
  if (source === "registered_profile") return "Registered profile name · KYC not confirmed";
  return "Current profile name unavailable";
}
export function nameMatches(name, expected) {return Boolean(normalizeBankName(expected)) && normalizeBankName(name) === normalizeBankName(expected);}
