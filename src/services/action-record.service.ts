import type { SupabaseClient } from "@supabase/supabase-js";
import { mapSupabaseRpcError } from "@/lib/utils/supabase-error";
import type { ActionRecordType, Database } from "@/types/database";

type Client = SupabaseClient<Database>;

/** Writes use the validated transactional RPCs in migration 0016; actor identity is derived in PostgreSQL. */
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
  const { data, error } = await client.rpc("record_department_action", {
    p_grievance_id: params.grievanceId,
    p_content: {
      grievance_id: params.grievanceId,
      recorded_by: params.recordedBy,
      action_type: params.actionType,
      description_te: params.descriptionTe,
      description_en: params.descriptionEn,
      outstanding_dependency: params.outstandingDependency,
    },
  });

  if (error) {
    throw mapSupabaseRpcError(error);
  }

  return data;
}
