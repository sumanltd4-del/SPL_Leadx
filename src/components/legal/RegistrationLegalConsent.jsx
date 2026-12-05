import { Link } from "react-router-dom";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";
import { LEGAL_CONFIG } from "../../config/legalConfig";

export async function recordUserPolicyAcceptances({
  userId,
  acceptedTerms = false,
  acceptedPrivacy = false,
  policyVersion = LEGAL_CONFIG.version,
}) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { error: null };
  }

  const rows = [];
  const acceptedAt = new Date().toISOString();

  if (acceptedTerms) {
    rows.push({
      user_id: userId,
      policy_slug: "terms",
      policy_version: policyVersion,
      acceptance_type: "terms",
      accepted_at: acceptedAt,
    });
  }

  if (acceptedPrivacy) {
    rows.push({
      user_id: userId,
      policy_slug: "privacy",
      policy_version: policyVersion,
      acceptance_type: "privacy",
      accepted_at: acceptedAt,
    });
  }

  if (rows.length === 0) {
    return { error: null };
  }

  const { error } = await supabase
    .from("user_policy_acceptances")
    .insert(rows);

  return { error };
}

export default function RegistrationLegalConsent({
  termsAccepted = false,
  onTermsChange,
  privacyAccepted = false,
  onPrivacyChange,
}) {
  return (
    <div className="space-y-2.5 rounded-2xl border border-sky-400/20 bg-white/[0.03] p-3.5">
      <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-slate-300">
        <input
          type="checkbox"
          checked={Boolean(termsAccepted)}
          onChange={(e) => onTermsChange?.(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 accent-emerald-400"
          required
        />
        <span>
          I have read and agree to the{" "}
          <Link
            to="/app/legal/terms"
            className="font-bold text-emerald-300 underline hover:text-emerald-200"
          >
            Terms &amp; Conditions
          </Link>
          .
        </span>
      </label>

      <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-slate-300">
        <input
          type="checkbox"
          checked={Boolean(privacyAccepted)}
          onChange={(e) => onPrivacyChange?.(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 accent-cyan-400"
          required
        />
        <span>
          I acknowledge the{" "}
          <Link
            to="/app/legal/privacy"
            className="font-bold text-cyan-300 underline hover:text-cyan-200"
          >
            Privacy Policy
          </Link>{" "}
          for account &amp; service processing.
        </span>
      </label>
    </div>
  );
}
