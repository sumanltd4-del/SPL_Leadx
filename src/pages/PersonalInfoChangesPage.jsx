import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  UserPen,
  Phone,
  Mail,
  Calendar,
  MapPin,
  Camera,
  CheckCircle2,
  AlertTriangle,
  FileText,
  History,
  Lock,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import {
  INDIAN_STATES_DISTRICTS,
  validateIndianPinCode,
  validateProfilePhotoFile,
  validateSupportingDocFile,
  fetchUserIdentityProfile,
  uploadIdentityFile,
  createChangeRequest,
  fetchMyChangeRequests,
  fetchIdentityAuditLogs,
} from "../services/personalIdentityService";

const SCREENS = [
  { id: "hub", label: "All Options", icon: UserPen },
  { id: "name", label: "Change Legal Name", icon: UserPen },
  { id: "mobile", label: "Change Mobile Number", icon: Phone },
  { id: "email", label: "Change Email Address", icon: Mail },
  { id: "dob", label: "Correct Date of Birth", icon: Calendar },
  { id: "address", label: "Update Address", icon: MapPin },
  { id: "photo", label: "Update Profile Photo", icon: Camera },
];

const STATUS_BADGE = {
  submitted: "bg-sky-400/15 text-sky-300 border-sky-400/30",
  under_review: "bg-amber-400/15 text-amber-200 border-amber-300/30",
  verification_required: "bg-orange-400/15 text-orange-200 border-orange-300/30",
  approved: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
  rejected: "bg-rose-500/15 text-rose-200 border-rose-400/30",
};

const STATUS_LABEL = {
  submitted: "Submitted",
  under_review: "Under Review",
  verification_required: "Verification Required",
  approved: "Approved",
  rejected: "Rejected",
};

export default function PersonalInfoChangesPage() {
  const { user, session } = useAuth();
  const activeUser = user || session?.user || null;
  const activeUserId = activeUser?.id || null;

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("screen") || "hub";
  const [screen, setScreen] = useState(
    SCREENS.some((s) => s.id === initialTab) ? initialTab : "hub"
  );

  const [profile, setProfile] = useState(null);
  const [requests, setRequests] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // 1. Legal Name
  const [legalNameInput, setLegalNameInput] = useState("");
  const [nameDocFile, setNameDocFile] = useState(null);

  // 2. Mobile Number + OTP
  const [mobileInput, setMobileInput] = useState("");
  const [mobileOtpSent, setMobileOtpSent] = useState(false);
  const [mobileOtpInput, setMobileOtpInput] = useState("");
  const [mobileVerifiedStep, setMobileVerifiedStep] = useState(false);

  // 3. Email Address
  const [newEmailInput, setNewEmailInput] = useState("");

  // 4. Date of Birth
  const [dobInput, setDobInput] = useState("");
  const [dobDocFile, setDobDocFile] = useState(null);

  // 5. Address
  const [stateName, setStateName] = useState("");
  const [districtName, setDistrictName] = useState("");
  const [cityVillage, setCityVillage] = useState("");
  const [pinCode, setPinCode] = useState("");

  // 6. Profile Photo
  const [photoFile, setPhotoFile] = useState(null);

  useEffect(() => {
    const paramTab = searchParams.get("screen");
    if (paramTab && SCREENS.some((s) => s.id === paramTab)) {
      setScreen(paramTab);
    }
  }, [searchParams]);

  function openScreen(id) {
    setErrorMsg("");
    setSuccessMsg("");
    setScreen(id);
    if (id === "hub") {
      setSearchParams({});
    } else {
      setSearchParams({ screen: id });
    }
  }

  async function refreshAll() {
    if (!activeUser) return;
    const [pData, reqRes, logRes] = await Promise.all([
      fetchUserIdentityProfile(activeUser),
      fetchMyChangeRequests(activeUserId),
      fetchIdentityAuditLogs(activeUserId, 20),
    ]);
    setProfile(pData);
    setRequests(reqRes.data || []);
    setAuditLogs(logRes.data || []);

    setLegalNameInput(pData.fullLegalName || "");
    setMobileInput(pData.mobileNumber || "");
    setDobInput(pData.dateOfBirth || "");
    setStateName(pData.stateName || "");
    setDistrictName(pData.districtName || "");
    setCityVillage(pData.cityVillage || "");
    setPinCode(pData.pinCode || "");
  }

  useEffect(() => {
    refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUserId]);

  const availableDistricts = useMemo(() => {
    if (!stateName) return [];
    return INDIAN_STATES_DISTRICTS[stateName] || [];
  }, [stateName]);

  // Handler 1: Legal Name Change Request
  async function handleSubmitNameChange(e) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const cleanName = legalNameInput.trim();
    if (cleanName.length < 3) {
      setErrorMsg("Enter a valid full legal name (at least 3 characters).");
      return;
    }

    const docCheck = validateSupportingDocFile(nameDocFile);
    if (!docCheck.valid) {
      setErrorMsg(docCheck.message);
      return;
    }

    setBusy(true);
    try {
      const uploaded = await uploadIdentityFile(activeUserId, "legal-name", nameDocFile);
      if (uploaded.error) {
        setErrorMsg(uploaded.error.message || "Document upload failed.");
        return;
      }

      const { data, error } = await createChangeRequest({
        fieldName: "full_legal_name",
        fieldLabel: "Legal Name",
        currentValue: profile?.fullLegalName || "",
        requestedValue: cleanName,
        supportingDocPath: uploaded.path,
        supportingDocName: nameDocFile.name,
        verificationStatus: "document_submitted",
      });

      if (error) {
        setErrorMsg(error.message || "Could not submit name change request.");
        return;
      }

      setNameDocFile(null);
      setSuccessMsg(
        `Legal Name change request ${data?.request_code || ""} submitted for admin approval.`
      );
      await refreshAll();
    } finally {
      setBusy(false);
    }
  }

  // Handler 2A: Send Mobile OTP
  async function handleSendMobileOtp() {
    setErrorMsg("");
    setSuccessMsg("");
    const cleanPhone = mobileInput.trim();
    if (!/^[+]?[0-9]{10,13}$/.test(cleanPhone)) {
      setErrorMsg("Enter a valid mobile number (10 digits or with country code).");
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg("Verification service is unavailable.");
      return;
    }

    const formattedPhone = cleanPhone.startsWith("+") ? cleanPhone : `+91${cleanPhone}`;
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ phone: formattedPhone });
      if (error) {
        setErrorMsg(error.message || "Could not send mobile verification OTP.");
        return;
      }
      setMobileOtpSent(true);
      setSuccessMsg(`Verification OTP sent to ${formattedPhone}.`);
    } finally {
      setBusy(false);
    }
  }

  // Handler 2B: Verify Mobile OTP
  async function handleVerifyMobileOtp(e) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const cleanPhone = mobileInput.trim();
    const formattedPhone = cleanPhone.startsWith("+") ? cleanPhone : `+91${cleanPhone}`;
    const token = mobileOtpInput.trim();

    if (!/^\d{6,8}$/.test(token)) {
      setErrorMsg("Enter the numeric OTP sent to your mobile number.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token,
        type: "phone_change",
      });
      if (error) {
        setErrorMsg(error.message || "Invalid or expired mobile OTP.");
        return;
      }
      setMobileVerifiedStep(true);
      setSuccessMsg("New mobile number verified! Now submit your change record.");
    } finally {
      setBusy(false);
    }
  }

  // Handler 2C: Submit Mobile Change Request
  async function handleSaveVerifiedMobile() {
    setErrorMsg("");
    setSuccessMsg("");
    if (!mobileVerifiedStep) {
      setErrorMsg("Please verify the new mobile number with OTP first.");
      return;
    }

    setBusy(true);
    try {
      const cleanPhone = mobileInput.trim();
      const formattedPhone = cleanPhone.startsWith("+") ? cleanPhone : `+91${cleanPhone}`;
      const { data, error } = await createChangeRequest({
        fieldName: "mobile_number",
        fieldLabel: "Mobile Number",
        currentValue: profile?.mobileNumber || "",
        requestedValue: formattedPhone,
        verificationStatus: "otp_verified",
      });
      if (error) {
        setErrorMsg(error.message || "Could not record mobile number change.");
        return;
      }
      setMobileOtpSent(false);
      setMobileOtpInput("");
      setMobileVerifiedStep(false);
      setSuccessMsg(
        `Verified mobile number request ${data?.request_code || ""} submitted.`
      );
      await refreshAll();
    } finally {
      setBusy(false);
    }
  }

  // Handler 3: Email Address Change (Supabase email-change verification)
  async function handleRequestEmailChange(e) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const cleanEmail = newEmailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Enter a valid new email address.");
      return;
    }

    if (cleanEmail === (profile?.email || "").toLowerCase()) {
      setErrorMsg("New email is already your current registered email.");
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg("Email service is unavailable.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ email: cleanEmail });
      if (error) {
        setErrorMsg(error.message || "Could not initiate email change.");
        return;
      }

      await createChangeRequest({
        fieldName: "email",
        fieldLabel: "Email Address",
        currentValue: profile?.email || "",
        requestedValue: cleanEmail,
        verificationStatus: "pending_email_confirmation",
      });

      setNewEmailInput("");
      setSuccessMsg(
        `Verification link sent to ${cleanEmail}. Your current verified email remains active until the new email is confirmed.`
      );
      await refreshAll();
    } finally {
      setBusy(false);
    }
  }

  // Handler 4: Date of Birth Change Request
  async function handleSubmitDobChange(e) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!dobInput) {
      setErrorMsg("Please select your Date of Birth.");
      return;
    }

    const docCheck = validateSupportingDocFile(dobDocFile);
    if (!docCheck.valid) {
      setErrorMsg(docCheck.message);
      return;
    }

    setBusy(true);
    try {
      const uploaded = await uploadIdentityFile(activeUserId, "dob-proof", dobDocFile);
      if (uploaded.error) {
        setErrorMsg(uploaded.error.message || "Supporting document upload failed.");
        return;
      }

      const { data, error } = await createChangeRequest({
        fieldName: "date_of_birth",
        fieldLabel: "Date of Birth",
        currentValue: profile?.dateOfBirth || "",
        requestedValue: dobInput,
        supportingDocPath: uploaded.path,
        supportingDocName: dobDocFile.name,
        verificationStatus: "document_submitted",
      });

      if (error) {
        setErrorMsg(error.message || "Could not submit Date of Birth request.");
        return;
      }

      setDobDocFile(null);
      setSuccessMsg(
        `Date of Birth correction request ${data?.request_code || ""} submitted for admin approval.`
      );
      await refreshAll();
    } finally {
      setBusy(false);
    }
  }

  // Handler 5: Address Update
  async function handleSubmitAddressUpdate(e) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!stateName.trim()) {
      setErrorMsg("Please select or enter your State.");
      return;
    }
    if (!districtName.trim()) {
      setErrorMsg("Please select or enter your District.");
      return;
    }

    const pinCheck = validateIndianPinCode(pinCode);
    if (!pinCheck.valid) {
      setErrorMsg(pinCheck.message);
      return;
    }

    const summaryAddress = [
      cityVillage.trim(),
      districtName.trim(),
      stateName.trim(),
      pinCheck.pin,
    ]
      .filter(Boolean)
      .join(", ");

    const currentSummary = [
      profile?.cityVillage,
      profile?.districtName,
      profile?.stateName,
      profile?.pinCode,
    ]
      .filter(Boolean)
      .join(", ");

    setBusy(true);
    try {
      const { data, error } = await createChangeRequest({
        fieldName: "address",
        fieldLabel: "Address",
        currentValue: currentSummary,
        requestedValue: summaryAddress,
        requestedPayload: {
          state_name: stateName.trim(),
          district_name: districtName.trim(),
          city_village: cityVillage.trim(),
          pin_code: pinCheck.pin,
        },
        verificationStatus: "validated",
      });

      if (error) {
        setErrorMsg(error.message || "Could not submit address update.");
        return;
      }

      setSuccessMsg(
        `Address update request ${data?.request_code || ""} submitted.`
      );
      await refreshAll();
    } finally {
      setBusy(false);
    }
  }

  // Handler 6: Profile Photo Upload
  async function handleSubmitProfilePhoto(e) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const check = validateProfilePhotoFile(photoFile);
    if (!check.valid) {
      setErrorMsg(check.message);
      return;
    }

    setBusy(true);
    try {
      const uploaded = await uploadIdentityFile(activeUserId, "profile-photos", photoFile);
      if (uploaded.error) {
        setErrorMsg(uploaded.error.message || "Photo upload failed.");
        return;
      }

      const { data, error } = await createChangeRequest({
        fieldName: "avatar_url",
        fieldLabel: "Profile Photo",
        currentValue: profile?.avatarUrl || "None",
        requestedValue: uploaded.path,
        supportingDocPath: uploaded.path,
        supportingDocName: photoFile.name,
        verificationStatus: "image_validated",
      });

      if (error) {
        setErrorMsg(error.message || "Could not submit profile photo update.");
        return;
      }

      setPhotoFile(null);
      setSuccessMsg(
        `Profile photo request ${data?.request_code || ""} uploaded and submitted.`
      );
      await refreshAll();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#040914] px-4 py-6 text-slate-100 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Back Nav */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/app/security"
            className="inline-flex items-center gap-2 rounded-xl border border-sky-400/25 bg-[#08152b]/90 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-400/50 hover:text-emerald-300"
          >
            <ArrowLeft size={15} />
            Security &amp; Account
          </Link>

          <Link
            to="/app/profile"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-bold text-slate-300 hover:text-white"
          >
            View Read-Only Profile
          </Link>
        </div>

        {/* Title Header */}
        <section className="rounded-3xl border border-sky-400/30 bg-gradient-to-br from-[#091c3a]/95 via-[#061328]/95 to-[#040a17]/95 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.65)] sm:p-7">
          <span className="inline-block rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-300">
            IDENTITY &amp; VERIFICATION
          </span>
          <h1 className="mt-2 text-2xl font-black text-white sm:text-3xl">
            Personal Information &amp; Changes
          </h1>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            Manage your personal details and verified identity.
          </p>

          {/* System-Controlled Notice */}
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#040d1d]/90 px-4 py-2.5 text-[11px] text-slate-300">
            <Lock size={14} className="shrink-0 text-emerald-300" />
            <span>
              Account ID (<span className="font-mono text-emerald-300">{profile?.accountId || "—"}</span>), Referral Code (<span className="font-mono text-sky-300">{profile?.referralCode || "—"}</span>), and Registration Date are system-controlled and cannot be modified.
            </span>
          </div>

          {/* Screen Switcher */}
          <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
            {SCREENS.map((s) => {
              const Icon = s.icon;
              const active = screen === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => openScreen(s.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    active
                      ? "bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950"
                      : "border border-white/10 bg-[#051022] text-slate-300 hover:border-sky-400/40"
                  }`}
                >
                  <Icon size={14} />
                  {s.label}
                </button>
              );
            })}
          </div>
        </section>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 p-3.5 text-xs font-semibold text-rose-200">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-3.5 text-xs font-bold text-emerald-200">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-300" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* HUB OF 6 OPTIONS */}
        {screen === "hub" && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                id: "name",
                title: "Change Legal Name",
                desc: "Submit corrected legal name with supporting ID proof for admin review.",
                current: profile?.fullLegalName || "Not set",
                icon: UserPen,
              },
              {
                id: "mobile",
                title: "Change Mobile Number",
                desc: "Verify your new mobile number via OTP before updating.",
                current: profile?.mobileNumber || "Not set",
                icon: Phone,
              },
              {
                id: "email",
                title: "Change Email Address",
                desc: "Confirm via email verification link. Verified email stays active until confirmed.",
                current: profile?.email || "Not set",
                icon: Mail,
              },
              {
                id: "dob",
                title: "Correct Date of Birth",
                desc: "Upload supporting proof and submit for administrator approval.",
                current: profile?.dateOfBirth || "Not set",
                icon: Calendar,
              },
              {
                id: "address",
                title: "Update Address",
                desc: "Update State, District, City/Village, and 6-digit PIN code.",
                current: profile?.stateName
                  ? `${profile.stateName}${profile.pinCode ? ` - ${profile.pinCode}` : ""}`
                  : "Not set",
                icon: MapPin,
              },
              {
                id: "photo",
                title: "Update Profile Photo",
                desc: "Upload a validated JPG, PNG, or WEBP profile picture.",
                current: profile?.avatarUrl ? "Uploaded" : "Default",
                icon: Camera,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.id}
                  className="flex flex-col justify-between rounded-2xl border border-sky-400/20 bg-[#07152c]/90 p-5 space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-300">
                      <Icon size={18} />
                    </div>
                    <h2 className="text-sm font-black text-white">{card.title}</h2>
                    <p className="text-xs leading-5 text-slate-400">{card.desc}</p>
                  </div>

                  <div className="space-y-2.5 border-t border-white/10 pt-3">
                    <p className="truncate text-[11px] text-slate-400">
                      Current: <span className="font-bold text-slate-200">{card.current}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => openScreen(card.id)}
                      className="w-full rounded-xl border border-emerald-400/35 bg-emerald-400/10 py-2 text-xs font-extrabold text-emerald-300 transition hover:bg-emerald-400/20"
                    >
                      Open {card.title} →
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* SCREEN 1: CHANGE LEGAL NAME */}
        {screen === "name" && (
          <form
            onSubmit={handleSubmitNameChange}
            className="max-w-xl rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-6 space-y-4"
          >
            <h2 className="text-xl font-black text-white">Change Legal Name</h2>
            <p className="text-xs text-slate-400">
              Current Legal Name:{" "}
              <span className="font-bold text-white">{profile?.fullLegalName || "Not set"}</span>
            </p>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-300">
                Corrected Full Legal Name
              </label>
              <input
                type="text"
                value={legalNameInput}
                onChange={(e) => setLegalNameInput(e.target.value)}
                placeholder="Enter full legal name as per official ID"
                className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 text-xs text-white outline-none focus:border-emerald-400"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-300">
                Supporting Identity Document (JPG, PNG, WEBP, PDF — max 5 MB)
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={(e) => setNameDocFile(e.target.files?.[0] || null)}
                className="w-full rounded-xl border border-white/15 bg-[#040d1d] p-2.5 text-xs text-slate-300"
                required
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-3 text-xs font-black text-slate-950 disabled:opacity-60"
            >
              {busy ? "Submitting Request..." : "Submit Legal Name Request"}
            </button>
          </form>
        )}

        {/* SCREEN 2: CHANGE MOBILE NUMBER */}
        {screen === "mobile" && (
          <div className="max-w-xl rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-6 space-y-4">
            <h2 className="text-xl font-black text-white">Change Mobile Number</h2>
            <p className="text-xs text-slate-400">
              Current Mobile:{" "}
              <span className="font-mono font-bold text-white">
                {profile?.mobileNumber || "Not set"}
              </span>
            </p>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-300">
                New Mobile Number
              </label>
              <input
                type="tel"
                value={mobileInput}
                onChange={(e) => setMobileInput(e.target.value)}
                placeholder="Enter 10-digit mobile number"
                className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 text-xs text-white outline-none focus:border-emerald-400"
              />
            </div>

            {!mobileVerifiedStep ? (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSendMobileOtp}
                  className="rounded-xl bg-amber-300 px-4 py-2.5 text-xs font-black text-slate-950 disabled:opacity-60"
                >
                  {busy ? "Sending OTP..." : "Send Verification OTP"}
                </button>

                {mobileOtpSent && (
                  <form onSubmit={handleVerifyMobileOtp} className="space-y-3 pt-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={mobileOtpInput}
                      onChange={(e) =>
                        setMobileOtpInput(e.target.value.replace(/\D/g, "").slice(0, 8))
                      }
                      placeholder="Enter mobile OTP"
                      className="w-full max-w-xs rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-2.5 font-mono text-xs text-white outline-none focus:border-emerald-400"
                      required
                    />
                    <div>
                      <button
                        type="submit"
                        disabled={busy}
                        className="rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-black text-slate-950 disabled:opacity-60"
                      >
                        Verify Mobile OTP
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveVerifiedMobile}
                className="rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-3 text-xs font-black text-slate-950 disabled:opacity-60"
              >
                {busy ? "Saving..." : "Submit Verified Mobile Number"}
              </button>
            )}
          </div>
        )}

        {/* SCREEN 3: CHANGE EMAIL ADDRESS */}
        {screen === "email" && (
          <form
            onSubmit={handleRequestEmailChange}
            className="max-w-xl rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-6 space-y-4"
          >
            <h2 className="text-xl font-black text-white">Change Email Address</h2>
            <p className="text-xs text-slate-400">
              Current Verified Email:{" "}
              <span className="font-mono font-bold text-emerald-300">
                {profile?.email || "Not set"}
              </span>
            </p>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-300">
                New Email Address
              </label>
              <input
                type="email"
                value={newEmailInput}
                onChange={(e) => setNewEmailInput(e.target.value)}
                placeholder="Enter new email address"
                className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 text-xs text-white outline-none focus:border-emerald-400"
                required
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-3 text-xs font-black text-slate-950 disabled:opacity-60"
            >
              {busy ? "Sending Confirmation..." : "Send Email Change Verification"}
            </button>
          </form>
        )}

        {/* SCREEN 4: CORRECT DATE OF BIRTH */}
        {screen === "dob" && (
          <form
            onSubmit={handleSubmitDobChange}
            className="max-w-xl rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-6 space-y-4"
          >
            <h2 className="text-xl font-black text-white">Correct Date of Birth</h2>
            <p className="text-xs text-slate-400">
              Current Date of Birth:{" "}
              <span className="font-bold text-white">{profile?.dateOfBirth || "Not set"}</span>
            </p>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-300">
                Corrected Date of Birth
              </label>
              <input
                type="date"
                value={dobInput}
                onChange={(e) => setDobInput(e.target.value)}
                className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-4 py-3 text-xs text-white outline-none focus:border-emerald-400"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-300">
                Supporting Proof Document (JPG, PNG, WEBP, PDF — max 5 MB)
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={(e) => setDobDocFile(e.target.files?.[0] || null)}
                className="w-full rounded-xl border border-white/15 bg-[#040d1d] p-2.5 text-xs text-slate-300"
                required
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-3 text-xs font-black text-slate-950 disabled:opacity-60"
            >
              {busy ? "Submitting Request..." : "Submit Date of Birth Request"}
            </button>
          </form>
        )}

        {/* SCREEN 5: UPDATE ADDRESS */}
        {screen === "address" && (
          <form
            onSubmit={handleSubmitAddressUpdate}
            className="max-w-xl rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-6 space-y-4"
          >
            <h2 className="text-xl font-black text-white">Update Address</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-300">State</label>
                <select
                  value={stateName}
                  onChange={(e) => {
                    setStateName(e.target.value);
                    setDistrictName("");
                  }}
                  className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-3.5 py-3 text-xs text-white outline-none focus:border-emerald-400"
                  required
                >
                  <option value="">Select State</option>
                  {Object.keys(INDIAN_STATES_DISTRICTS).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-300">District</label>
                {availableDistricts.length > 0 ? (
                  <select
                    value={districtName}
                    onChange={(e) => setDistrictName(e.target.value)}
                    className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-3.5 py-3 text-xs text-white outline-none focus:border-emerald-400"
                    required
                  >
                    <option value="">Select District</option>
                    {availableDistricts.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={districtName}
                    onChange={(e) => setDistrictName(e.target.value)}
                    placeholder="Enter District"
                    className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-3.5 py-3 text-xs text-white outline-none focus:border-emerald-400"
                    required
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-300">
                  City / Village (Optional)
                </label>
                <input
                  type="text"
                  value={cityVillage}
                  onChange={(e) => setCityVillage(e.target.value)}
                  placeholder="Enter City or Village"
                  className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-3.5 py-3 text-xs text-white outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-300">
                  PIN Code (6 Digits)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="e.g. 742101"
                  className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] px-3.5 py-3 font-mono text-xs text-white outline-none focus:border-emerald-400"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-3 text-xs font-black text-slate-950 disabled:opacity-60"
            >
              {busy ? "Saving Address..." : "Submit Address Update"}
            </button>
          </form>
        )}

        {/* SCREEN 6: UPDATE PROFILE PHOTO */}
        {screen === "photo" && (
          <form
            onSubmit={handleSubmitProfilePhoto}
            className="max-w-xl rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-6 space-y-4"
          >
            <h2 className="text-xl font-black text-white">Update Profile Photo</h2>
            <p className="text-xs text-slate-400">
              Accepted formats: JPG, PNG, WEBP. Maximum file size: 3 MB.
            </p>

            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-white/15 bg-[#040d1d] p-3 text-xs text-slate-300"
              required
            />

            <button
              type="submit"
              disabled={busy}
              className="rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-3 text-xs font-black text-slate-950 disabled:opacity-60"
            >
              {busy ? "Uploading Photo..." : "Upload & Submit Photo Request"}
            </button>
          </form>
        )}

        {/* CHANGE REQUEST TRACKING */}
        <section className="rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-5 sm:p-7 space-y-4">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-emerald-300" />
            <h2 className="text-lg font-black text-white">Change Request History</h2>
          </div>

          {requests.length === 0 ? (
            <p className="text-xs text-slate-400">
              No personal information change requests submitted yet.
            </p>
          ) : (
            <div className="space-y-3">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl border border-white/10 bg-[#040d1d] p-4 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-extrabold text-emerald-300">
                        {req.request_code}
                      </span>
                      <span className="mx-2 text-slate-600">•</span>
                      <span className="font-bold text-white">{req.field_label}</span>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                        STATUS_BADGE[req.status] || STATUS_BADGE.submitted
                      }`}
                    >
                      {STATUS_LABEL[req.status] || req.status}
                    </span>
                  </div>

                  <p className="text-slate-300">
                    Requested Value: <span className="font-bold text-white">{req.requested_value}</span>
                  </p>

                  <div className="flex flex-wrap gap-4 text-[11px] text-slate-400">
                    <span>Submitted: {new Date(req.created_at).toLocaleString()}</span>
                    {req.completed_at && (
                      <span>Completed: {new Date(req.completed_at).toLocaleString()}</span>
                    )}
                  </div>

                  {req.admin_note && (
                    <p className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-[11px] text-amber-200">
                      Admin Response: {req.admin_note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* AUDIT HISTORY */}
        <section className="rounded-3xl border border-white/10 bg-[#07152c]/90 p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <History size={17} className="text-sky-300" />
            <h2 className="text-sm font-extrabold text-white">Identity Audit Log</h2>
          </div>

          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-400">No audit entries recorded yet.</p>
          ) : (
            <div className="divide-y divide-white/10">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                >
                  <span className="font-semibold text-slate-200">{log.summary}</span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
