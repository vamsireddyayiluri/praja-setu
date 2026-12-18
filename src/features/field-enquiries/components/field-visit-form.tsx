"use client";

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
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_ATTACHMENT_SIZE_BYTES,
} from "@/lib/validations/attachments";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function FieldVisitForm({
  fieldEnquiryId,
  grievanceId,
}: {
  fieldEnquiryId: string;
  grievanceId: string;
}) {
  const { t } = useLocale();
  const router = useRouter();

  const [visitDate, setVisitDate] = useState(todayIsoDate());
  const [observationsTe, setObservationsTe] = useState("");
  const [observationsEn, setObservationsEn] = useState("");
  const [citizenParticipation, setCitizenParticipation] = useState("");
  const [causeIdentified, setCauseIdentified] = useState("");
  const [actionRecommended, setActionRecommended] = useState("");
  const [followUpRequired, setFollowUpRequired] = useState(false);
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      setError("Only PDF, JPEG or PNG evidence files are allowed.");
      return;
    }
    if (evidenceFile && evidenceFile.size > MAX_ATTACHMENT_SIZE_BYTES) {
      setError("Evidence files must be 10 MB or smaller.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/field-enquiries/${fieldEnquiryId}/visits`, {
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
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.error?.message ?? "Failed to submit the field visit.");
      }

      const fieldVisitId: string = json.data.id;

      if (evidenceFile) {
        const { storagePath } = await uploadEvidenceFile({ grievanceId, file: evidenceFile });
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
          throw new Error(attachmentJson.error?.message ?? "The visit was saved, but the evidence file could not be recorded.");
        }
      }

      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Failed to submit the field visit.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="visit-date">{t("fieldEnquiries.visitDateLabel")}</Label>
        <Input
          id="visit-date"
          type="date"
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
          onChange={(event) => setEvidenceFile(event.target.files?.[0] ?? null)}
        />
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Button type="submit" disabled={isSubmitting} className="w-fit">
        {isSubmitting
          ? evidenceFile
            ? t("fieldEnquiries.uploading")
            : t("fieldEnquiries.submitting")
          : t("fieldEnquiries.submit")}
      </Button>
    </form>
  );
}
