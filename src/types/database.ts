/**
 * Hand-written counterpart to the schema in supabase/migrations/.
 *
 * In a real project this file would be regenerated from the live database
 * with the Supabase CLI:
 *
 *   npx supabase gen types typescript --project-id <project-ref> > src/types/database.ts
 *
 * It is written by hand here because no Supabase project has been
 * provisioned yet. Regenerate it once a project exists and the migrations
 * in supabase/migrations/ have been applied, to keep it authoritative.
 */

export type AppRole = "mpdo" | "departmental_gro" | "panchayat_secretary" | "reviewer";

export type GrievanceStatus =
  | "registered"
  | "assigned"
  | "under_review"
  | "awaiting_clarification"
  | "field_enquiry_assigned"
  | "action_in_progress"
  | "atr_submitted"
  | "returned_for_action"
  | "transferred"
  | "escalated"
  | "closed";

export type GrievanceReferenceType = "official_prajavani" | "demo_synthetic";
export type FieldEnquiryStatus = "assigned" | "in_progress" | "submitted" | "cancelled";
export type ActionRecordType = "action_taken" | "interim_reply";
export type AtrStatus = "draft" | "submitted";
export type ReviewDecisionType =
  "approved" | "rejected" | "returned_for_action" | "transferred" | "escalated";
export type AttachmentEntityType = "grievance" | "field_visit" | "action_record" | "atr_report";
export type AiFeature =
  | "petition_summary"
  | "classification_support"
  | "field_note_structuring"
  | "atr_draft"
  | "review_completeness_check";

export interface Database {
  public: {
    Tables: {
      mandals: {
        Row: {
          id: string;
          name: string;
          name_te: string | null;
          district: string;
          code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_te?: string | null;
          district: string;
          code: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["mandals"]["Insert"]>;
        Relationships: [];
      };
      gram_panchayats: {
        Row: {
          id: string;
          mandal_id: string;
          name: string;
          name_te: string | null;
          code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          mandal_id: string;
          name: string;
          name_te?: string | null;
          code: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["gram_panchayats"]["Insert"]>;
        Relationships: [];
      };
      departments: {
        Row: {
          id: string;
          name: string;
          name_te: string | null;
          code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_te?: string | null;
          code: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["departments"]["Insert"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          phone: string | null;
          roles: AppRole[];
          mandal_id: string | null;
          gram_panchayat_id: string | null;
          department_id: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          phone?: string | null;
          roles?: AppRole[];
          mandal_id?: string | null;
          gram_panchayat_id?: string | null;
          department_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      grievances: {
        Row: {
          id: string;
          reference_number: string;
          reference_type: GrievanceReferenceType;
          registered_at: string;
          imported_at: string;
          source: string;
          applicant_name: string;
          applicant_phone: string | null;
          original_complaint_te: string;
          summary_te: string | null;
          summary_en: string | null;
          mandal_id: string;
          gram_panchayat_id: string | null;
          department_id: string | null;
          assigned_gro_id: string | null;
          asset_type: string | null;
          asset_ownership_verified: boolean;
          issue_category: string;
          status: GrievanceStatus;
          due_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          reference_number: string;
          reference_type?: GrievanceReferenceType;
          registered_at: string;
          imported_at?: string;
          source?: string;
          applicant_name: string;
          applicant_phone?: string | null;
          original_complaint_te: string;
          summary_te?: string | null;
          summary_en?: string | null;
          mandal_id: string;
          gram_panchayat_id?: string | null;
          department_id?: string | null;
          assigned_gro_id?: string | null;
          asset_type?: string | null;
          asset_ownership_verified?: boolean;
          issue_category: string;
          status?: GrievanceStatus;
          due_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["grievances"]["Insert"]>;
        Relationships: [];
      };
      grievance_assignments: {
        Row: {
          id: string;
          grievance_id: string;
          assigned_by: string;
          assigned_to: string | null;
          department_id: string | null;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          grievance_id: string;
          assigned_by: string;
          assigned_to?: string | null;
          department_id?: string | null;
          reason?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["grievance_assignments"]["Insert"]>;
        Relationships: [];
      };
      field_enquiries: {
        Row: {
          id: string;
          grievance_id: string;
          assigned_officer_id: string;
          assigned_by: string;
          instructions: string | null;
          status: FieldEnquiryStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          grievance_id: string;
          assigned_officer_id: string;
          assigned_by: string;
          instructions?: string | null;
          status?: FieldEnquiryStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["field_enquiries"]["Insert"]>;
        Relationships: [];
      };
      field_visits: {
        Row: {
          id: string;
          field_enquiry_id: string;
          visited_by: string;
          visit_date: string;
          observations_te: string;
          observations_en: string | null;
          citizen_participation: string | null;
          cause_identified: string | null;
          action_recommended: string | null;
          follow_up_required: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          field_enquiry_id: string;
          visited_by: string;
          visit_date: string;
          observations_te: string;
          observations_en?: string | null;
          citizen_participation?: string | null;
          cause_identified?: string | null;
          action_recommended?: string | null;
          follow_up_required?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["field_visits"]["Insert"]>;
        Relationships: [];
      };
      action_records: {
        Row: {
          id: string;
          grievance_id: string;
          recorded_by: string;
          action_type: ActionRecordType;
          description_te: string;
          description_en: string | null;
          outstanding_dependency: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          grievance_id: string;
          recorded_by: string;
          action_type: ActionRecordType;
          description_te: string;
          description_en?: string | null;
          outstanding_dependency?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["action_records"]["Insert"]>;
        Relationships: [];
      };
      atr_reports: {
        Row: {
          id: string;
          grievance_id: string;
          prepared_by: string;
          complaint_summary_te: string | null;
          enquiry_findings_te: string | null;
          actions_taken_te: string | null;
          resolution_outcome_te: string | null;
          pending_actions: string[];
          evidence_references: string[];
          status: AtrStatus;
          submitted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          grievance_id: string;
          prepared_by: string;
          complaint_summary_te?: string | null;
          enquiry_findings_te?: string | null;
          actions_taken_te?: string | null;
          resolution_outcome_te?: string | null;
          pending_actions?: string[];
          evidence_references?: string[];
          status?: AtrStatus;
          submitted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["atr_reports"]["Insert"]>;
        Relationships: [];
      };
      review_decisions: {
        Row: {
          id: string;
          atr_report_id: string | null;
          grievance_id: string;
          reviewer_id: string;
          decision: ReviewDecisionType;
          reason: string | null;
          destination_authority: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          atr_report_id?: string | null;
          grievance_id: string;
          reviewer_id: string;
          decision: ReviewDecisionType;
          reason?: string | null;
          destination_authority?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["review_decisions"]["Insert"]>;
        Relationships: [];
      };
      attachments: {
        Row: {
          id: string;
          entity_type: AttachmentEntityType;
          entity_id: string;
          grievance_id: string;
          uploaded_by: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          file_size_bytes: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          entity_type: AttachmentEntityType;
          entity_id: string;
          grievance_id: string;
          uploaded_by: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          file_size_bytes: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["attachments"]["Insert"]>;
        Relationships: [];
      };
      activity_logs: {
        Row: {
          id: string;
          grievance_id: string;
          actor_id: string | null;
          action_type: string;
          previous_status: GrievanceStatus | null;
          new_status: GrievanceStatus | null;
          description: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          grievance_id: string;
          actor_id?: string | null;
          action_type: string;
          previous_status?: GrievanceStatus | null;
          new_status?: GrievanceStatus | null;
          description?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["activity_logs"]["Insert"]>;
        Relationships: [];
      };
      ai_generations: {
        Row: {
          id: string;
          grievance_id: string | null;
          feature: AiFeature;
          model: string;
          prompt_version: string;
          requested_by: string;
          input_refs: Record<string, unknown>;
          output: Record<string, unknown>;
          validation_passed: boolean;
          officer_edited: boolean;
          officer_accepted: boolean;
          generation_time_ms: number | null;
          input_tokens: number | null;
          output_tokens: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          grievance_id?: string | null;
          feature: AiFeature;
          model: string;
          prompt_version: string;
          requested_by: string;
          input_refs?: Record<string, unknown>;
          output: Record<string, unknown>;
          validation_passed?: boolean;
          officer_edited?: boolean;
          officer_accepted?: boolean;
          generation_time_ms?: number | null;
          input_tokens?: number | null;
          output_tokens?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["ai_generations"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: {
      grievance_queue: {
        Row: Pick<
          Database["public"]["Tables"]["grievances"]["Row"],
          | "id"
          | "reference_number"
          | "issue_category"
          | "status"
          | "registered_at"
          | "due_at"
          | "assigned_gro_id"
          | "updated_at"
        > & {
          village_name: string | null;
          village_name_te: string | null;
          assigned_name: string | null;
          review_submitted_at: string | null;
          last_reviewed_at: string | null;
          has_own_draft: boolean;
        };
        Relationships: [];
      };
    };
    Functions: {
      can_work_grievance: { Args: { p_id: string; p_role: AppRole }; Returns: boolean };
      record_department_action: {
        Args: { p_grievance_id: string; p_content: Record<string, unknown> };
        Returns: Database["public"]["Tables"]["action_records"]["Row"];
      };
      save_atr_draft: {
        Args: {
          p_grievance_id: string;
          p_content: Record<string, unknown>;
          p_expected_updated_at?: string | null;
        };
        Returns: Database["public"]["Tables"]["atr_reports"]["Row"];
      };
      record_evidence: {
        Args: { p_content: Record<string, unknown> };
        Returns: Database["public"]["Tables"]["attachments"]["Row"];
      };
      has_role: {
        Args: { _role: AppRole };
        Returns: boolean;
      };
      update_grievance_status: {
        Args: {
          p_grievance_id: string;
          p_new_status: GrievanceStatus;
          p_description?: string | null;
          p_metadata?: Record<string, unknown>;
        };
        Returns: Database["public"]["Tables"]["grievances"]["Row"];
      };
      assign_grievance: {
        Args: {
          p_grievance_id: string;
          p_assigned_to: string;
          p_department_id?: string | null;
          p_reason?: string | null;
        };
        Returns: Database["public"]["Tables"]["grievances"]["Row"];
      };
      create_field_enquiry: {
        Args: {
          p_grievance_id: string;
          p_assigned_officer_id: string;
          p_instructions?: string | null;
        };
        Returns: Database["public"]["Tables"]["field_enquiries"]["Row"];
      };
      submit_field_visit: {
        Args: {
          p_field_enquiry_id: string;
          p_visit_date: string;
          p_observations_te: string;
          p_observations_en?: string | null;
          p_citizen_participation?: string | null;
          p_cause_identified?: string | null;
          p_action_recommended?: string | null;
          p_follow_up_required?: boolean;
        };
        Returns: Database["public"]["Tables"]["field_visits"]["Row"];
      };
      submit_atr_report: {
        Args: { p_atr_report_id: string; p_expected_updated_at?: string | null };
        Returns: Database["public"]["Tables"]["atr_reports"]["Row"];
      };
      update_grievance_summary: {
        Args: {
          p_grievance_id: string;
          p_summary_te: string;
          p_summary_en?: string | null;
        };
        Returns: Database["public"]["Tables"]["grievances"]["Row"];
      };
      record_review_decision: {
        Args: {
          p_atr_report_id: string;
          p_decision: ReviewDecisionType;
          p_reason?: string | null;
          p_destination_authority?: string | null;
        };
        Returns: Database["public"]["Tables"]["review_decisions"]["Row"];
      };
    };
    Enums: {
      app_role: AppRole;
      grievance_status: GrievanceStatus;
      grievance_reference_type: GrievanceReferenceType;
      field_enquiry_status: FieldEnquiryStatus;
      action_record_type: ActionRecordType;
      atr_status: AtrStatus;
      review_decision_type: ReviewDecisionType;
      attachment_entity_type: AttachmentEntityType;
      ai_feature: AiFeature;
    };
  };
}
