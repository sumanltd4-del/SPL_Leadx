
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });

const isUuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse(
        { error: "Server configuration is incomplete." },
        500,
      );
    }

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Authentication required." }, 401);
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return jsonResponse({ error: "Invalid access token." }, 401);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        headers: { Authorization: `Bearer ${token}` },
      },
    });

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse({ error: "Invalid or expired session." }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: adminRole, error: roleError } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (roleError) {
      console.error("Admin role check failed:", roleError);
      return jsonResponse({ error: "Could not verify admin access." }, 500);
    }

    if (!adminRole) {
      return jsonResponse({ error: "Admin permission required." }, 403);
    }

    let body: Record<string, unknown>;

    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body." }, 400);
    }

    const targetUserId = body.user_id;
    const newStatus = body.new_status;
    const reason =
      typeof body.reason === "string" ? body.reason.trim() : "";
    const blockedUntil =
      typeof body.blocked_until === "string"
        ? body.blocked_until
        : null;

    if (!isUuid(targetUserId)) {
      return jsonResponse({ error: "Valid user_id is required." }, 400);
    }

    const allowedStatuses = [
      "active",
      "temporary_blocked",
      "blocked",
      "suspended",
    ];

    if (
      typeof newStatus !== "string" ||
      !allowedStatuses.includes(newStatus)
    ) {
      return jsonResponse({ error: "Invalid new_status." }, 400);
    }

    if (newStatus !== "active" && !reason) {
      return jsonResponse(
        { error: "Please provide a reason for this restriction." },
        400,
      );
    }

    let expiry: string | null = null;

    if (newStatus === "temporary_blocked") {
      if (!blockedUntil || !Number.isFinite(Date.parse(blockedUntil))) {
        return jsonResponse(
          { error: "A valid blocked_until date is required." },
          400,
        );
      }

      if (Date.parse(blockedUntil) <= Date.now()) {
        return jsonResponse(
          { error: "The temporary block expiry must be in the future." },
          400,
        );
      }

      expiry = new Date(blockedUntil).toISOString();
    } else if (blockedUntil !== null) {
      return jsonResponse(
        { error: "blocked_until is only valid for temporary blocks." },
        400,
      );
    }

    const { data, error: updateError } = await adminClient.rpc(
      "admin_set_account_status",
      {
        p_user_id: targetUserId,
        p_new_status: newStatus,
        p_reason: reason || null,
        p_blocked_until: expiry,
        p_changed_by: user.id,
      },
    );

    if (updateError) {
      console.error("Account status update failed:", updateError);
      return jsonResponse(
        { error: updateError.message || "Account update failed." },
        400,
      );
    }

    return jsonResponse({
      success: true,
      message: "Account status updated.",
      result: Array.isArray(data) ? data[0] : data,
    });
  } catch (error) {
    console.error("Admin account manager error:", error);
    return jsonResponse(
      { error: "Unexpected server error." },
      500,
    );
  }
});
