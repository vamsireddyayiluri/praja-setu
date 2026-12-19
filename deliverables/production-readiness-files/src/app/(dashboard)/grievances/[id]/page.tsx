import { notFound } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerLocale } from "@/i18n/get-server-locale";
import { translate } from "@/i18n/translations";
import { isSupabaseConfigured } from "@/config/env";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/guards";
import { hasRole } from "@/lib/auth/session";
import { formatIstDate } from "@/lib/utils/date";
import { formatStatusLabel } from "@/lib/utils/format-status";
import { AssignmentForm } from "@/features/grievances/components/assignment-form";
import { WorkflowActions } from "@/features/grievances/components/workflow-actions";
import { ActivityTimeline } from "@/features/grievances/components/activity-log-list";
import { FieldEnquiryAssignmentForm } from "@/features/field-enquiries/components/field-enquiry-assignment-form";
import { PetitionSummaryCard } from "@/features/grievances/components/petition-summary-card";
import { ActionRecordForm } from "@/features/actions/components/action-record-form";
import { AtrDraftForm } from "@/features/atr/components/atr-draft-form";
import { ReviewDecisionForm } from "@/features/reviews/components/review-decision-form";
import { nextAction } from "@/lib/workflow/next-action";

export default async function GrievanceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const locale = await getServerLocale();
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

  if (!isSupabaseConfigured()) {
    return (
      <Alert>
        <AlertCircle />
        <AlertTitle>{t("grievances.notConfigured")}</AlertTitle>
      </Alert>
    );
  }

  const supabase = await createClient();
  const { data: grievance, error } = await supabase
    .from("grievances")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>{t("grievances.error")}</AlertTitle>
      </Alert>
    );
  }

  if (!grievance) {
    notFound();
  }

  const [{ data: profiles }, { data: departments }, { data: mandal }, { data: activityRows }] =
    await Promise.all([
      supabase.from("profiles").select("id, full_name, roles, gram_panchayat_id").eq("is_active", true),
      supabase.from("departments").select("id, name"),
      supabase.from("mandals").select("name").eq("id", grievance.mandal_id).maybeSingle(),
      supabase
        .from("activity_logs")
        .select("id, actor_id, action_type, previous_status, new_status, description, created_at")
        .eq("grievance_id", id)
        .order("created_at", { ascending: false }),
    ]);

  const isActionStage =
    grievance.status === "action_in_progress" || grievance.status === "returned_for_action";

  const [{ data: actionRecords }, { data: draftAtr }] = await Promise.all([
    hasRole(user, "departmental_gro") && isActionStage
      ? supabase
          .from("action_records")
          .select("id, action_type, description_te, description_en, outstanding_dependency, created_at")
          .eq("grievance_id", id)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    hasRole(user, "departmental_gro") && isActionStage
      ? supabase
          .from("atr_reports")
          .select(
            "id, complaint_summary_te, enquiry_findings_te, actions_taken_te, resolution_outcome_te, pending_actions",
          )
          .eq("grievance_id", id)
          .eq("status", "draft")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const submittedAtrResult =
    hasRole(user, "reviewer") && grievance.status === "atr_submitted"
      ? await supabase
          .from("atr_reports")
          .select(
            "id, complaint_summary_te, enquiry_findings_te, actions_taken_te, resolution_outcome_te, pending_actions",
          )
          .eq("grievance_id", id)
          .eq("status", "submitted")
          .order("submitted_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : null;
  const submittedAtr = submittedAtrResult?.data ?? null;

  const gramPanchayatResult = grievance.gram_panchayat_id
    ? await supabase
        .from("gram_panchayats")
        .select("name")
        .eq("id", grievance.gram_panchayat_id)
        .maybeSingle()
    : null;
  const gramPanchayat = gramPanchayatResult?.data ?? null;

  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const departmentById = new Map((departments ?? []).map((department) => [department.id, department]));

  const assignedGro = grievance.assigned_gro_id ? profileById.get(grievance.assigned_gro_id) : null;
  const department = grievance.department_id ? departmentById.get(grievance.department_id) : null;

  const groOptions = (profiles ?? [])
    .filter((profile) => profile.roles.includes("departmental_gro"))
    .map((profile) => ({ id: profile.id, label: profile.full_name }));
  const departmentOptions = (departments ?? []).map((dept) => ({ id: dept.id, label: dept.name }));

  const panchayatSecretaries = (profiles ?? []).filter((profile) =>
    profile.roles.includes("panchayat_secretary"),
  );
  const scopedSecretaries = grievance.gram_panchayat_id
    ? panchayatSecretaries.filter((profile) => profile.gram_panchayat_id === grievance.gram_panchayat_id)
    : panchayatSecretaries;
  const officerOptions = (scopedSecretaries.length > 0 ? scopedSecretaries : panchayatSecretaries).map(
    (profile) => ({ id: profile.id, label: profile.full_name }),
  );

  const activityEntries = (activityRows ?? []).map((row) => ({
    id: row.id,
    actionType: row.action_type,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    description: row.description,
    createdAt: row.created_at,
    actorName: row.actor_id ? (profileById.get(row.actor_id)?.full_name ?? null) : null,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div><p className="text-sm text-muted-foreground">{t("grievances.detailTitle")}</p><h1 className="text-2xl font-semibold break-all">{grievance.reference_number}</h1></div>
        <Badge variant="outline">{formatStatusLabel(grievance.status, locale)}</Badge>
      </div>

      <section aria-labelledby="next-action-title" className="rounded-lg border-l-4 border-primary bg-card p-4">
        <h2 id="next-action-title" className="text-sm font-semibold">{t("grievances.actionsTitle")}</h2>
        <p className="mt-1">{nextAction(grievance.status, user.roles, locale)}</p>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>{t("grievances.originalComplaint")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              {t("grievances.originalComplaint")}
            </p>
            <p className="whitespace-pre-wrap">{grievance.original_complaint_te}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm font-medium text-muted-foreground">{t("grievances.category")}</p>
              <p>{grievance.issue_category}</p>
            </div>
            <div><p className="text-sm font-medium text-muted-foreground">{t("grievances.registeredDate")}</p><p>{formatIstDate(grievance.registered_at, locale)}</p></div>
            {grievance.due_at ? <div><p className="text-sm font-medium text-muted-foreground">{locale === "te" ? "లక్ష్య తేదీ" : "Target date"}</p><p>{formatIstDate(grievance.due_at, locale)}</p></div> : null}
            <div>
              <p className="text-sm font-medium text-muted-foreground">{t("grievances.mandal")}</p>
              <p>{mandal?.name ?? "—"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {t("grievances.gramPanchayat")}
              </p>
              <p>{gramPanchayat?.name ?? "—"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">{t("grievances.department")}</p>
              <p>{department?.name ?? t("grievances.unassigned")}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {t("grievances.assignedGro")}
              </p>
              <p>{assignedGro?.full_name ?? t("grievances.unassigned")}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {hasRole(user, "mpdo") || hasRole(user, "departmental_gro") ? (
        <PetitionSummaryCard
          grievanceId={grievance.id}
          initialSummaryTe={grievance.summary_te}
          initialSummaryEn={grievance.summary_en}
        />
      ) : null}

      {hasRole(user, "mpdo") ? (
        <AssignmentForm
          grievanceId={grievance.id}
          isReassignment={Boolean(grievance.assigned_gro_id)}
          groOptions={groOptions}
          departmentOptions={departmentOptions}
        />
      ) : null}

      {(hasRole(user, "mpdo") || hasRole(user, "departmental_gro")) &&
      grievance.status === "under_review" ? (
        <FieldEnquiryAssignmentForm grievanceId={grievance.id} officerOptions={officerOptions} />
      ) : null}

      {hasRole(user, "departmental_gro") && isActionStage ? (
        <>
          <ActionRecordForm grievanceId={grievance.id} />
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("actions.historyTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              {!actionRecords || actionRecords.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("actions.historyEmpty")}</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {actionRecords.map((record) => (
                    <li key={record.id} className="border-l-2 border-border pl-3 text-sm">
                      <p className="text-muted-foreground">
                        {formatIstDate(record.created_at, locale, true)} &middot;{" "}
                        {record.action_type === "action_taken"
                          ? t("actions.actionTaken")
                          : t("actions.interimReply")}
                      </p>
                      <p className="whitespace-pre-wrap">{record.description_te}</p>
                      {record.outstanding_dependency ? (
                        <p className="text-muted-foreground">
                          {t("actions.outstandingDependencyLabel")}: {record.outstanding_dependency}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <AtrDraftForm
            grievanceId={grievance.id}
            initialDraft={
              draftAtr
                ? {
                    id: draftAtr.id,
                    complaintSummaryTe: draftAtr.complaint_summary_te ?? "",
                    enquiryFindingsTe: draftAtr.enquiry_findings_te ?? "",
                    actionsTakenTe: draftAtr.actions_taken_te ?? "",
                    resolutionOutcomeTe: draftAtr.resolution_outcome_te ?? "",
                    pendingActions: (draftAtr.pending_actions ?? []).join("\n"),
                  }
                : null
            }
          />
        </>
      ) : null}

      {hasRole(user, "reviewer") && grievance.status === "atr_submitted" && submittedAtr ? (
        <ReviewDecisionForm
          atrReportId={submittedAtr.id}
          complaintSummaryTe={submittedAtr.complaint_summary_te}
          enquiryFindingsTe={submittedAtr.enquiry_findings_te}
          actionsTakenTe={submittedAtr.actions_taken_te}
          resolutionOutcomeTe={submittedAtr.resolution_outcome_te}
          pendingActions={submittedAtr.pending_actions ?? []}
        />
      ) : null}

      <WorkflowActions
        grievanceId={grievance.id}
        currentStatus={grievance.status}
        actorRoles={user.roles}
      />

      <ActivityTimeline entries={activityEntries} locale={locale} />
    </div>
  );
}
