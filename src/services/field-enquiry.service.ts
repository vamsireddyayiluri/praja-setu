import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/lib/utils/api-response";
import { mapSupabaseRpcError } from "@/lib/utils/supabase-error";
import type { Database } from "@/types/database";

type Client = SupabaseClient<Database>;

export async function createFieldEnquiry(
  client: Client,
  params: { grievanceId: string; assignedOfficerId: string; instructions?: string },
) {
  const { data, error } = await client.rpc("create_field_enquiry", {
    p_grievance_id: params.grievanceId,
    p_assigned_officer_id: params.assignedOfficerId,
    p_instructions: params.instructions ?? null,
  });

  if (error) {
    throw mapSupabaseRpcError(error);
  }
  if (!data) {
    throw new ApiError("NOT_FOUND", "Grievance not found.");
  }

  return data;
}

export async function submitFieldVisit(
  client: Client,
  params: {
    fieldEnquiryId: string;
    visitDate: string;
    observationsTe: string;
    observationsEn?: string;
    citizenParticipation?: string;
    causeIdentified?: string;
    actionRecommended?: string;
    followUpRequired?: boolean;
  },
) {
  const { data, error } = await client.rpc("submit_field_visit", {
    p_field_enquiry_id: params.fieldEnquiryId,
    p_visit_date: params.visitDate,
    p_observations_te: params.observationsTe,
    p_observations_en: params.observationsEn ?? null,
    p_citizen_participation: params.citizenParticipation ?? null,
    p_cause_identified: params.causeIdentified ?? null,
    p_action_recommended: params.actionRecommended ?? null,
    p_follow_up_required: params.followUpRequired ?? false,
  });

  if (error) {
    throw mapSupabaseRpcError(error);
  }
  if (!data) {
    throw new ApiError("NOT_FOUND", "Field enquiry not found.");
  }

  return data;
}
