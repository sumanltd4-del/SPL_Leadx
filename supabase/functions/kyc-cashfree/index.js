import { createClient } from "npm:@supabase/supabase-js@2.57.4";
const env = (key) => Deno.env.get(key) || "";
const url = env("SUPABASE_URL");
const headers = {
  "Access-Control-Allow-Origin": "https://splleadx.vercel.app",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (value, status = 200) => Response.json(value, { status, headers });
const err = (message, status) => reply({ error: message }, status);
const fields = "user_id,request_id,pan_status,face_status,attempt,consent_at,checked_at";
function readResult(result, id) {
  if (!result || result.verification_id !== id) throw Error("Reference mismatch");
  const pan = (result.verification_details || []).filter(d => d.type === "PANDETAILS_VERIFICATION");
  const verified = pan.length === 1 && pan[0].status === "SUCCESS" && !!pan[0].reference_id;
  const closed = ["EXPIRED","FAILED","REJECTED"].includes(result.form_status);
  if (closed && verified) throw Error("Conflicting response");
  if (verified) return { status: "verified" };
  if (closed || (pan.length === 1 && pan[0].status === "FAILED")) return { status: "rejected" };
  if (!result.form_link) return { status: "pending" };
  const link = new URL(result.form_link);
  if (link.origin !== "https://forms.cashfree.com" || link.username || link.password ||
      !link.pathname.startsWith("/verification/")) throw Error("Invalid destination");
  return { status: "pending", link: link.href };
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return err("Method not allowed", 405);
  const origin = request.headers.get("origin");
  if (origin && origin !== headers["Access-Control-Allow-Origin"]) return err("Origin not allowed", 403);
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return err("Sign in required", 401);
  try {
    const db = createClient(url, env("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: invalid } = await db.auth.getUser(token);
    if (invalid || !user) return err("Sign in required", 401);
    const { data: profile, error: profileError } = await db.from("profiles")
      .select("account_status,mobile_number,mobile_verified").eq("id", user.id).single();
    if (profileError || profile?.account_status !== "active") return err("Active account required",403);
    const client = env("SPL_CF_SECURE_ID_CLIENT_ID"), secret = env("SPL_CF_SECURE_ID_SECRET");
    const template = env("SPL_CF_PAN_TEMPLATE");
    const ready = Boolean(client && secret && template && env("SPL_CF_KYC_LIVE") === "true");
    const body = await request.json();
    if (body.action === "availability") return reply({ ready });
    if (!ready) return err("Secure ID setup pending",503);
    if (!["start","refresh"].includes(body.action)) return err("Unknown action",400);
    const { data: item, error } = await db.from("spl_kyc_cases").select(fields).eq("user_id",user.id).single();
    if (error || !item) return err("Request KYC first",409);
    if (item.pan_status === "verified") return reply({ status: "verified" });
    const start = body.action === "start";
    const phone = String(profile.mobile_number || "").replace(/^\+91/,"");
    if (start && (!profile.mobile_verified || !/^[6-9]\d{9}$/.test(phone))) return err("Verify your mobile first",409);
    if (start && body.consent !== true) return err("Consent required",400);
    if (start && item.pan_status === "pending") return err("Resume your existing check",409);
    if (!start && (!item.attempt || item.pan_status !== "pending")) return err("No pending session",409);
    const now = new Date().toISOString();
    const attempt = start ? crypto.randomUUID() : item.attempt;
    const limit = start ? 86400000 : 10000;
    const last = start ? item.consent_at : item.checked_at;
    if (last && Date.now() - Date.parse(last) < limit) return err("Try again later",429);
    let claim = db.from("spl_kyc_cases").update(start
      ? { attempt, pan_status: "pending", consent_at: now, checked_at: now }
      : { checked_at: now }).eq("request_id",item.request_id).eq("pan_status",item.pan_status);
    claim = item.checked_at ? claim.eq("checked_at",item.checked_at) : claim.is("checked_at",null);
    const { data: claimed } = await claim.select("request_id").maybeSingle();
    if (!claimed) return err("Refresh and retry",409);
    const id = "SPL" + attempt.replaceAll("-","");
    const response = await fetch("https://api.cashfree.com/verification/form" +
      (start ? "" : "?verificationID=" + encodeURIComponent(id)), {
      method: start ? "POST" : "GET", redirect: "error", signal: AbortSignal.timeout(12000),
      headers: { "x-client-id": client, "x-client-secret": secret, "Content-Type":"application/json" },
      body: start ? JSON.stringify({phone,template_name:template,verification_id:id}) : undefined,
    });
    if (!response.ok) {
      if (start && [400,401,403,422].includes(response.status)) {
        await db.from("spl_kyc_cases").update({pan_status:"required",attempt:null,consent_at:null})
          .eq("request_id",item.request_id).eq("attempt",attempt).eq("pan_status","pending");
      }
      return err("Cashfree service unavailable",502);
    }
    const outcome = readResult(await response.json(),id);
    const { data: saved } = await db.from("spl_kyc_cases").update({
      pan_status: outcome.status, face_status: outcome.status === "verified" ? "required" : "locked"
    }).eq("request_id",item.request_id).eq("attempt",attempt).eq("checked_at",now)
      .eq("pan_status","pending").select("request_id").maybeSingle();
    if (!saved) return err("Refresh your request",409);
    return reply(outcome);
  } catch {
    return err("Verification could not be confirmed. Refresh your request.",502);
  }
});
