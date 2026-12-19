import Link from "next/link";
import { EvidenceUpload } from "@/features/field-enquiries/components/evidence-upload";
import { categoryLabel, wording } from "@/i18n/labels";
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
import { formatIstDate } from "@/lib/utils/date";
import { formatStatusLabel } from "@/lib/utils/format-status";
import { FieldVisitForm } from "@/features/field-enquiries/components/field-visit-form";

export default async function FieldEnquiryDetailPage({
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
        <AlertTitle>{t("fieldEnquiries.notConfigured")}</AlertTitle>
      </Alert>
    );
  }

  const supabase = await createClient();
  const { data: fieldEnquiry, error } = await supabase
    .from("field_enquiries")
    .select("id, grievance_id, assigned_officer_id, instructions, status, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>{t("fieldEnquiries.error")}</AlertTitle>
      </Alert>
    );
  }

  if (!fieldEnquiry) {
    notFound();
  }

  const [{ data: grievance }, { data: visits, error: visitsError }] = await Promise.all([
    supabase
      .from("grievances")
      .select("reference_number, issue_category, original_complaint_te")
      .eq("id", fieldEnquiry.grievance_id)
      .maybeSingle(),
    supabase
      .from("field_visits")
      .select(
        "id, visited_by, visit_date, observations_te, observations_en, citizen_participation, cause_identified, action_recommended, follow_up_required, created_at",
      )
      .eq("field_enquiry_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (visitsError) throw new ApiError("SERVICE_UNAVAILABLE", "Field findings unavailable.");
  const canSubmit =
    user.id === fieldEnquiry.assigned_officer_id &&
    (fieldEnquiry.status === "assigned" || fieldEnquiry.status === "in_progress");

  return (
    <div className="flex flex-col gap-6">
      <Link className="text-primary underline" href={`/grievances/${fieldEnquiry.grievance_id}`}>
        {wording(locale, "పూర్తి ఫిర్యాదు రికార్డు →", "Complete grievance record →")}
      </Link>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t("fieldEnquiries.detailTitle")}</h1>
        <Badge variant="outline">{formatStatusLabel(fieldEnquiry.status, locale)}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{grievance?.reference_number ?? fieldEnquiry.grievance_id}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div>
            <p className="text-muted-foreground text-sm font-medium">{t("grievances.category")}</p>
            <p>{categoryLabel(grievance?.issue_category ?? "—", locale)}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-sm font-medium">
              {t("grievances.originalComplaint")}
            </p>
            <p className="whitespace-pre-wrap">{grievance?.original_complaint_te ?? "—"}</p>
          </div>
          {fieldEnquiry.instructions ? (
            <div>
              <p className="text-muted-foreground text-sm font-medium">
                {t("fieldEnquiries.instructionsLabel")}
              </p>
              <p className="whitespace-pre-wrap">{fieldEnquiry.instructions}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {canSubmit ? (
        <Card>
          <CardContent className="pt-6">
            <FieldVisitForm
              fieldEnquiryId={fieldEnquiry.id}
              grievanceId={fieldEnquiry.grievance_id}
            />
          </CardContent>
        </Card>
      ) : null}

      {visits && visits.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("fieldEnquiries.alreadySubmitted")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {visits.map((visit) => (
              <div
                key={visit.id}
                className="border-border flex flex-col gap-2 border-l-2 pl-3 text-sm"
              >
                <p className="text-muted-foreground">{formatIstDate(visit.visit_date, locale)}</p>
                <p className="whitespace-pre-wrap">{visit.observations_te}</p>
                {visit.visited_by === user.id && (
                  <EvidenceUpload visitId={visit.id} grievanceId={fieldEnquiry.grievance_id} />
                )}
                {visit.observations_en ? (
                  <p className="text-muted-foreground whitespace-pre-wrap">
                    {visit.observations_en}
                  </p>
                ) : null}
                {visit.cause_identified ? (
                  <p>
                    <span className="font-medium">{t("fieldEnquiries.causeIdentifiedLabel")}:</span>{" "}
                    {visit.cause_identified}
                  </p>
                ) : null}
                {visit.action_recommended ? (
                  <p>
                    <span className="font-medium">
                      {t("fieldEnquiries.actionRecommendedLabel")}:
                    </span>{" "}
                    {visit.action_recommended}
                  </p>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
