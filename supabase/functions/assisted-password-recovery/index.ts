import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const adminClient = createClient(supabaseUrl, serviceRoleKey);
const encoder = new TextEncoder();

type RecoveryAction = "request" | "approve" | "reject" | "complete";

type RequestBody = {
  action?: RecoveryAction;
  identifier?: string;
  requestId?: string;
  code?: string;
  password?: string;
};

type RecoveryRequest = {
  id: string;
  user_id: string;
  status: string;
  code_hash: string | null;
  code_expires_at: string | null;
  attempt_count: number;
  reviewed_by: string | null;
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });

const hashValue = async (requestId: string, code: string) => {
  const material = encoder.encode(`${requestId}:${code}:${serviceRoleKey}`);
  const digest = await crypto.subtle.digest("SHA-256", material);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const generateCode = () => {
  const random = new Uint32Array(1);
  crypto.getRandomValues(random);
  return String(10_000_000 + (random[0] % 90_000_000));
};

const maskEmail = (email: string) => {
  const [name, domain] = email.split("@");
  if (!name || !domain) return email;
  return `${name.slice(0, 2)}${"*".repeat(Math.max(2, name.length - 2))}@${domain}`;
};

const getSuperAdmin = async (authorization: string | null) => {
  if (!authorization) return null;

  const token = authorization.replace(/^Bearer\s+/i, "");
  const { data, error } = await adminClient.auth.getUser(token);
  if (error || !data.user) return null;

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  return profile?.role === "super_admin" ? data.user : null;
};

const notifySuperAdmins = async (
  requestId: string,
  fullName: string,
  email: string
) => {
  const { data: master } = await adminClient
    .from("notification_master")
    .select("id,title_template,body_template,route,is_active,implementation_status")
    .eq("notification_key", "password_recovery_requested")
    .maybeSingle();

  if (!master?.is_active || master.implementation_status !== "ready") return;

  const { data: admins } = await adminClient
    .from("profiles")
    .select("id")
    .eq("role", "super_admin");

  const adminIds = (admins ?? []).map((admin) => admin.id);
  if (!adminIds.length) return;

  const { data: tokens } = await adminClient
    .from("user_push_tokens")
    .select("user_id,expo_push_token")
    .in("user_id", adminIds)
    .eq("is_active", true)
    .in("app_ownership", ["standalone", "bare"]);

  const title = master.title_template || "Nueva solicitud de contraseña";
  const body = (master.body_template || "{full_name} solicitó recuperar su contraseña.")
    .replaceAll("{full_name}", fullName)
    .replaceAll("{email}", maskEmail(email));

  const { data: notification } = await adminClient
    .from("notifications")
    .insert({
      master_id: master.id,
      title,
      body,
      target_role: "super_admin",
      notification_type: "password_recovery",
      route: master.route,
      data: { request_id: requestId },
      sent_at: new Date().toISOString()
    })
    .select("id")
    .single();

  if (!tokens?.length) return;

  const messages = tokens.map((token) => ({
    to: token.expo_push_token,
    channelId: "vendimia-general",
    sound: "default",
    title,
    body,
    data: {
      route: master.route,
      requestId
    }
  }));

  const response = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(messages)
  });
  const responseBody = await response.json();
  const results = Array.isArray(responseBody.data) ? responseBody.data : [];

  if (notification?.id) {
    await adminClient.from("notification_deliveries").insert(
      tokens.map((token, index) => ({
        notification_id: notification.id,
        user_id: token.user_id,
        expo_push_token: token.expo_push_token,
        status: results[index]?.status ?? "sent",
        response: results[index] ?? null
      }))
    );
  }
};

const createRequest = async (identifierValue: string) => {
  const identifier = identifierValue.trim().toLowerCase();
  const publicRequestId = crypto.randomUUID();

  if (!identifier || !identifier.includes("@") || identifier.length > 254) {
    return json({
      ok: true,
      requestId: publicRequestId,
      message: "Si la cuenta existe, notificaremos al equipo autorizado."
    });
  }

  const { data: profile } = await adminClient
    .from("profiles")
    .select("id,full_name,email,phone_country_code,phone_number")
    .ilike("email", identifier)
    .maybeSingle();

  if (!profile) {
    return json({
      ok: true,
      requestId: publicRequestId,
      message: "Si la cuenta existe, notificaremos al equipo autorizado."
    });
  }

  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await adminClient
    .from("password_recovery_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", profile.id)
    .gte("requested_at", oneDayAgo);

  if ((count ?? 0) >= 3) {
    return json({
      ok: true,
      requestId: publicRequestId,
      message: "Si la cuenta existe, notificaremos al equipo autorizado."
    });
  }

  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { data: existing } = await adminClient
    .from("password_recovery_requests")
    .select("id")
    .eq("user_id", profile.id)
    .eq("status", "pending")
    .gte("requested_at", fifteenMinutesAgo)
    .order("requested_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing) {
    return json({
      ok: true,
      requestId: existing.id,
      message: "Si la cuenta existe, notificaremos al equipo autorizado."
    });
  }

  const requesterPhone = profile.phone_number
    ? `${profile.phone_country_code ?? ""}${profile.phone_number}`
    : null;
  const { data: request, error } = await adminClient
    .from("password_recovery_requests")
    .insert({
      user_id: profile.id,
      requester_name: profile.full_name,
      requester_email: profile.email,
      requester_phone: requesterPhone
    })
    .select("id")
    .single();

  if (error) throw error;

  notifySuperAdmins(request.id, profile.full_name, profile.email).catch((error) => {
    console.error("Password recovery notification failed", error);
  });

  return json({
    ok: true,
    requestId: request.id,
    message: "Si la cuenta existe, notificaremos al equipo autorizado."
  });
};

const approveRequest = async (requestId: string, adminUserId: string) => {
  const { data: request, error } = await adminClient
    .from("password_recovery_requests")
    .select("id,status,expires_at")
    .eq("id", requestId)
    .maybeSingle();

  if (error) throw error;
  if (!request || !["pending", "approved"].includes(request.status)) {
    return json({ error: "La solicitud ya no está disponible." }, 409);
  }
  if (new Date(request.expires_at).getTime() <= Date.now()) {
    await adminClient
      .from("password_recovery_requests")
      .update({ status: "expired" })
      .eq("id", requestId);
    return json({ error: "La solicitud venció." }, 409);
  }

  const code = generateCode();
  const codeHash = await hashValue(requestId, code);
  const codeExpiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  const { error: updateError } = await adminClient
    .from("password_recovery_requests")
    .update({
      status: "approved",
      code_hash: codeHash,
      code_expires_at: codeExpiresAt,
      attempt_count: 0,
      reviewed_by: adminUserId,
      reviewed_at: new Date().toISOString()
    })
    .eq("id", requestId);

  if (updateError) throw updateError;

  await adminClient.from("admin_audit_logs").insert({
    admin_user_id: adminUserId,
    module: "password_recovery",
    action: "approve",
    entity_table: "password_recovery_requests",
    entity_id: requestId,
    new_data: { code_expires_at: codeExpiresAt }
  });

  return json({ ok: true, code, expiresAt: codeExpiresAt });
};

const rejectRequest = async (requestId: string, adminUserId: string) => {
  const { error } = await adminClient
    .from("password_recovery_requests")
    .update({
      status: "rejected",
      code_hash: null,
      code_expires_at: null,
      reviewed_by: adminUserId,
      reviewed_at: new Date().toISOString()
    })
    .eq("id", requestId)
    .in("status", ["pending", "approved"]);

  if (error) throw error;

  await adminClient.from("admin_audit_logs").insert({
    admin_user_id: adminUserId,
    module: "password_recovery",
    action: "reject",
    entity_table: "password_recovery_requests",
    entity_id: requestId,
    new_data: { status: "rejected" }
  });

  return json({ ok: true });
};

const completeRequest = async (
  requestId: string,
  codeValue: string,
  passwordValue: string
) => {
  const code = codeValue.trim();
  const password = passwordValue;

  if (!/^\d{8}$/.test(code)) {
    return json({ error: "El código no es válido." }, 400);
  }
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return json({
      error: "La contraseña debe tener al menos 8 caracteres, una letra y un número."
    }, 400);
  }

  const { data, error } = await adminClient
    .from("password_recovery_requests")
    .select("id,user_id,status,code_hash,code_expires_at,attempt_count,reviewed_by")
    .eq("id", requestId)
    .maybeSingle();

  if (error) throw error;
  const request = data as RecoveryRequest | null;
  if (!request || request.status !== "approved" || !request.code_hash || !request.code_expires_at) {
    return json({ error: "El código no es válido o la solicitud no fue aprobada." }, 400);
  }
  if (new Date(request.code_expires_at).getTime() <= Date.now()) {
    await adminClient
      .from("password_recovery_requests")
      .update({ status: "expired", code_hash: null })
      .eq("id", requestId);
    return json({ error: "El código venció. Solicita ayuda nuevamente." }, 400);
  }
  if (request.attempt_count >= 5) {
    return json({ error: "Se agotaron los intentos permitidos." }, 429);
  }

  await adminClient
    .from("password_recovery_requests")
    .update({ attempt_count: request.attempt_count + 1 })
    .eq("id", requestId);

  const providedHash = await hashValue(requestId, code);
  if (providedHash !== request.code_hash) {
    return json({ error: "El código no es válido." }, 400);
  }

  const { error: passwordError } = await adminClient.auth.admin.updateUserById(
    request.user_id,
    { password }
  );
  if (passwordError) throw passwordError;

  const completedAt = new Date().toISOString();
  await adminClient
    .from("password_recovery_requests")
    .update({
      status: "completed",
      code_hash: null,
      code_expires_at: null,
      completed_at: completedAt
    })
    .eq("id", requestId);

  await adminClient.from("profile_change_logs").insert({
    user_id: request.user_id,
    changed_by: request.reviewed_by,
    field_name: "password",
    old_value: null,
    new_value: "assisted_recovery"
  });

  return json({ ok: true });
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const payload = (await req.json()) as RequestBody;

    if (payload.action === "request") {
      return await createRequest(payload.identifier ?? "");
    }

    if (payload.action === "complete") {
      return await completeRequest(
        payload.requestId ?? "",
        payload.code ?? "",
        payload.password ?? ""
      );
    }

    if (payload.action === "approve" || payload.action === "reject") {
      const admin = await getSuperAdmin(req.headers.get("Authorization"));
      if (!admin) return json({ error: "Forbidden" }, 403);
      if (!payload.requestId) return json({ error: "Request id is required" }, 400);

      return payload.action === "approve"
        ? await approveRequest(payload.requestId, admin.id)
        : await rejectRequest(payload.requestId, admin.id);
    }

    return json({ error: "Invalid action" }, 400);
  } catch (error) {
    console.error("Assisted password recovery failed", error);
    return json({ error: "No fue posible procesar la solicitud." }, 500);
  }
});
