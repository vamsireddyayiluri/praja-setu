import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/lib/utils/api-response";
import { mapSupabaseRpcError } from "@/lib/utils/supabase-error";
import type { Database, GrievanceStatus } from "@/types/database";

type Client = SupabaseClient<Database>;

/**
 * Fetches just enough of a grievance to validate a requested transition
 * before calling the database RPC. RLS (`can_access_grievance`) still
 * applies here, so a grievance outside the caller's scope resolves to null
 * exactly like one that does not exist — the caller should treat both as
 * NOT_FOUND to avoid leaking existence of out-of-scope records.
 */
export async function getGrievanceStatus(
  client: Client,
  grievanceId: string,
): Promise<{ status: GrievanceStatus } | null> {
  const { data, error } = await client
    .from("grievances")
    .select("status")
    .eq("id", grievanceId)
    .maybeSingle();

  if (error) {
    throw mapSupabaseRpcError(error);
  }

  return data;
}

export async function assignGrievance(
  client: Client,
  params: {
    grievanceId: string;
    assignedGroId: string;
    departmentId?: string;
    reason?: string;
  },
) {
  const { data, error } = await client.rpc("assign_grievance", {
    p_grievance_id: params.grievanceId,
    p_assigned_to: params.assignedGroId,
    p_department_id: params.departmentId ?? null,
    p_reason: params.reason ?? null,
  });

  if (error) {
    throw mapSupabaseRpcError(error);
  }
  if (!data) {
    throw new ApiError("NOT_FOUND", "Grievance not found.");
  }

  return data;
}

export async function transitionGrievanceStatus(
  client: Client,
  params: {
    grievanceId: string;
    toStatus: GrievanceStatus;
    description?: string;
    metadata?: Record<string, unknown>;
  },
) {
  const { data, error } = await client.rpc("update_grievance_status", {
    p_grievance_id: params.grievanceId,
    p_new_status: params.toStatus,
    p_description: params.description ?? null,
    p_metadata: params.metadata ?? {},
  });

  if (error) {
    throw mapSupabaseRpcError(error);
  }
  if (!data) {
    throw new ApiError("NOT_FOUND", "Grievance not found.");
  }

  return data;
}

export async function updateGrievanceSummary(
  client: Client,
  params: { grievanceId: string; summaryTe: string; summaryEn?: string },
) {
  const { data, error } = await client.rpc("update_grievance_summary", {
    p_grievance_id: params.grievanceId,
    p_summary_te: params.summaryTe,
    p_summary_en: params.summaryEn ?? null,
  });

  if (error) {
    throw mapSupabaseRpcError(error);
  }
  if (!data) {
    throw new ApiError("NOT_FOUND", "Grievance not found.");
  }

  return data;
}
