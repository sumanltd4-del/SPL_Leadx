
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Megaphone,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  RefreshCw,
  Upload,
  Image as ImageIcon,
  Link as LinkIcon,
  Trash,
  Copy,
  CheckCircle2,
  UsersRound,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { campaignDateInput, campaignInputToIso, campaignPublishError } from "../lib/campaignAvailability.js";

import CampaignAudience from "../components/admin/CampaignAudience.jsx";

const BUCKET_NAME = "campaign-assets";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const emptyForm = {
  title: "",
  campaign_code: "",
  provider: "",
  category: "",
  logo_url: "",
  banner_url: "",
  short_description: "",
  full_description: "",
  reward_amount: "0",
  reward_type: "fixed",
  external_link: "",
  terms_conditions: "",
  eligibility: "",
  rejection_rules: "",
  start_date: "",
  end_date: "",
  status: "draft",
  visibility: "all",
  featured: false,
  top_offer: false,
  is_new: false,
  max_total_submissions: "",
  max_partner_submissions: "",
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#101827] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-yellow-400/50";

const labelClass = "mb-2 block text-xs font-semibold text-slate-400";

function cleanText(value) {
  return String(value ?? "").trim() || null;
}

function normalizeCampaign(campaign) {
  return {
    ...emptyForm,
    ...campaign,
    title: String(campaign.title ?? ""),
    campaign_code: String(campaign.campaign_code ?? ""),
    provider: String(campaign.provider ?? ""),
    category: String(campaign.category ?? ""),
    logo_url: String(campaign.logo_url ?? ""),
    banner_url: String(campaign.banner_url ?? ""),
    short_description: String(campaign.short_description ?? ""),
    full_description: String(campaign.full_description ?? ""),
    reward_amount: String(campaign.reward_amount ?? 0),
    reward_type: String(campaign.reward_type ?? "fixed"),
    external_link: String(campaign.external_link ?? ""),
    terms_conditions: String(campaign.terms_conditions ?? ""),
    eligibility: String(campaign.eligibility ?? ""),
    rejection_rules: String(campaign.rejection_rules ?? ""),
    start_date: campaignDateInput(campaign.start_date),
    end_date: campaignDateInput(campaign.end_date),
    status: String(campaign.status ?? "draft"),
    visibility: String(campaign.visibility ?? "all"),
    featured: Boolean(campaign.featured),
    top_offer: Boolean(campaign.top_offer),
    is_new: Boolean(campaign.is_new),
    max_total_submissions:
      campaign.max_total_submissions == null
        ? ""
        : String(campaign.max_total_submissions),
    max_partner_submissions:
      campaign.max_partner_submissions == null
        ? ""
        : String(campaign.max_partner_submissions),
  };
}

function withTimeout(promise, milliseconds = 20000) {
  let timeoutId;

  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(
        new Error(
          "Request timed out. Please check your internet connection and try again."
        )
      );
    }, milliseconds);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timeoutId);
  });
}

export default function CampaignsPage() {
  const [audience, setAudience] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [generatedTaskCode, setGeneratedTaskCode] = useState("");
  const [copiedTaskCode, setCopiedTaskCode] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({ ...emptyForm });

  const [uploading, setUploading] = useState({
    logo_url: false,
    banner_url: false,
  });

  const loadCampaigns = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase configuration is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await withTimeout(
        supabase
          .from("campaigns")
          .select("*")
          .order("created_at", { ascending: false })
      );

      if (fetchError) throw fetchError;

      setCampaigns(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Campaign loading error:", err);
      setError(err?.message || "Unable to load campaigns.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, []);

  const updateField = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openCreate = () => {
    setEditingId(null);
    setGeneratedTaskCode("");
    setCopiedTaskCode(false);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setUploading({ logo_url: false, banner_url: false });
    setModalOpen(true);
  };

  const openEdit = (campaign) => {
    setEditingId(campaign.id);
    setGeneratedTaskCode(campaign.task_code || "");
    setCopiedTaskCode(false);
    setForm(normalizeCampaign(campaign));
    setError("");
    setSuccess("");
    setUploading({ logo_url: false, banner_url: false });
    setModalOpen(true);
  };

  const copyTaskCode = async (code) => {
    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);
      setCopiedTaskCode(true);
      setTimeout(() => setCopiedTaskCode(false), 1800);
    } catch {
      setError("Unable to copy Task ID. Please copy it manually.");
    }
  };

  // Upload logo or banner to Supabase Storage.
  const uploadImage = async (field, file) => {
    if (!file) return;

    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase configuration is missing.");
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WebP images are allowed.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image size must be 5 MB or less.");
      return;
    }

    setError("");
    setSuccess("");

    setUploading((previous) => ({
      ...previous,
      [field]: true,
    }));

    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";

      const uniqueId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const filePath = `campaigns/${field}/${uniqueId}.${extension}`;

      const { data, error: uploadError } = await withTimeout(
        supabase.storage.from(BUCKET_NAME).upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        }),
        60000
      );

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(data.path);

      if (!publicData?.publicUrl) {
        throw new Error("Unable to generate public image URL.");
      }

      updateField(field, publicData.publicUrl);

      setSuccess(
        field === "logo_url"
          ? "Logo uploaded successfully. Save the campaign to apply it."
          : "Banner uploaded successfully. Save the campaign to apply it."
      );
    } catch (err) {
      console.error("Campaign image upload error:", err);
      setError(
        err?.message ||
          "Image upload failed. Please check Storage permissions."
      );
    } finally {
      setUploading((previous) => ({
        ...previous,
        [field]: false,
      }));
    }
  };

  const saveCampaign = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (uploading.logo_url || uploading.banner_url) {
      setError("Please wait until image upload finishes.");
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase configuration is missing.");
      return;
    }

    const campaignTitle = String(form.title ?? "").trim();

    if (!campaignTitle) {
      setError("Campaign title is required.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        title: campaignTitle,
        campaign_code: cleanText(form.campaign_code),
        provider: cleanText(form.provider),
        category: cleanText(form.category),
        logo_url: cleanText(form.logo_url),
        banner_url: cleanText(form.banner_url),
        short_description: cleanText(form.short_description),
        full_description: cleanText(form.full_description),
        reward_amount: form.reward_amount === "" ? 0 : Number(form.reward_amount),
        reward_type: cleanText(form.reward_type) || "fixed",
        external_link: cleanText(form.external_link),
        terms_conditions: cleanText(form.terms_conditions),
        eligibility: cleanText(form.eligibility),
        rejection_rules: cleanText(form.rejection_rules),
        start_date: campaignInputToIso(form.start_date),
        end_date: campaignInputToIso(form.end_date),
        status: cleanText(form.status) || "draft",
        visibility: cleanText(form.visibility) || "all",
        featured: Boolean(form.featured),
        top_offer: Boolean(form.top_offer),
        is_new: Boolean(form.is_new),
        max_total_submissions:
          form.max_total_submissions === ""
            ? null
            : Number(form.max_total_submissions),
        max_partner_submissions:
          form.max_partner_submissions === ""
            ? null
            : Number(form.max_partner_submissions),
        updated_at: new Date().toISOString(),
      };

      // IMPORTANT:
      // task_code is intentionally NOT included in this payload.
      // Supabase database trigger generates it automatically.

      if (
        payload.max_total_submissions !== null &&
        (!Number.isInteger(payload.max_total_submissions) ||
          payload.max_total_submissions < 0)
      ) {
        throw new Error(
          "Maximum total submissions must be a valid non-negative whole number."
        );
      }

      if (
        payload.max_partner_submissions !== null &&
        (!Number.isInteger(payload.max_partner_submissions) ||
          payload.max_partner_submissions < 0)
      ) {
        throw new Error(
          "Maximum per-partner submissions must be a valid non-negative whole number."
        );
      }

      if (
        payload.reward_amount < 0 ||
        !Number.isFinite(payload.reward_amount)
      ) {
        throw new Error("Please enter a valid reward amount.");
      }

      const publishError=campaignPublishError(payload);
      if(publishError)throw new Error(publishError);

      let request;

      if (editingId) {
        request = supabase
          .from("campaigns")
          .update(payload)
          .eq("id", editingId)
          .select("*")
          .single();
      } else {
        request = supabase
          .from("campaigns")
          .insert(payload)
          .select("*")
          .single();
      }

      const { data, error: saveError } = await withTimeout(request);

      if (saveError) throw saveError;

      if (!data) {
        throw new Error(
          "No campaign was returned. Check your admin permissions."
        );
      }

      // Read the Task ID generated by the database trigger.
      setGeneratedTaskCode(data.task_code || "");

      setSuccess(
        editingId
          ? `Campaign updated successfully! Task ID: ${
              data.task_code || "Not returned"
            }`
          : `Campaign created successfully! Task ID: ${
              data.task_code || "Not returned"
            }`
      );

      setModalOpen(false);
      setEditingId(null);
      setForm({ ...emptyForm });

      await loadCampaigns();
    } catch (err) {
      console.error("Campaign save error:", err);
      setError(
        err?.message || "Something went wrong while saving the campaign."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteCampaign = async (campaign) => {
    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase configuration is missing.");
      return;
    }

    if (
      !window.confirm(
        `Delete "${campaign.title || "this campaign"}" permanently?`
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const { data, error: deleteError } = await withTimeout(
        supabase
          .from("campaigns")
          .delete()
          .eq("id", campaign.id)
          .select("id")
      );

      if (deleteError) throw deleteError;

      if (!data || data.length === 0) {
        throw new Error(
          "Campaign was not deleted. Check your admin permissions."
        );
      }

      setSuccess("Campaign deleted successfully.");
      await loadCampaigns();
    } catch (err) {
      console.error("Campaign delete error:", err);
      setError(err?.message || "Unable to delete campaign.");
    }
  };

  const changeStatus = async (campaign, status) => {
    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase configuration is missing.");
      return;
    }

    setError("");
    setSuccess("");

    try {
      const publishError=campaignPublishError({...campaign,status});
      if(publishError)throw new Error(publishError);
      const { data, error: updateError } = await withTimeout(
        supabase
          .from("campaigns")
          .update({
            status,
            updated_at: new Date().toISOString(),
          })
          .eq("id", campaign.id)
          .select("id, status")
          .single()
      );

      if (updateError) throw updateError;

      if (!data) {
        throw new Error("Campaign status was not updated.");
      }

      setSuccess("Campaign status updated.");
      await loadCampaigns();
    } catch (err) {
      console.error("Campaign status error:", err);
      setError(err?.message || "Unable to update campaign status.");
    }
  };

  const filteredCampaigns = campaigns.filter((campaign) => {
    const term = search.toLowerCase().trim();

    const title = String(campaign.title ?? "").toLowerCase();
    const provider = String(campaign.provider ?? "").toLowerCase();
    const code = String(campaign.campaign_code ?? "").toLowerCase();
    const taskCode = String(campaign.task_code ?? "").toLowerCase();

    const matchesSearch =
      title.includes(term) ||
      provider.includes(term) ||
      code.includes(term) ||
      taskCode.includes(term);

    return (
      matchesSearch &&
      (filter === "all" || campaign.status === filter)
    );
  });

  const statusStyle = {
    live: "bg-green-400/10 text-green-300 border-green-400/20",
    draft: "bg-slate-400/10 text-slate-300 border-slate-400/20",
    paused: "bg-yellow-400/10 text-yellow-300 border-yellow-400/20",
    completed: "bg-blue-400/10 text-blue-300 border-blue-400/20",
  };

  const renderImageUploader = (field, title, description) => {
    const imageUrl = form[field] || "";
    const isUploading = uploading[field];

    return (
      <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-white">{title}</p>
            <p className="mt-1 text-[11px] text-slate-500">
              {description}
            </p>
          </div>
          <ImageIcon size={20} className="text-yellow-300" />
        </div>

        {imageUrl ? (
          <div
            className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#101827] ${
              field === "banner_url" ? "aspect-[16/6]" : "h-32 w-32"
            }`}
          >
            <img
              src={imageUrl}
              alt={title}
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.opacity = "0.25";
              }}
            />

            <button
              type="button"
              onClick={() => updateField(field, "")}
              disabled={isUploading || saving}
              className="absolute right-2 top-2 rounded-lg border border-red-400/30 bg-black/75 p-2 text-red-300 hover:bg-red-500/20 disabled:opacity-50"
              title="Remove image"
            >
              <Trash size={15} />
            </button>
          </div>
        ) : (
          <div
            className={`flex items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#101827] text-slate-600 ${
              field === "banner_url"
                ? "aspect-[16/6] w-full"
                : "h-32 w-32"
            }`}
          >
            <div className="text-center">
              <ImageIcon size={26} className="mx-auto" />
              <p className="mt-2 text-[10px]">No image selected</p>
            </div>
          </div>
        )}

        <label
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-yellow-400/25 bg-yellow-400/10 px-4 py-3 text-xs font-bold text-yellow-300 transition hover:bg-yellow-400/15 ${
            isUploading || saving ? "pointer-events-none opacity-50" : ""
          }`}
        >
          {isUploading ? (
            <>
              <LoaderCircle size={16} className="animate-spin" />
              Uploading image...
            </>
          ) : (
            <>
              <Upload size={16} />
              {imageUrl ? "Replace Image" : "Upload From Gallery"}
            </>
          )}

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={isUploading || saving}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) uploadImage(field, file);
              event.target.value = "";
            }}
          />
        </label>

        <div>
          <label className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-400">
            <LinkIcon size={13} />
            Or paste image URL
          </label>

          <input
            type="url"
            value={imageUrl}
            onChange={(event) => updateField(field, event.target.value)}
            className={inputClass}
            placeholder="https://example.com/image.png"
            disabled={isUploading}
          />
        </div>

        <p className="text-[10px] leading-5 text-slate-600">
          JPG, PNG or WebP • Maximum 5 MB
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-6 text-white">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-black">Campaign Management</h1>
          <p className="mt-1 text-sm text-slate-400">
            Create, edit and manage SPL LEADX offers.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-5 py-3 text-sm font-extrabold text-black"
        >
          <Plus size={18} />
          New Campaign
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-400/20 bg-green-400/10 p-4 text-sm text-green-300">
          {success}
        </div>
      )}

      {/* Generated Task ID */}
      {generatedTaskCode && (
        <div className="flex flex-col gap-3 rounded-2xl border border-yellow-400/20 bg-yellow-400/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400">
              Latest Generated Task ID
            </p>
            <p className="mt-1 break-all font-mono text-sm font-bold text-yellow-300">
              {generatedTaskCode}
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyTaskCode(generatedTaskCode)}
            className="flex items-center justify-center gap-2 rounded-xl border border-yellow-400/20 px-4 py-2 text-xs font-bold text-yellow-300"
          >
            {copiedTaskCode ? (
              <CheckCircle2 size={15} />
            ) : (
              <Copy size={15} />
            )}
            {copiedTaskCode ? "Copied" : "Copy Task ID"}
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Total", campaigns.length],
          ["Live", campaigns.filter((c) => c.status === "live").length],
          ["Draft", campaigns.filter((c) => c.status === "draft").length],
          ["Paused", campaigns.filter((c) => c.status === "paused").length],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
          >
            <p className="text-xs text-slate-400">{label} Campaigns</p>
            <p className="mt-2 text-2xl font-black">{value}</p>
          </div>
        ))}
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaigns or Task ID..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className={inputClass + " sm:w-48"}
        >
          <option value="all">All Statuses</option>
          <option value="live">Live</option>
          <option value="draft">Draft</option>
          <option value="paused">Paused</option>
          <option value="completed">Completed</option>
        </select>

        <button
          onClick={loadCampaigns}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-slate-300 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Campaign List */}
      {loading ? (
        <div className="flex min-h-52 items-center justify-center text-slate-400">
          <LoaderCircle className="mr-2 animate-spin" />
          Loading campaigns...
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 p-6 text-center">
          <Megaphone size={34} className="text-slate-500" />
          <h3 className="mt-4 font-bold">No campaigns found</h3>
          <p className="mt-2 text-sm text-slate-500">
            Create your first campaign to get started.
          </p>
          <button
            onClick={openCreate}
            className="mt-5 rounded-xl bg-yellow-400 px-5 py-3 text-sm font-bold text-black"
          >
            Create Campaign
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCampaigns.map((campaign) => (
            <div
              key={campaign.id}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5">
                    {campaign.logo_url ? (
                      <img
                        src={campaign.logo_url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Megaphone className="text-yellow-300" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate font-bold">
                      {campaign.title || "Untitled Campaign"}
                    </h3>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {campaign.provider || "No provider"} •{" "}
                      {campaign.campaign_code || "No campaign reference"}
                    </p>

                    <p className="mt-1 break-all font-mono text-[11px] text-yellow-300">
                      {campaign.task_code || "Task ID not generated"}
                    </p>

                    <p className="mt-1 text-sm font-bold text-yellow-300">
                      {campaign.reward_type === "variable" ? "Variable reward" : "₹" + Number(campaign.reward_amount || 0).toFixed(2) + " fixed reward"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase ${
                      statusStyle[campaign.status] || statusStyle.draft
                    }`}
                  >
                    {campaign.status || "draft"}
                  </span>

                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">{campaign.visibility === "selected" ? "Selected partners" : "All partners"}</span>
                  <button type="button" onClick={() => setAudience(campaign)} className="inline-flex items-center gap-2 rounded-lg border border-yellow-400/30 px-3 py-2 text-xs font-bold text-yellow-300 hover:bg-yellow-400/10"><UsersRound size={15}/> Manage audience</button>
                  <select
                    value={campaign.status || "draft"}
                    onChange={(e) =>
                      changeStatus(campaign, e.target.value)
                    }
                    className="rounded-lg border border-white/10 bg-[#101827] px-2 py-2 text-xs text-white"
                  >
                    <option value="draft">Draft</option>
                    <option value="live">Live</option>
                    <option value="paused">Paused</option>
                    <option value="completed">Completed</option>
                  </select>

                  <button
                    onClick={() => openEdit(campaign)}
                    className="rounded-lg border border-white/10 p-2 text-slate-300 hover:text-yellow-300"
                    aria-label="Edit campaign"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    onClick={() => deleteCampaign(campaign)}
                    className="rounded-lg border border-white/10 p-2 text-slate-300 hover:text-red-400"
                    aria-label="Delete campaign"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {campaign.short_description && (
                <p className="mt-4 text-sm leading-6 text-slate-400">
                  {campaign.short_description}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-semibold">
                {campaign.featured && (
                  <span className="rounded-full bg-yellow-400/10 px-3 py-1 text-yellow-300">
                    Featured
                  </span>
                )}
                {campaign.top_offer && (
                  <span className="rounded-full bg-blue-400/10 px-3 py-1 text-blue-300">
                    Top Offer
                  </span>
                )}
                {campaign.is_new && (
                  <span className="rounded-full bg-green-400/10 px-3 py-1 text-green-300">
                    New
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/80 p-3 backdrop-blur-sm sm:p-6">
          <div className="mx-auto my-4 max-w-3xl rounded-3xl border border-white/10 bg-[#0b1220] p-5 shadow-2xl sm:p-7">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black">
                  {editingId ? "Edit Campaign" : "Create Campaign"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Campaign details and publishing settings
                </p>
              </div>

              <button
                onClick={() => {
                  if (
                    !saving &&
                    !uploading.logo_url &&
                    !uploading.banner_url
                  ) {
                    setModalOpen(false);
                  }
                }}
                disabled={
                  saving || uploading.logo_url || uploading.banner_url
                }
                className="rounded-xl border border-white/10 p-2 text-slate-400 disabled:opacity-50"
                aria-label="Close campaign form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveCampaign} className="space-y-5">
              {/* Automatic Task ID */}
              <section className="rounded-2xl border border-yellow-400/20 bg-yellow-400/[0.05] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-yellow-300">
                      Automatic Task ID
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Generated automatically by the database after saving.
                    </p>
                  </div>
                  <CheckCircle2 size={20} className="text-yellow-300" />
                </div>

                <p className="mt-3 break-all font-mono text-sm font-bold text-white">
                  {generatedTaskCode ||
                    (editingId
                      ? "Loading existing Task ID..."
                      : "Will be generated automatically")}
                </p>
              </section>

              {/* 1. Basic Details */}
              <section className="space-y-4">
                <h3 className="text-sm font-bold text-yellow-300">
                  1. Basic Details
                </h3>

                <div>
                  <label className={labelClass}>Campaign Title *</label>
                  <input
                    required
                    value={form.title ?? ""}
                    onChange={(e) => updateField("title", e.target.value)}
                    className={inputClass}
                    placeholder="Savings Account Opening"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Campaign Reference (Optional)
                    </label>
                    <input
                      value={form.campaign_code ?? ""}
                      onChange={(e) =>
                        updateField("campaign_code", e.target.value)
                      }
                      className={inputClass}
                      placeholder="Optional internal reference"
                    />
                    <p className="mt-1 text-[10px] text-slate-500">
                      This is not the automatic Task ID.
                    </p>
                  </div>

                  <div>
                    <label className={labelClass}>Provider / Brand</label>
                    <input
                      value={form.provider ?? ""}
                      onChange={(e) =>
                        updateField("provider", e.target.value)
                      }
                      className={inputClass}
                      placeholder="Partner name"
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Category</label>
                  <input
                    value={form.category ?? ""}
                    onChange={(e) =>
                      updateField("category", e.target.value)
                    }
                    className={inputClass}
                    placeholder="Banking, Credit Card, Finance..."
                  />
                </div>

                {renderImageUploader(
                  "logo_url",
                  "Campaign Logo",
                  "Square image recommended • Used on offer cards"
                )}

                {renderImageUploader(
                  "banner_url",
                  "Campaign Banner",
                  "Wide image recommended • Used on campaign details"
                )}
              </section>

              {/* 2. Campaign Details */}
              <section className="space-y-4 border-t border-white/10 pt-5">
                <h3 className="text-sm font-bold text-yellow-300">
                  2. Campaign Details
                </h3>

                <div>
                  <label className={labelClass}>Short Description</label>
                  <textarea
                    rows={2}
                    value={form.short_description ?? ""}
                    onChange={(e) =>
                      updateField("short_description", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Full Description</label>
                  <textarea
                    rows={4}
                    value={form.full_description ?? ""}
                    onChange={(e) =>
                      updateField("full_description", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    External / Affiliate Link
                  </label>
                  <input
                    type="url"
                    value={form.external_link ?? ""}
                    onChange={(e) =>
                      updateField("external_link", e.target.value)
                    }
                    className={inputClass}
                    placeholder="https://..."
                  />
                </div>
              </section>

              {/* 3. Reward Settings */}
              <section className="space-y-4 border-t border-white/10 pt-5">
                <h3 className="text-sm font-bold text-yellow-300">
                  3. Reward Settings
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Reward Amount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.reward_amount ?? "0"}
                      onChange={(e) =>
                        updateField("reward_amount", e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Reward Type</label>
                    <select
                      value={form.reward_type ?? "fixed"}
                      onChange={(e) =>
                        updateField("reward_type", e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="fixed">Fixed</option>
                      <option value="variable">Variable</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* 4. Eligibility & Terms */}
              <section className="space-y-4 border-t border-white/10 pt-5">
                <h3 className="text-sm font-bold text-yellow-300">
                  4. Eligibility & Terms
                </h3>

                <div>
                  <label className={labelClass}>Eligibility</label>
                  <textarea
                    rows={3}
                    value={form.eligibility ?? ""}
                    onChange={(e) =>
                      updateField("eligibility", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Terms & Conditions</label>
                  <textarea
                    rows={3}
                    value={form.terms_conditions ?? ""}
                    onChange={(e) =>
                      updateField("terms_conditions", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Rejection Rules</label>
                  <textarea
                    rows={3}
                    value={form.rejection_rules ?? ""}
                    onChange={(e) =>
                      updateField("rejection_rules", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>
              </section>

              {/* 5. Availability & Publishing */}
              <section className="space-y-4 border-t border-white/10 pt-5">
                <h3 className="text-sm font-bold text-yellow-300">
                  5. Availability & Publishing
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Start Date (IST)</label>
                    <input
                      type="datetime-local"
                      value={form.start_date ?? ""}
                      onChange={(e) =>
                        updateField("start_date", e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>End Date (IST)</label>
                    <input
                      type="datetime-local"
                      value={form.end_date ?? ""}
                      onChange={(e) =>
                        updateField("end_date", e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Status</label>
                    <select
                      value={form.status ?? "draft"}
                      onChange={(e) =>
                        updateField("status", e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="draft">Draft</option>
                      <option value="live">Live</option>
                      <option value="paused">Paused</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Visibility</label>
                    <select
                      value={form.visibility ?? "all"}
                      onChange={(e) =>
                        updateField("visibility", e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="all">All Partners</option>
                      <option value="selected">Selected Partners</option>
                    </select>
                    {form.visibility === "selected" && <p className="mt-2 text-xs text-amber-300">Only individually granted partners can see and submit this campaign. Save first, then use Manage audience. An empty audience sees nothing.</p>}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Maximum Total Submissions
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.max_total_submissions ?? ""}
                      onChange={(e) =>
                        updateField("max_total_submissions", e.target.value)
                      }
                      className={inputClass}
                      placeholder="Blank = unlimited; 0 = closed"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Maximum Per Partner
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.max_partner_submissions ?? ""}
                      onChange={(e) =>
                        updateField("max_partner_submissions", e.target.value)
                      }
                      className={inputClass}
                      placeholder="Unlimited"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    ["featured", "Featured Campaign"],
                    ["top_offer", "Top Offer"],
                    ["is_new", "New Badge"],
                  ].map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-300"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(form[key])}
                        onChange={(e) =>
                          updateField(key, e.target.checked)
                        }
                        className="accent-yellow-400"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </section>

              {error && (
                <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">
                  {error}
                </div>
              )}

              {/* Form Actions */}
              <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={
                    saving || uploading.logo_url || uploading.banner_url
                  }
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    saving || uploading.logo_url || uploading.banner_url
                  }
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 px-6 py-3 text-sm font-extrabold text-black disabled:opacity-50"
                >
                  {saving || uploading.logo_url || uploading.banner_url ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : null}

                  {uploading.logo_url || uploading.banner_url
                    ? "Uploading Image..."
                    : saving
                      ? "Saving..."
                      : editingId
                        ? "Update Campaign"
                        : "Create Campaign"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {audience && <CampaignAudience key={audience.id} campaign={audience} onClose={() => setAudience(null)} />}
    </div>
  );
}
