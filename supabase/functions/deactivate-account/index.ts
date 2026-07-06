import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const adminClient = createClient(supabaseUrl, serviceRoleKey);

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization) return json({ error: "Unauthorized" }, 401);

  const token = authorization.replace(/^Bearer\s+/i, "");
  const { data: userData, error: userError } = await adminClient.auth.getUser(token);
  if (userError || !userData.user) return json({ error: "Unauthorized" }, 401);

  const userId = userData.user.id;
  const deactivatedAt = new Date().toISOString();

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .select("is_active")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) return json({ error: "No fue posible consultar el perfil." }, 500);
  if (!profile) return json({ error: "Perfil no encontrado." }, 404);
  if (!profile.is_active) return json({ ok: true });

  const { error: deactivateError } = await adminClient
    .from("profiles")
    .update({
      is_active: false,
      deactivated_at: deactivatedAt,
      deactivated_by: userId,
      deactivation_reason: "user_requested"
    })
    .eq("id", userId);

  if (deactivateError) {
    return json({ error: "No fue posible desactivar el perfil." }, 500);
  }

  const { error: banError } = await adminClient.auth.admin.updateUserById(userId, {
    ban_duration: "876000h"
  });

  if (banError) {
    await adminClient
      .from("profiles")
      .update({
        is_active: true,
        deactivated_at: null,
        deactivated_by: null,
        deactivation_reason: null
      })
      .eq("id", userId);

    return json({ error: "No fue posible bloquear el acceso a la cuenta." }, 500);
  }

  await adminClient.from("profile_change_logs").insert({
    user_id: userId,
    changed_by: userId,
    field_name: "account_status",
    old_value: "active",
    new_value: "deactivated"
  });

  await adminClient.auth.admin.signOut(token, "global").catch(() => undefined);

  return json({ ok: true });
});
