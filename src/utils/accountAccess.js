// Pure helpers: no authorization is granted by the client; database policies remain authoritative.
export function portalDestination(access, userId, legacyRole = null) {
  if (!userId || access?.user_id !== userId || access?.session_valid !== true) return null;
  if (access.role === "staff") return "/staff";
  if (access.role === "super_admin") return "/admin";
  if (access.role === "member" && legacyRole === "admin") return "/admin";
  return null;
}

export function documentReviewError(action, error) {
  const message = String(error?.message || "");
  if (action === "enable") return "Collection cannot open until MFA, retention, encryption and logging readiness checks pass.";
  if (message.includes("Document details must match")) return "The transcribed details do not match the submitted name or PAN ending. If OCR was incorrect, reject the request as a mismatch so the member can correct and resubmit.";
  if (message.includes("Existing identity conflict")) return "This member has a conflicting trusted identity name. Use the separate identity review; the existing verified name cannot be overwritten.";
  if (message.includes("Open evidence again before deciding")) return "Your evidence review window ended or the case changed. Refresh and reopen the images before making a decision.";
  if (message.includes("Super Admin MFA required") || message.includes("Document reviewer MFA required")) return "Your reviewer session needs two-step verification. Confirm your current access and try again.";
  if (message.includes("Own request")) return "Your own KYC requires an independent reviewer; self-approval is not allowed.";
  if (message.includes("Evidence unavailable")) return "This request is not available for image review. It may be your own request, expired, already decided or withdrawn. Refresh the queue.";
  if (message.includes("Select a reason")) return "Select a rejection reason and try again.";
  return "The action was not confirmed. Refresh the queue before retrying; no success has been assumed.";
}

export function matchesSubmittedDocument(info, name, suffix) {
  return typeof info?.name === "string" && typeof info?.pan_mask === "string" &&
    name.trim() === info.name && suffix === info.pan_mask.slice(-4);
}
