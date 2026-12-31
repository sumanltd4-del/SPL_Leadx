
import { supabase, isSupabaseConfigured } from "../lib/supabase";

export const INDIAN_STATES_DISTRICTS = {
  "West Bengal": [
    "Alipurduar",
    "Bankura",
    "Birbhum",
    "Cooch Behar",
    "Dakshin Dinajpur",
    "Darjeeling",
    "Hooghly",
    "Howrah",
    "Jalpaiguri",
    "Jhargram",
    "Kalimpong",
    "Kolkata",
    "Malda",
    "Murshidabad",
    "Nadia",
    "North 24 Parganas",
    "Paschim Bardhaman",
    "Paschim Medinipur",
    "Purba Bardhaman",
    "Purba Medinipur",
    "Purulia",
    "South 24 Parganas",
    "Uttar Dinajpur",
  ],
  "Uttar Pradesh": [
    "Agra",
    "Ayodhya",
    "Gorakhpur",
    "Kanpur Nagar",
    "Lucknow",
    "Prayagraj",
    "Varanasi",
  ],
  Bihar: ["Bhagalpur", "Gaya", "Muzaffarpur", "Patna", "Purnia"],
  Maharashtra: ["Mumbai", "Mumbai Suburban", "Nagpur", "Pune", "Thane"],
  Delhi: [
    "Central Delhi",
    "East Delhi",
    "New Delhi",
    "North Delhi",
    "South Delhi",
    "West Delhi",
  ],
  Rajasthan: ["Ajmer", "Jaipur", "Jodhpur", "Kota", "Udaipur"],
  Karnataka: ["Bengaluru Urban", "Dakshina Kannada", "Mysuru"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai"],
  Gujarat: ["Ahmedabad", "Rajkot", "Surat", "Vadodara"],
  Jharkhand: ["Dhanbad", "Jamshedpur", "Ranchi"],
  Odisha: ["Cuttack", "Khordha", "Puri"],
};

export function validateIndianPinCode(pin) {
  const cleaned = String(pin ?? "").trim();

  if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
    return {
      valid: false,
      pin: cleaned,
      message: "Enter a valid 6-digit Indian PIN code (cannot start with 0).",
    };
  }

  return { valid: true, pin: cleaned, message: "" };
}

const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

export function validateProfilePhotoFile(file) {
  if (!file) {
    return {
      valid: false,
      message: "Please choose a profile photo file.",
    };
  }

  if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
    return {
      valid: false,
      message: "Profile photo must be a JPG, PNG, or WEBP image.",
    };
  }

  if (file.size > MAX_PHOTO_BYTES) {
    return {
      valid: false,
      message: "Profile photo size must be 3 MB or less.",
    };
  }

  return { valid: true, message: "" };
}

const ALLOWED_DOC_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

const MAX_DOC_BYTES = 5 * 1024 * 1024;

export function validateSupportingDocFile(file) {
  if (!file) {
    return {
      valid: false,
      message: "Please attach a supporting document (JPG, PNG, WEBP, or PDF).",
    };
  }

  if (!ALLOWED_DOC_TYPES.includes(file.type)) {
    return {
      valid: false,
      message: "Supporting document must be JPG, PNG, WEBP, or PDF.",
    };
  }

  if (file.size > MAX_DOC_BYTES) {
    return {
      valid: false,
      message: "Supporting document size must be 5 MB or less.",
    };
  }

  return { valid: true, message: "" };
}

export async function fetchUserIdentityProfile(authUser) {
  const userId = authUser?.id || null;

  const fallback = {
    id: userId,

    // Public UID is database-generated.
    // Never create a fake public UID on the frontend.
    publicUid: "",

    fullLegalName:
      authUser?.user_metadata?.full_legal_name ||
      authUser?.user_metadata?.full_name ||
      "",

    // Do not use account metadata as proof of a registered or verified number.
    mobileNumber: "",

    email: authUser?.email || "",

    emailVerified: Boolean(authUser?.email_confirmed_at),
    mobileVerified: false,

    dateOfBirth: authUser?.user_metadata?.date_of_birth || "",
    gender: authUser?.user_metadata?.gender || "",
    stateName: authUser?.user_metadata?.state_name || "",
    districtName: authUser?.user_metadata?.district_name || "",
    cityVillage: authUser?.user_metadata?.city_village || "",
    pinCode: authUser?.user_metadata?.pin_code || "",
    avatarUrl: authUser?.user_metadata?.avatar_url || "",

    // Internal account ID remains separate from public UID.
    accountId: userId
      ? `SPL-${String(userId).slice(0, 8).toUpperCase()}`
      : "N/A",

    referralCode:
      authUser?.user_metadata?.referral_code ||
      (userId
        ? `REF${String(userId)
            .replace(/-/g, "")
            .slice(0, 6)
            .toUpperCase()}`
        : "N/A"),

    registrationDate: authUser?.created_at || null,
    accountStatus: "active",
  };

  if (!userId || !isSupabaseConfigured || !supabase) {
    return fallback;
  }

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error || !data || data.id !== userId) {
      return fallback;
    }

    let verifiedMobile = false;
    if (data.mobile_verified && data.mobile_number) {
      try {
        const proof = await supabase.rpc("spl_my_mobile_status");
        verifiedMobile = !proof.error && proof.data?.user_id === userId &&
          proof.data?.verified === true && proof.data?.mobile_number === data.mobile_number;
      } catch { /* Unconfirmed is never shown as verified. */ }
    }

    return {
      id: data.id,

      // Exact public UID generated and stored by Supabase.
      // This is intentionally NOT derived from account_id.
      publicUid: data.public_uid || "",

      fullLegalName:
        data.verified_legal_name ||
        data.full_legal_name ||
        data.full_name ||
        fallback.fullLegalName,

      mobileNumber: data.mobile_number || "",

      email: data.email || fallback.email,

      emailVerified: Boolean(
        data.email_verified ?? authUser?.email_confirmed_at
      ),

      mobileVerified: verifiedMobile,

      dateOfBirth:
        data.verified_dob ||
        data.date_of_birth ||
        fallback.dateOfBirth,

      gender: data.gender || fallback.gender,

      stateName:
        data.state_name ||
        data.state ||
        fallback.stateName,

      districtName:
        data.district_name ||
        data.district ||
        fallback.districtName,

      cityVillage:
        data.city_village ||
        data.city ||
        fallback.cityVillage,

      pinCode:
        data.pin_code ||
        data.pincode ||
        fallback.pinCode,

      avatarUrl: data.avatar_url || fallback.avatarUrl,

      // Internal account ID.
      accountId:
        data.account_id ||
        data.spl_id ||
        fallback.accountId,

      referralCode:
        data.referral_code ||
        data.my_referral_code ||
        fallback.referralCode,

      registrationDate:
        data.created_at ||
        fallback.registrationDate,

      accountStatus:
        data.account_status ||
        data.status ||
        fallback.accountStatus,
    };
  } catch (error) {
    console.error("Failed to fetch identity profile:", error);
    return fallback;
  }
}

export async function uploadIdentityFile(userId, folder, file) {
  if (!userId) {
    return {
      path: null,
      error: new Error("User session not found."),
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      path: null,
      error: new Error("Storage service is not configured."),
    };
  }

  const ext = (file.name.split(".").pop() || "bin")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  const safeBase = file.name
    .replace(/\.[^/.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "_")
    .slice(0, 40);

  const objectPath = `${userId}/${folder}/${Date.now()}_${safeBase}.${ext || "bin"}`;

  const { error } = await supabase.storage
    .from("identity-documents")
    .upload(objectPath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || undefined,
    });

  if (error) {
    return { path: null, error };
  }

  return { path: objectPath, error: null };
}

export async function createChangeRequest({
  fieldName,
  fieldLabel,
  currentValue = "",
  requestedValue = "",
  requestedPayload = {},
  supportingDocPath = null,
  supportingDocName = null,
  verificationStatus = "pending_verification",
}) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: null,
      error: new Error("Database service is not configured."),
    };
  }

  const { data, error } = await supabase.rpc(
    "submit_personal_info_request",
    {
      p_field_name: fieldName,
      p_field_label: fieldLabel,
      p_current_value: currentValue || null,
      p_requested_value: requestedValue,
      p_requested_payload: requestedPayload,
      p_supporting_doc_path: supportingDocPath,
      p_supporting_doc_name: supportingDocName,
      p_verification_status: verificationStatus,
    }
  );

  return { data, error };
}

export async function fetchMyChangeRequests(userId) {
  if (!userId || !isSupabaseConfigured || !supabase) {
    return { data: [], error: null };
  }

  const { data, error } = await supabase
    .from("personal_info_change_requests")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  return { data: data || [], error };
}

export async function fetchIdentityAuditLogs(userId, limit = 25) {
  if (!userId || !isSupabaseConfigured || !supabase) {
    return { data: [], error: null };
  }

  const { data, error } = await supabase
    .from("personal_identity_audit_logs")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  return { data: data || [], error };
}

export async function fetchAdminChangeRequests(statusFilter = "all") {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: [],
      error: new Error("Database service is not configured."),
    };
  }

  let query = supabase
    .from("personal_info_change_requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (statusFilter && statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;

  return { data: data || [], error };
}

export async function reviewChangeRequestAsAdmin({
  requestId,
  decision,
  adminNote = null,
}) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: null,
      error: new Error("Database service is not configured."),
    };
  }

  const { data, error } = await supabase.rpc(
    "admin_review_personal_info_request",
    {
      p_request_id: requestId,
      p_decision: decision,
      p_admin_note: adminNote,
    }
  );

  return { data, error };
}
