import { supabase, isSupabaseConfigured } from "../lib/supabase";

export function getDeviceSessionLabel() {
  if (typeof navigator === "undefined") return "SPL LEADX Client";
  const ua = navigator.userAgent || "";
  const isMobile = /android|iphone|ipad|mobile/i.test(ua);
  const platform = isMobile ? "Mobile Device" : "Desktop / Web";
  let browser = "Browser";
  if (/edg/i.test(ua)) browser = "Edge";
  else if (/opr|opera/i.test(ua)) browser = "Opera";
  else if (/chrome|crios/i.test(ua)) browser = "Chrome";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";
  else if (/safari/i.test(ua)) browser = "Safari";
  return `${platform} • ${browser}`;
}

export function maskEmailAddress(email = "") {
  const clean = String(email || "").trim();
  const [local, domain] = clean.split("@");
  if (!local || !domain) return clean || "Registered Email";
  if (local.length <= 2) return `${local[0] || "*"}*@${domain}`;
  return `${local.slice(0, 2)}${"*".repeat(Math.min(4, local.length - 2))}@${domain}`;
}

function ensureClient() {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: new Error("Supabase is not configured.") };
  }
  return { ok: true, client: supabase };
}

export async function getSecurityPinStatus() {
  const ctx = ensureClient();
  if (!ctx.ok) {
    return {
      data: { has_pin: false, is_locked: false, failed_attempt_count: 0 },
      error: ctx.error,
    };
  }

  const { data, error } = await ctx.client.rpc("get_security_pin_status");
  if (error) {
    return {
      data: { has_pin: false, is_locked: false, failed_attempt_count: 0 },
      error,
    };
  }

  return {
    data: data || { has_pin: false, is_locked: false, failed_attempt_count: 0 },
    error: null,
  };
}

export async function saveSecurityPin({ newPin, currentPin = null, mode = "create" }) {
  const ctx = ensureClient();
  if (!ctx.ok) return { data: null, error: ctx.error };

  const { data, error } = await ctx.client.rpc("set_or_update_security_pin", {
    p_new_pin: String(newPin || "").trim(),
    p_current_pin: currentPin ? String(currentPin).trim() : null,
    p_mode: mode,
    p_device_label: getDeviceSessionLabel(),
  });

  return { data, error };
}

export async function verifySecurityPin({ pin, actionName = "sensitive_action" }) {
  const ctx = ensureClient();
  if (!ctx.ok) {
    return {
      data: { valid: false, locked: false, message: "Service unavailable." },
      error: ctx.error,
    };
  }

  const { data, error } = await ctx.client.rpc("verify_security_pin_for_action", {
    p_pin: String(pin || "").trim(),
    p_action_name: actionName,
    p_device_label: getDeviceSessionLabel(),
  });

  if (error) {
    return {
      data: {
        valid: false,
        locked: false,
        message: error.message || "Could not verify Security PIN.",
      },
      error,
    };
  }

  return { data, error: null };
}

export async function logSecurityEvent({
  userId,
  eventType,
  eventLabel,
  status = "success",
  metadata = {},
}) {
  const ctx = ensureClient();
  if (!ctx.ok || !userId) return { error: null };

  const { error } = await ctx.client.from("security_audit_logs").insert({
    user_id: userId,
    event_type: eventType,
    event_label: eventLabel,
    status,
    device_label: getDeviceSessionLabel(),
    metadata,
  });

  return { error };
}

export async function fetchSecurityAuditLogs(userId, limit = 40) {
  const ctx = ensureClient();
  if (!ctx.ok || !userId) return { data: [], error: ctx.error || null };

  const { data, error } = await ctx.client
    .from("security_audit_logs")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  return { data: Array.isArray(data) ? data : [], error };
}

export async function getSecurityAlertPreferences(userId) {
  const defaults = {
    new_login: true,
    password_changed: true,
    email_changed: true,
    pin_created: true,
    pin_reset: true,
    suspicious_activity: true,
    deletion_request: true,
    security_updates: true,
  };

  const ctx = ensureClient();
  if (!ctx.ok || !userId) return { data: defaults, error: null };

  const { data, error } = await ctx.client
    .from("security_notification_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) {
    return { data: defaults, error };
  }

  return {
    data: { ...defaults, ...data },
    error: null,
  };
}

export async function saveSecurityAlertPreferences(userId, prefs) {
  const ctx = ensureClient();
  if (!ctx.ok || !userId) return { error: ctx.error || new Error("Not signed in.") };

  const payload = {
    user_id: userId,
    new_login: Boolean(prefs.new_login),
    password_changed: Boolean(prefs.password_changed),
    email_changed: Boolean(prefs.email_changed),
    pin_created: Boolean(prefs.pin_created),
    pin_reset: Boolean(prefs.pin_reset),
    suspicious_activity: Boolean(prefs.suspicious_activity),
    deletion_request: Boolean(prefs.deletion_request),
    security_updates: Boolean(prefs.security_updates),
    updated_at: new Date().toISOString(),
  };

  const { error } = await ctx.client
    .from("security_notification_preferences")
    .upsert(payload, { onConflict: "user_id" });

  return { error };
}

export async function requestPersonalDataExport(userId) {
  const ctx = ensureClient();
  if (!ctx.ok || !userId) {
    return { data: null, error: ctx.error || new Error("Sign in required.") };
  }

  const ref = `EXP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random()
    .toString(36)
    .substring(2, 8)
    .toUpperCase()}`;

  // Gather only safe, user-scoped non-secret records
  const [auditRes, policyRes, alertRes] = await Promise.all([
    ctx.client
      .from("security_audit_logs")
      .select("id, event_type, event_label, status, device_label, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100),
    ctx.client
      .from("user_policy_acceptances")
      .select("id, policy_slug, policy_version, acceptance_type, accepted_at")
      .eq("user_id", userId)
      .order("accepted_at", { ascending: false }),
    ctx.client
      .from("security_notification_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  const exportBundle = {
    export_reference: ref,
    exported_at: new Date().toISOString(),
    user_id: userId,
    security_activity: auditRes.data || [],
    policy_acceptances: policyRes.data || [],
    security_notification_preferences: alertRes.data || null,
  };

  const { data, error } = await ctx.client
    .from("user_data_export_requests")
    .insert({
      user_id: userId,
      request_reference: ref,
      status: "ready",
      export_payload: exportBundle,
      completed_at: new Date().toISOString(),
    })
    .select()
    .single();

  return { data, error };
}

export async function fetchDataExportRequests(userId) {
  const ctx = ensureClient();
  if (!ctx.ok || !userId) return { data: [], error: null };

  const { data, error } = await ctx.client
    .from("user_data_export_requests")
    .select("id, request_reference, status, export_payload, requested_at, completed_at")
    .eq("user_id", userId)
    .order("requested_at", { ascending: false })
    .limit(20);

  return { data: Array.isArray(data) ? data : [], error };
}

export async function submitAccountDeletionRequest({
  reason = "",
  additionalFeedback = "",
  identityVerified = true,
}) {
  const ctx = ensureClient();
  if (!ctx.ok) return { data: null, error: ctx.error };

  const { data, error } = await ctx.client.rpc("create_account_deletion_request", {
    p_reason: reason,
    p_additional_feedback: additionalFeedback,
    p_identity_verified: Boolean(identityVerified),
  });

  return { data, error };
}

export async function fetchAccountDeletionRequests(userId) {
  const ctx = ensureClient();
  if (!ctx.ok || !userId) return { data: [], error: null };

  const { data, error } = await ctx.client
    .from("account_deletion_requests")
    .select("*")
    .eq("user_id", userId)
    .order("requested_at", { ascending: false })
    .limit(20);

  return { data: Array.isArray(data) ? data : [], error };
}

export async function cancelAccountDeletionRequest(requestId) {
  const ctx = ensureClient();
  if (!ctx.ok) return { data: null, error: ctx.error };

  const { data, error } = await ctx.client.rpc("cancel_account_deletion_request", {
    p_request_id: requestId,
  });

  return { data, error };
}
