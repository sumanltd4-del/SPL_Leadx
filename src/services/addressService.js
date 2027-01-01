import {
  supabase,
  isSupabaseConfigured,
} from "../lib/supabase";

/* =========================================
   SUPABASE CONNECTION
========================================= */

function getClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      "Address service is unavailable."
    );
  }

  return supabase;
}

/* =========================================
   FETCH ALL INDIA STATES
========================================= */

export async function fetchIndiaStates() {
  const client = getClient();

  const { data, error } = await client
    .from("spl_india_states")
    .select(`
      state_code,
      state_name,
      state_type
    `)
    .eq("is_active", true)
    .order("state_name", {
      ascending: true,
    });

  if (error) {
    throw new Error(
      "Unable to load states."
    );
  }

  return data || [];
}

/* =========================================
   FETCH DISTRICTS BY STATE
========================================= */

export async function fetchIndiaDistricts(
  stateCode
) {
  const client = getClient();

  const code = Number(stateCode);

  if (!Number.isInteger(code) || code <= 0) {
    return [];
  }

  const { data, error } = await client
    .from("spl_india_districts")
    .select(`
      district_code,
      district_name,
      state_code
    `)
    .eq("state_code", code)
    .eq("is_active", true)
    .order("district_name", {
      ascending: true,
    });

  if (error) {
    throw new Error(
      "Unable to load districts."
    );
  }

  return data || [];
}

/* =========================================
   FETCH CURRENT USER ADDRESS
========================================= */

export async function fetchMyAddress() {
  const client = getClient();

  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();

  if (authError || !user) {
    throw new Error(
      "Please sign in again."
    );
  }

  const { data, error } = await client
    .from("spl_user_addresses")
    .select(`
      country_code,
      state_code,
      district_code,
      house_number,
      street_locality,
      city_village,
      landmark,
      post_office,
      pin_code,
      verification_status,
      verified_at,
      submitted_at,
      updated_at
    `)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(
      "Unable to load your address."
    );
  }

  if (!data) {
    return null;
  }

  // Restricted reviewer fields are not part of the member's table grants.
  // Only an allow-listed correction reason may be returned by the self RPC.
  const reasonPromise = ["verification_required", "rejected"].includes(data.verification_status)
    ? client.rpc("spl_my_address_reason").then(({ data: reason, error }) =>
        !error && ["incomplete", "mismatch", "evidence_required", "unverifiable"].includes(reason)
          ? reason : null
      ).catch(() => null)
    : Promise.resolve(null);

  const [states, districts, verificationNote] =
    await Promise.all([
      fetchIndiaStates(),
      fetchIndiaDistricts(data.state_code),
      reasonPromise,
    ]);

  const state = states.find(
    (item) =>
      item.state_code === data.state_code
  );

  const district = districts.find(
    (item) =>
      item.district_code === data.district_code
  );

  return {
    ...data,
    verification_note: verificationNote,

    state_name:
      state?.state_name || "Unavailable",

    district_name:
      district?.district_name || "Unavailable",

    address_locked: data.verification_status !== "verification_required",

    is_verified:
      data.verification_status === "verified",
  };
}

/* =========================================
   PIN CODE VALIDATION
========================================= */

export function isValidIndianPin(pin) {
  return /^[1-9][0-9]{5}$/.test(
    String(pin ?? "").trim()
  );
}

/* =========================================
   FULL ADDRESS FORMAT
========================================= */

export function formatFullAddress(address) {
  if (!address) {
    return "";
  }

  return [
    address.house_number,
    address.street_locality,
    address.landmark,
    address.city_village,
    address.post_office,
    address.district_name,
    address.state_name,
    address.pin_code,
    "India",
  ]
    .filter(Boolean)
    .join(", ");
}

/* =========================================
   SECURE ADDRESS SUBMISSION
========================================= */

export async function submitUserAddress(
  address,
  confirmed
) {
  const client = getClient();

  if (confirmed !== true) {
    throw new Error(
      "Please confirm your address."
    );
  }

  const stateCode =
    Number(address.state_code);

  const districtCode =
    Number(address.district_code);

  if (
    !Number.isInteger(stateCode) ||
    stateCode <= 0 ||
    !Number.isInteger(districtCode) ||
    districtCode <= 0
  ) {
    throw new Error(
      "Select your state and district."
    );
  }

  if (!isValidIndianPin(address.pin_code)) {
    throw new Error(
      "Enter a valid six-digit PIN code."
    );
  }

  const clean = (value) =>
    String(value ?? "").trim();

  const street = clean(
    address.street_locality
  );

  const city = clean(
    address.city_village
  );

  const postOffice = clean(
    address.post_office
  );

  if (street.length < 2 || street.length > 200) {
    throw new Error(
      "Enter a valid street or locality."
    );
  }

  if (city.length < 2 || city.length > 150) {
    throw new Error(
      "Enter a valid city or village."
    );
  }

  if (
    postOffice.length < 2 ||
    postOffice.length > 150
  ) {
    throw new Error(
      "Enter a valid post office."
    );
  }

  if (
    clean(address.house_number).length > 100 ||
    clean(address.landmark).length > 200
  ) {
    throw new Error(
      "House number or landmark is too long."
    );
  }

  const { data, error } = await client.rpc(
    "spl_submit_user_address",
    {
      p_state_code: stateCode,

      p_district_code: districtCode,

      p_house_number:
        clean(address.house_number) || null,

      p_street_locality: street,

      p_city_village: city,

      p_landmark:
        clean(address.landmark) || null,

      p_post_office: postOffice,

      p_pin_code: clean(address.pin_code),

      p_confirmed: true,
    }
  );

  if (error) {
    const message = error.message || "";

    if (message.includes("Address already locked")) {
      throw new Error(
        "Your address has already been submitted."
      );
    }

    if (message.includes("Invalid location")) {
      throw new Error(
        "Invalid state and district combination."
      );
    }

    if (message.includes("Account restricted")) {
      throw new Error(
        "Your account is currently restricted."
      );
    }

    if (message.includes("Login required")) {
      throw new Error(
        "Please sign in again."
      );
    }

    throw new Error(
      "Unable to confirm submission. Refresh your address before retrying."
    );
  }

  if (
    data?.success !== true ||
    data?.address_locked !== true
  ) {
    throw new Error(
      "Unable to confirm address submission."
    );
  }

  return data;
}
