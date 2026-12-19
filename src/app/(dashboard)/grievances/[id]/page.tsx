import { allRows, loadGrievanceContext } from "@/services/grievance-context.service";
import { CaseRecord } from "@/features/reviews/components/case-record";
import { categoryLabel } from "@/i18n/labels";
import { ApiError } from "@/lib/utils/api-response";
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

export default async function GrievanceDetailPage({ params }: { params: Promise<{ id: string }> }) {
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

  const [
    { data: profiles },
    { data: departments },
    { data: mandal },
    { data: activityRows, error: activityError },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, roles, gram_panchayat_id")
      .eq("is_active", true),
    supabase.from("departments").select("id, name, name_te"),
    supabase.from("mandals").select("name, name_te").eq("id", grievance.mandal_id).maybeSingle(),
    allRows((from, to) =>
      supabase
        .from("activity_logs")
        .select("id, actor_id, action_type, previous_status, new_status, description, created_at")
        .eq("grievance_id", id)
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ).then((data) => ({ data, error: null })),
  ]);

  if (activityError) throw new ApiError("SERVICE_UNAVAILABLE", "History unavailable.");
  const isActionStage =
    grievance.status === "action_in_progress" || grievance.status === "returned_for_action";

  const context = await loadGrievanceContext(supabase, id);
  const draftAtr = context.reports.find((report) => report.status === "draft") ?? null;
  const submittedAtr =
    context.reports
      .filter((report) => report.status === "submitted")
      .sort(
        (a, b) =>
          (b.submitted_at ?? "").localeCompare(a.submitted_at ?? "") || b.id.localeCompare(a.id),
      )[0] ?? null;
  const gramPanchayatResult = grievance.gram_panchayat_id
    ? await supabase
        .from("gram_panchayats")
        .select("name, name_te")
        .eq("id", grievance.gram_panchayat_id)
        .maybeSingle()
    : null;
  const gramPanchayat = gramPanchayatResult?.data ?? null;

  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const departmentById = new Map(
    (departments ?? []).map((department) => [department.id, department]),
  );

  const assignedGro = grievance.assigned_gro_id ? profileById.get(grievance.assigned_gro_id) : null;
  const department = grievance.department_id ? departmentById.get(grievance.department_id) : null;

  const groOptions = (profiles ?? [])
    .filter((profile) => profile.roles.includes("departmental_gro"))
    .map((profile) => ({ id: profile.id, label: profile.full_name }));
  const departmentOptions = (departments ?? []).map((dept) => ({
    id: dept.id,
    label: locale === "te" ? (dept.name_te ?? dept.name) : dept.name,
  }));

  const panchayatSecretaries = (profiles ?? []).filter((profile) =>
    profile.roles.includes("panchayat_secretary"),
  );
  const scopedSecretaries = grievance.gram_panchayat_id
    ? panchayatSecretaries.filter(
        (profile) => profile.gram_panchayat_id === grievance.gram_panchayat_id,
      )
    : panchayatSecretaries;
  const officerOptions = (
    scopedSecretaries.length > 0 ? scopedSecretaries : panchayatSecretaries
  ).map((profile) => ({ id: profile.id, label: profile.full_name }));

  const activityEntries = (activityRows ?? []).map((row) => ({
    id: row.id,
    actionType: row.action_type,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    description: row.description,
    createdAt: row.created_at,
    actorName: row.actor_id ? (profileById.get(row.actor_id)?.full_name ?? row.actor_id) : null,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-muted-foreground text-sm">{t("grievances.detailTitle")}</p>
          <h1 className="text-2xl font-semibold break-all">{grievance.reference_number}</h1>
        </div>
        <Badge variant="outline">{formatStatusLabel(grievance.status, locale)}</Badge>
      </div>

      <section
        aria-labelledby="next-action-title"
        className="border-primary bg-card rounded-lg border-l-4 p-4"
      >
        <h2 id="next-action-title" className="text-sm font-semibold">
          {t("grievances.actionsTitle")}
        </h2>
        <p className="mt-1">{nextAction(grievance.status, user.roles, locale)}</p>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>{t("grievances.originalComplaint")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div>
            <p className="text-muted-foreground text-sm font-medium">
              {t("grievances.originalComplaint")}
            </p>
            <p className="whitespace-pre-wrap">{grievance.original_complaint_te}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground text-sm font-medium">
                {t("grievances.category")}
              </p>
              <p>{categoryLabel(grievance.issue_category, locale)}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-sm font-medium">
                {t("grievances.registeredDate")}
              </p>
              <p>{formatIstDate(grievance.registered_at, locale)}</p>
            </div>
            {grievance.due_at ? (
              <div>
                <p className="text-muted-foreground text-sm font-medium">
                  {locale === "te" ? "లక్ష్య తేదీ" : "Target date"}
                </p>
                <p>{formatIstDate(grievance.due_at, locale)}</p>
              </div>
            ) : null}
            <div>
              <p className="text-muted-foreground text-sm font-medium">{t("grievances.mandal")}</p>
              <p>{(locale === "te" ? (mandal?.name_te ?? mandal?.name) : mandal?.name) ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-sm font-medium">
                {t("grievances.gramPanchayat")}
              </p>
              <p>
                {(locale === "te"
                  ? (gramPanchayat?.name_te ?? gramPanchayat?.name)
                  : gramPanchayat?.name) ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-sm font-medium">
                {t("grievances.department")}
              </p>
              <p>
                {(locale === "te" ? (department?.name_te ?? department?.name) : department?.name) ??
                  t("grievances.unassigned")}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-sm font-medium">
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

      {hasRole(user, "mpdo") &&
      !["closed", "transferred", "escalated"].includes(grievance.status) ? (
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
          <AtrDraftForm
            grievanceId={grievance.id}
            initialDraft={
              draftAtr
                ? {
                    id: draftAtr.id,
                    updatedAt: draftAtr.updated_at,
                    evidenceReferences: draftAtr.evidence_references,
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

      <CaseRecord context={context} locale={locale} userId={user.id} />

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
