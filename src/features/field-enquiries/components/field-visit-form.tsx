"use client";
import { errorLabel, wording } from "@/i18n/labels";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/i18n/locale-context";
import { uploadEvidenceFile } from "@/lib/storage/evidence";
import { todayInIst } from "@/lib/utils/date";
import { FieldNoteAssist } from "./field-note-assist";
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_ATTACHMENT_SIZE_BYTES,
} from "@/lib/validations/attachments";

export function FieldVisitForm({
  fieldEnquiryId,
  grievanceId,
}: {
  fieldEnquiryId: string;
  grievanceId: string;
}) {
  const { t, locale } = useLocale();
  const router = useRouter();

  const [visitDate, setVisitDate] = useState(todayInIst());
  const [observationsTe, setObservationsTe] = useState("");
  const [observationsEn, setObservationsEn] = useState("");
  const [citizenParticipation, setCitizenParticipation] = useState("");
  const [causeIdentified, setCauseIdentified] = useState("");
  const [actionRecommended, setActionRecommended] = useState("");
  const [followUpRequired, setFollowUpRequired] = useState(false);
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedVisitId, setSavedVisitId] = useState<string | null>(null);
  const [uploadedPath, setUploadedPath] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!observationsTe.trim()) {
      setError(t("fieldEnquiries.observationsTeLabel"));
      return;
    }

    if (
      evidenceFile &&
      !(ALLOWED_ATTACHMENT_MIME_TYPES as readonly string[]).includes(evidenceFile.type)
    ) {
      setError(
        wording(
          locale,
          "PDF, JPEG లేదా PNG ఫైల్ మాత్రమే ఎంచుకోండి.",
          "Only PDF, JPEG or PNG evidence files are allowed.",
        ),
      );
      return;
    }
    if (evidenceFile && evidenceFile.size > MAX_ATTACHMENT_SIZE_BYTES) {
      setError(
        wording(locale, "ఆధార ఫైల్ 10 MB లోపు ఉండాలి.", "Evidence files must be 10 MB or smaller."),
      );
      return;
    }

    setIsSubmitting(true);
    try {
      let fieldVisitId = savedVisitId;
      if (!fieldVisitId) {
        let response: Response;
        let json;
        try {
          response = await fetch(`/api/field-enquiries/${fieldEnquiryId}/visits`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              visitDate,
              observationsTe: observationsTe.trim(),
              observationsEn: observationsEn.trim() || undefined,
              citizenParticipation: citizenParticipation.trim() || undefined,
              causeIdentified: causeIdentified.trim() || undefined,
              actionRecommended: actionRecommended.trim() || undefined,
              followUpRequired,
            }),
          });
          json = await response.json();
        } catch {
          setUncertain(true);
          throw new Error(
            locale === "te"
              ? "సమర్పణ స్థితిని నిర్ధారించలేకపోయాం. మళ్లీ సమర్పించే ముందు పేజీని తెరిచి నివేదిక నమోదైందో చూడండి."
              : "The submission result is unknown. Reopen this page and check whether the report was saved before trying again.",
          );
        }
        if (!response.ok || !json.success) {
          throw new Error(errorLabel(json.error?.code, locale));
        }
        fieldVisitId = json.data.id as string;
        setSavedVisitId(fieldVisitId);
      }

      if (evidenceFile && fieldVisitId) {
        const storagePath =
          uploadedPath ??
          (await uploadEvidenceFile({ grievanceId, entityId: fieldVisitId, file: evidenceFile }))
            .storagePath;
        setUploadedPath(storagePath);
        const attachmentResponse = await fetch("/api/attachments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entityType: "field_visit",
            entityId: fieldVisitId,
            grievanceId,
            storagePath,
            fileName: evidenceFile.name,
            mimeType: evidenceFile.type,
            fileSizeBytes: evidenceFile.size,
          }),
        });
        const attachmentJson = await attachmentResponse.json();
        if (!attachmentResponse.ok || !attachmentJson.success) {
          throw new Error(errorLabel(attachmentJson.error?.code, locale));
        }
      }

      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error && submitError.name === "Error"
          ? submitError.message
          : errorLabel("INTERNAL_ERROR", locale),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <fieldset
        disabled={isSubmitting || Boolean(savedVisitId) || uncertain}
        className="flex flex-col gap-4"
      >
        {!savedVisitId && (
          <FieldNoteAssist
            enquiryId={fieldEnquiryId}
            onApply={(draft) => {
              setObservationsTe(draft.observations.join("\n"));
              setCauseIdentified(draft.cause_identified ?? "");
              setActionRecommended(draft.action_recommended ?? "");
              setFollowUpRequired(draft.follow_up_required);
            }}
          />
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="visit-date">{t("fieldEnquiries.visitDateLabel")}</Label>
          <Input
            id="visit-date"
            type="date"
            max={todayInIst()}
            value={visitDate}
            onChange={(event) => setVisitDate(event.target.value)}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="observations-te">{t("fieldEnquiries.observationsTeLabel")}</Label>
          <Textarea
            id="observations-te"
            value={observationsTe}
            onChange={(event) => setObservationsTe(event.target.value)}
            rows={4}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="observations-en">{t("fieldEnquiries.observationsEnLabel")}</Label>
          <Textarea
            id="observations-en"
            value={observationsEn}
            onChange={(event) => setObservationsEn(event.target.value)}
            rows={3}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="citizen-participation">
            {t("fieldEnquiries.citizenParticipationLabel")}
          </Label>
          <Textarea
            id="citizen-participation"
            value={citizenParticipation}
            onChange={(event) => setCitizenParticipation(event.target.value)}
            rows={2}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cause-identified">{t("fieldEnquiries.causeIdentifiedLabel")}</Label>
          <Textarea
            id="cause-identified"
            value={causeIdentified}
            onChange={(event) => setCauseIdentified(event.target.value)}
            rows={2}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="action-recommended">{t("fieldEnquiries.actionRecommendedLabel")}</Label>
          <Textarea
            id="action-recommended"
            value={actionRecommended}
            onChange={(event) => setActionRecommended(event.target.value)}
            rows={2}
          />
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id="follow-up-required"
            checked={followUpRequired}
            onCheckedChange={(checked) => setFollowUpRequired(checked === true)}
          />
          <Label htmlFor="follow-up-required">{t("fieldEnquiries.followUpRequiredLabel")}</Label>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="evidence-file">{t("fieldEnquiries.evidenceLabel")}</Label>
          <Input
            id="evidence-file"
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            disabled={Boolean(savedVisitId)}
            onChange={(event) => setEvidenceFile(event.target.files?.[0] ?? null)}
          />
        </div>
      </fieldset>
      {savedVisitId ? (
        <p role="status" className="text-sm">
          {locale === "te"
            ? "నివేదిక సేవ్ అయింది. ఆధారాన్ని అప్‌లోడ్ చేయడం పూర్తి చేయండి."
            : "The report is saved. Complete the evidence upload."}
        </p>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Button type="submit" disabled={isSubmitting || uncertain} className="w-full sm:w-fit">
        {isSubmitting
          ? evidenceFile
            ? t("fieldEnquiries.uploading")
            : t("fieldEnquiries.submitting")
          : savedVisitId
            ? locale === "te"
              ? "ఆధారాన్ని మళ్లీ అప్‌లోడ్ చేయండి"
              : "Retry evidence upload"
            : t("fieldEnquiries.submit")}
      </Button>
    </form>
  );
}
