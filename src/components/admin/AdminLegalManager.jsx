import { useEffect, useState } from "react";
import {
  FileText,
  Save,
  UploadCloud,
  Eye,
  Code2,
  Search,
  Download,
  ShieldCheck,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";
import { POLICIES_DATA } from "../../data/policiesData";

export default function AdminLegalManager() {
  const [policies, setPolicies] = useState([]);
  const [acceptances, setAcceptances] = useState([]);
  const [searchAcceptance, setSearchAcceptance] = useState("");
  const [selectedSlug, setSelectedSlug] = useState("terms");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [version, setVersion] = useState("1.0.0");
  const [effectiveDate, setEffectiveDate] = useState("2026-12-05");
  const [lastUpdated, setLastUpdated] = useState("2026-12-05");
  const [isPublished, setIsPublished] = useState(true);
  const [contentJson, setContentJson] = useState("");

  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const dbMatch = policies.find((p) => p.policy_slug === selectedSlug);
    const localMatch =
      POLICIES_DATA.find((p) => p.slug === selectedSlug) || POLICIES_DATA[0];

    if (dbMatch) {
      setTitle(dbMatch.title || localMatch.title);
      setDescription(dbMatch.description || localMatch.cardDescription);
      setVersion(dbMatch.version || "1.0.0");
      setEffectiveDate(
        dbMatch.effective_date ? String(dbMatch.effective_date).slice(0, 10) : "2026-12-05"
      );
      setLastUpdated(
        dbMatch.last_updated ? String(dbMatch.last_updated).slice(0, 10) : "2026-12-05"
      );
      setIsPublished(Boolean(dbMatch.is_published));
      setContentJson(
        JSON.stringify(
          Array.isArray(dbMatch.content) && dbMatch.content.length > 0
            ? dbMatch.content
            : localMatch.sections,
          null,
          2
        )
      );
    } else {
      setTitle(localMatch.title);
      setDescription(localMatch.cardDescription);
      setVersion("1.0.0");
      setEffectiveDate("2026-12-05");
      setLastUpdated("2026-12-05");
      setIsPublished(true);
      setContentJson(JSON.stringify(localMatch.sections, null, 2));
    }
  }, [selectedSlug, policies]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    (async () => {
      try {
        const { data: polRows } = await supabase
          .from("legal_policies")
          .select("*")
          .order("updated_at", { ascending: false });

        if (Array.isArray(polRows) && polRows.length > 0) {
          setPolicies(polRows);
        }

        const { data: accRows } = await supabase
          .from("user_policy_acceptances")
          .select("*")
          .order("accepted_at", { ascending: false })
          .limit(300);

        if (Array.isArray(accRows)) {
          setAcceptances(accRows);
        }
      } catch {
        // Keep UI usable even if tables are not yet created
      }
    })();
  }, []);

  async function handlePersistPolicy(publishState) {
    setErrorMsg("");
    setStatusMsg("");

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg("Supabase is not configured.");
      return;
    }

    let parsedSections;
    try {
      parsedSections = JSON.parse(contentJson);
      if (!Array.isArray(parsedSections)) {
        setErrorMsg("Policy content must be a JSON array of sections.");
        return;
      }
    } catch {
      setErrorMsg("Invalid JSON format in policy sections.");
      return;
    }

    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const payload = {
        policy_slug: selectedSlug,
        title: title.trim(),
        description: description.trim(),
        content: parsedSections,
        version: version.trim() || "1.0.0",
        effective_date: effectiveDate,
        last_updated: lastUpdated,
        is_published: Boolean(publishState),
        updated_at: nowIso,
      };

      const { data, error } = await supabase
        .from("legal_policies")
        .upsert(payload, { onConflict: "policy_slug" })
        .select()
        .single();

      if (error) {
        setErrorMsg(error.message || "Could not save policy.");
        return;
      }

      setIsPublished(Boolean(publishState));
      setPolicies((prev) => {
        const withoutCurrent = prev.filter((item) => item.policy_slug !== selectedSlug);
        return data ? [data, ...withoutCurrent] : withoutCurrent;
      });
      setStatusMsg(
        publishState
          ? `Published "${payload.title}" (v${payload.version}).`
          : `Saved draft for "${payload.title}" (v${payload.version}).`
      );
    } catch (err) {
      setErrorMsg(err?.message || "Failed to save policy.");
    } finally {
      setSaving(false);
    }
  }

  const filteredAcceptances = acceptances.filter((row) => {
    const q = searchAcceptance.trim().toLowerCase();
    if (!q) return true;
    return (
      String(row.user_id || "").toLowerCase().includes(q) ||
      String(row.policy_slug || "").toLowerCase().includes(q) ||
      String(row.policy_version || "").toLowerCase().includes(q) ||
      String(row.acceptance_type || "").toLowerCase().includes(q)
    );
  });

  function exportAcceptancesCsv() {
    const header =
      "id,user_id,policy_slug,policy_version,acceptance_type,accepted_at";
    const rowsCsv = filteredAcceptances.map((r) =>
      [
        r.id,
        r.user_id,
        r.policy_slug,
        r.policy_version,
        r.acceptance_type,
        r.accepted_at,
      ]
        .map((val) => `"${String(val ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );

    const blob = new Blob([[header, ...rowsCsv].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "spl_leadx_policy_acceptances.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  let parsedPreviewSections = [];
  try {
    const tmp = JSON.parse(contentJson);
    if (Array.isArray(tmp)) parsedPreviewSections = tmp;
  } catch {
    parsedPreviewSections = [];
  }

  return (
    <div className="space-y-6 rounded-3xl border border-sky-400/25 bg-[#07152c]/95 p-5 text-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.5)] sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-400/10 text-emerald-300">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">
              Admin Legal &amp; Policies Manager
            </h2>
            <p className="text-xs text-slate-400">
              Create, edit, version, publish/unpublish policies, and inspect user acceptances.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPreviewMode((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-3.5 py-2 text-xs font-bold text-cyan-200 transition hover:bg-cyan-400/20"
        >
          {previewMode ? <Code2 size={15} /> : <Eye size={15} />}
          {previewMode ? "Edit JSON" : "Preview Policy"}
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-xs font-semibold text-emerald-200">
          {statusMsg}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 p-3.5 text-xs font-semibold text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Policy Selector & Metadata */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-300">
            Select Policy
          </label>
          <select
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] p-2.5 text-xs text-white outline-none focus:border-emerald-400"
          >
            {POLICIES_DATA.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.cardNumber} — {p.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-300">
            Version Number
          </label>
          <input
            type="text"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="e.g. 1.0.0"
            className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] p-2.5 text-xs text-white outline-none focus:border-emerald-400"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-300">
            Publication State
          </label>
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#040d1d] px-3 py-2.5 text-xs">
            <span
              className={`font-bold ${
                isPublished ? "text-emerald-300" : "text-amber-300"
              }`}
            >
              {isPublished ? "Published" : "Draft / Unpublished"}
            </span>
            <span className="text-slate-400">{policies.length} DB records</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-300">
            Policy Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] p-2.5 text-xs text-white outline-none focus:border-emerald-400"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-300">
            Short Card Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] p-2.5 text-xs text-white outline-none focus:border-emerald-400"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-300">
            Effective Date
          </label>
          <input
            type="date"
            value={effectiveDate}
            onChange={(e) => setEffectiveDate(e.target.value)}
            className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] p-2.5 text-xs text-white outline-none focus:border-emerald-400"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-300">
            Last Updated Date
          </label>
          <input
            type="date"
            value={lastUpdated}
            onChange={(e) => setLastUpdated(e.target.value)}
            className="w-full rounded-xl border border-sky-400/25 bg-[#040d1d] p-2.5 text-xs text-white outline-none focus:border-emerald-400"
          />
        </div>
      </div>

      {/* Editor or Preview */}
      {previewMode ? (
        <div className="space-y-3 rounded-2xl border border-sky-400/20 bg-[#040d1d] p-4">
          <div className="flex items-center gap-2 text-emerald-300">
            <FileText size={17} />
            <h3 className="text-base font-extrabold">{title}</h3>
          </div>
          <p className="text-xs text-slate-300">{description}</p>
          <div className="space-y-3 pt-2">
            {parsedPreviewSections.map((sec, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-white/10 bg-white/[0.02] p-3"
              >
                <p className="text-xs font-extrabold text-white">{sec.heading}</p>
                {Array.isArray(sec.paragraphs) &&
                  sec.paragraphs.map((p, pIdx) => (
                    <p key={pIdx} className="mt-1 text-xs text-slate-300">
                      {p}
                    </p>
                  ))}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-300">
            Sections JSON
          </label>
          <textarea
            rows={10}
            value={contentJson}
            onChange={(e) => setContentJson(e.target.value)}
            className="w-full rounded-2xl border border-sky-400/25 bg-[#040d1d] p-3.5 font-mono text-xs text-slate-200 outline-none focus:border-emerald-400"
          />
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => handlePersistPolicy(false)}
          className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.04] px-4 py-2.5 text-xs font-bold text-white transition hover:border-amber-300/50 hover:text-amber-200 disabled:opacity-50"
        >
          <Save size={15} />
          Save Draft / Unpublish
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => handlePersistPolicy(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-4 py-2.5 text-xs font-black text-slate-950 transition hover:brightness-105 disabled:opacity-50"
        >
          <UploadCloud size={15} />
          {saving ? "Saving..." : "Publish Policy"}
        </button>
      </div>

      {/* User Policy Acceptances Audit Table */}
      <div className="border-t border-white/10 pt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-white">
            User Acceptance Records ({filteredAcceptances.length})
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchAcceptance}
                onChange={(e) => setSearchAcceptance(e.target.value)}
                placeholder="Search user ID, slug, version..."
                className="rounded-xl border border-sky-400/25 bg-[#040d1d] py-1.5 pl-8 pr-3 text-xs text-white outline-none focus:border-emerald-400"
              />
            </div>

            <button
              type="button"
              onClick={exportAcceptancesCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-400/10 px-3 py-1.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-400/20"
            >
              <Download size={14} />
              Export CSV
            </button>
          </div>
        </div>

        <div className="max-h-64 overflow-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#040d1d] text-slate-400">
              <tr>
                <th className="p-2.5">User ID</th>
                <th className="p-2.5">Policy</th>
                <th className="p-2.5">Version</th>
                <th className="p-2.5">Type</th>
                <th className="p-2.5">Accepted At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredAcceptances.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-slate-400">
                    No acceptance records found.
                  </td>
                </tr>
              ) : (
                filteredAcceptances.map((row) => (
                  <tr key={row.id}>
                    <td className="p-2.5 font-mono text-[11px]">{row.user_id}</td>
                    <td className="p-2.5">{row.policy_slug}</td>
                    <td className="p-2.5">{row.policy_version}</td>
                    <td className="p-2.5">{row.acceptance_type}</td>
                    <td className="p-2.5 text-slate-400">{row.accepted_at}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
