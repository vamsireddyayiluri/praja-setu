import type { SupabaseClient } from "@supabase/supabase-js";
import { mapSupabaseRpcError } from "@/lib/utils/supabase-error";
import type { ActionRecordType, Database } from "@/types/database";

type Client = SupabaseClient<Database>;

/**
 * A direct table insert is sufficient here (no RPC): action records are
 * append-only and never trigger a grievance status change on their own, so
 * the existing action_records_insert RLS policy (can_access_grievance +
 * has_role('departmental_gro') + recorded_by = auth.uid()) is the complete
 * authorization rule.
 */
export async function createActionRecord(
  client: Client,
  params: {
    grievanceId: string;
    recordedBy: string;
    actionType: ActionRecordType;
    descriptionTe: string;
    descriptionEn?: string;
    outstandingDependency?: string;
  },
) {
  const { data, error } = await client
    .from("action_records")
    .insert({
      grievance_id: params.grievanceId,
      recorded_by: params.recordedBy,
      action_type: params.actionType,
      description_te: params.descriptionTe,
      description_en: params.descriptionEn,
      outstanding_dependency: params.outstandingDependency,
    })
    .select()
    .single();

  if (error) {
    throw mapSupabaseRpcError(error);
  }

  return data;
}
