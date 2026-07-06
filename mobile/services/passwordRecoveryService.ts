import { supabase } from "@/services/supabase";

export type PasswordRecoveryRequest = {
  id: string;
  user_id: string;
  requester_name: string;
  requester_email: string;
  requester_phone: string | null;
  status: "pending" | "approved" | "rejected" | "completed" | "expired";
  attempt_count: number;
  reviewed_by: string | null;
  reviewed_at: string | null;
  completed_at: string | null;
  requested_at: string;
  expires_at: string;
  code_expires_at: string | null;
};

type FunctionResult = {
  ok?: boolean;
  requestId?: string;
  code?: string;
  expiresAt?: string;
  message?: string;
  error?: string;
};

const invokeRecovery = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke<FunctionResult>(
    "assisted-password-recovery",
    { body }
  );

  if (error) {
    let message = error.message;
    const context = (error as { context?: Response }).context;

    if (context) {
      try {
        const response = (await context.json()) as FunctionResult;
        message = response.error ?? message;
      } catch {
        // Keep the original Functions error when the response is not JSON.
      }
    }

    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data ?? {};
};

export const requestAssistedPasswordRecovery = async (identifier: string) => {
  const data = await invokeRecovery({
    action: "request",
    identifier: identifier.trim().toLowerCase()
  });

  if (!data.requestId) throw new Error("No fue posible crear la solicitud.");
  return {
    requestId: data.requestId,
    message: data.message ?? "Si la cuenta existe, notificaremos al equipo autorizado."
  };
};

export const completeAssistedPasswordRecovery = async (
  requestId: string,
  code: string,
  password: string
) => {
  await invokeRecovery({
    action: "complete",
    requestId,
    code,
    password
  });
};

export const getPasswordRecoveryRequests = async () => {
  const { data, error } = await supabase
    .from("password_recovery_requests")
    .select(
      "id,user_id,requester_name,requester_email,requester_phone,status,attempt_count,reviewed_by,reviewed_at,completed_at,requested_at,expires_at,code_expires_at"
    )
    .order("requested_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return (data ?? []) as PasswordRecoveryRequest[];
};

export const approvePasswordRecoveryRequest = async (requestId: string) => {
  const data = await invokeRecovery({ action: "approve", requestId });
  if (!data.code || !data.expiresAt) throw new Error("No fue posible generar el código.");
  return { code: data.code, expiresAt: data.expiresAt };
};

export const rejectPasswordRecoveryRequest = async (requestId: string) => {
  await invokeRecovery({ action: "reject", requestId });
};
