
import { supabase } from "../lib/supabase.js";

/* =====================================================
   SPL LEADX - LEAD SERVICE
   Campaign, Lead Submission, Tracking & Admin Review
===================================================== */

/* -----------------------------
   COMMON HELPERS
----------------------------- */

const throwError = (error, fallbackMessage) => {
  if (error) {
    throw new Error(error.message || fallbackMessage);
  }
};

const cleanText = (value) => {
  return typeof value === "string" ? value.trim() : "";
};

const normalizeLeadType = (value) => {
  const type = cleanText(value).toLowerCase();

  if (!["self", "customer"].includes(type)) {
    throw new Error("Invalid lead submission type.");
  }

  return type;
};

const validateLeadData = ({
  customerName,
  customerMobile,
  customerEmail,
  panNumber,
}) => {
  if (!customerName || customerName.length < 2) {
    throw new Error("Please enter a valid customer name.");
  }

  if (!/^[6-9]\d{9}$/.test(customerMobile)) {
    throw new Error("Please enter a valid 10-digit Indian mobile number.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    throw new Error("Please enter a valid email address.");
  }

  if (
    panNumber &&
    !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panNumber.toUpperCase())
  ) {
    throw new Error("Please enter a valid PAN number.");
  }
};

/* -----------------------------
   1. FETCH LIVE CAMPAIGNS
----------------------------- */

export const fetchLiveCampaigns = async () => {
  const { data, error } = await supabase
    .rpc("my_available_campaigns")
    .select("*")
    .eq("status", "live")
    .order("created_at", { ascending: false });

  throwError(error, "Unable to load campaigns.");

  return data || [];
};

/* -----------------------------
   2. FETCH SINGLE CAMPAIGN
----------------------------- */

export const fetchLiveCampaignById = async (campaignId) => {
  if (!campaignId) {
    throw new Error("Campaign ID is required.");
  }

  const { data, error } = await supabase
    .rpc("my_available_campaigns")
    .select("*")
    .eq("id", campaignId)
    .eq("status", "live")
    .maybeSingle();

  throwError(error, "Unable to load campaign details.");

  if (!data) {
    throw new Error("Campaign not found or no longer available.");
  }

  return data;
};

/* -----------------------------
   3. SUBMIT LEAD
   Database generates:
   - Lead ID
   - Task ID
   - Partner User ID
   - Reward amount
   - Initial status
----------------------------- */

export const submitLead = async ({
  campaignId,
  leadType,
  customerName,
  customerMobile,
  customerEmail,
  panNumber = "",
}) => {
  if (!campaignId) {
    throw new Error("Campaign ID is required.");
  }

  const type = normalizeLeadType(leadType);

  const name = cleanText(customerName);
  const mobile = cleanText(customerMobile);
  const email = cleanText(customerEmail);
  const pan = cleanText(panNumber).toUpperCase();

  validateLeadData({
    customerName: name,
    customerMobile: mobile,
    customerEmail: email,
    panNumber: pan,
  });

  // Verify that the campaign is currently live.
  await fetchLiveCampaignById(campaignId);

  // Only user-provided fields are inserted.
  // Protected/generated fields are handled by the database.
  const { data, error } = await supabase
    .from("lead_submissions")
    .insert({
      campaign_id: campaignId,
      customer_name: name,
      customer_mobile: mobile,
      customer_email: email,
      pan_number: pan || null,
      lead_type: type,
    })
    .select("*")
    .single();

  throwError(error, "Lead submission failed.");

  return data;
};

/* -----------------------------
   4. FETCH MY LEADS
----------------------------- */

export const fetchMyLeads = async (userId) => {
  if (!userId) {
    throw new Error("User authentication is required.");
  }

  const { data, error } = await supabase
    .from("lead_submissions")
    .select(`
      *,
      campaign:campaigns (
        id,
        title,
        provider,
        category,
        logo_url,
        task_code,
        campaign_code,
        reward_amount,
        external_link
      )
    `)
    .eq("partner_user_id", userId)
    .order("created_at", { ascending: false });

  throwError(error, "Unable to load your leads.");

  return data || [];
};

/* -----------------------------
   5. FETCH SINGLE LEAD DETAILS
----------------------------- */

export const fetchMyLeadById = async (leadId, userId) => {
  if (!leadId || !userId) {
    throw new Error("Lead ID and user authentication are required.");
  }

  const { data, error } = await supabase
    .from("lead_submissions")
    .select(`
      *,
      campaign:campaigns (
        id,
        title,
        provider,
        category,
        logo_url,
        task_code,
        campaign_code,
        reward_amount,
        external_link,
        terms_conditions,
        eligibility
      )
    `)
    .eq("id", leadId)
    .eq("partner_user_id", userId)
    .maybeSingle();

  throwError(error, "Unable to load lead details.");

  if (!data) {
    throw new Error("Lead not found.");
  }

  return data;
};

/* -----------------------------
   6. FETCH PARTNER PUBLIC UID
----------------------------- */

export const fetchPartnerPublicUid = async (userId) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("public_uid")
    .eq("id", userId)
    .maybeSingle();

  throwError(error, "Unable to load Partner UID.");

  return data?.public_uid || "";
};

/* -----------------------------
   7. FETCH ADMIN LEADS
   Requires appropriate Admin RLS.
----------------------------- */

export const fetchAdminLeads = async () => {
  const { data, error } = await supabase
    .from("lead_submissions")
    .select(`
      *,
      campaign:campaigns (
        id,
        title,
        provider,
        task_code,
        campaign_code,
        reward_amount
      )
    `)
    .order("created_at", { ascending: false });

  throwError(error, "Unable to load admin leads.");

  const leads = data || [];

  // Fetch partner UIDs separately.
  const partnerIds = [
    ...new Set(
      leads
        .map((lead) => lead.partner_user_id)
        .filter(Boolean)
    ),
  ];

  let uidMap = {};

  if (partnerIds.length > 0) {
    const { data: profiles, error: profileError } = await supabase
      .from("profiles")
      .select("id, public_uid")
      .in("id", partnerIds);

    if (!profileError && profiles) {
      uidMap = Object.fromEntries(
        profiles.map((profile) => [
          profile.id,
          profile.public_uid || "",
        ])
      );
    }
  }

  return leads.map((lead) => ({
    ...lead,
    partner_public_uid: uidMap[lead.partner_user_id] || "",
  }));
};

/* -----------------------------
   8. ADMIN REVIEW LEAD
   Uses secure database RPC.
   Does not directly update status.
----------------------------- */

export const reviewLead = async ({
  leadId,
  nextStatus,
  adminNote = "",
}) => {
  if (!leadId) {
    throw new Error("Lead ID is required.");
  }

  const allowedStatuses = [
    "pending",
    "in_progress",
    "approved",
    "rejected",
  ];

  if (!allowedStatuses.includes(nextStatus)) {
    throw new Error("Invalid lead status.");
  }

  const { data, error } = await supabase.rpc("admin_review_lead", {
    p_lead_id: leadId,
    p_next_status: nextStatus,
    p_admin_note: cleanText(adminNote) || null,
  });

  throwError(error, "Unable to review lead.");

  return data;
};

/* -----------------------------
   9. LEAD STATUS HELPERS
----------------------------- */

export const getLeadStatusLabel = (status) => {
  const labels = {
    pending: "In Progress",
    in_progress: "In Progress",
    approved: "Successful",
    rejected: "Rejected",
  };

  return labels[status] || "Unknown";
};

export const getLeadStatusColor = (status) => {
  const colors = {
    pending: "warning",
    in_progress: "info",
    approved: "success",
    rejected: "danger",
  };

  return colors[status] || "default";
};

/* -----------------------------
   10. COPY LEAD / TASK ID
----------------------------- */

export const copyLeadIdentifier = async (value) => {
  const text = cleanText(value);

  if (!text) {
    throw new Error("Nothing to copy.");
  }

  if (!navigator?.clipboard?.writeText) {
    throw new Error("Clipboard is not available on this device.");
  }

  await navigator.clipboard.writeText(text);

  return true;
};
