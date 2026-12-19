"use client";
import { errorLabel } from "@/i18n/labels";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Sparkles } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/i18n/locale-context";

export interface AtrDraftData {
  id?: string;
  updatedAt?: string;
  evidenceReferences?: string[];
  complaintSummaryTe: string;
  enquiryFindingsTe: string;
  actionsTakenTe: string;
  resolutionOutcomeTe: string;
  pendingActions: string;
}

export function AtrDraftForm({
  grievanceId,
  initialDraft,
}: {
  grievanceId: string;
  initialDraft: AtrDraftData | null;
}) {
  const { t, locale } = useLocale();
  const router = useRouter();

  const [atrReportId, setAtrReportId] = useState<string | null>(initialDraft?.id ?? null);
  const [updatedAt, setUpdatedAt] = useState(initialDraft?.updatedAt);
  const [complaintSummaryTe, setComplaintSummaryTe] = useState(
    initialDraft?.complaintSummaryTe ?? "",
  );
  const [enquiryFindingsTe, setEnquiryFindingsTe] = useState(initialDraft?.enquiryFindingsTe ?? "");
  const [actionsTakenTe, setActionsTakenTe] = useState(initialDraft?.actionsTakenTe ?? "");
  const [resolutionOutcomeTe, setResolutionOutcomeTe] = useState(
    initialDraft?.resolutionOutcomeTe ?? "",
  );
  const [pendingActions, setPendingActions] = useState(initialDraft?.pendingActions ?? "");
  const [evidenceReferences, setEvidenceReferences] = useState<string[]>(
    initialDraft?.evidenceReferences ?? [],
  );
  const [missingInformation, setMissingInformation] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const operationInFlight = useRef(false);
  const content = JSON.stringify([
    complaintSummaryTe,
    enquiryFindingsTe,
    actionsTakenTe,
    resolutionOutcomeTe,
    pendingActions,
    evidenceReferences,
  ]);
  const [savedContent, setSavedContent] = useState(() =>
    JSON.stringify([
      initialDraft?.complaintSummaryTe ?? "",
      initialDraft?.enquiryFindingsTe ?? "",
      initialDraft?.actionsTakenTe ?? "",
      initialDraft?.resolutionOutcomeTe ?? "",
      initialDraft?.pendingActions ?? "",
      initialDraft?.evidenceReferences ?? [],
    ]),
  );
  const isDirty = content !== savedContent;

  useEffect(() => {
    if (!isDirty) return;
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [isDirty]);

  async function handleGenerate() {
    setError(null);
    setIsGenerating(true);
    try {
      const response = await fetch(`/api/grievances/${grievanceId}/ai/atr-draft`, {
        method: "POST",
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        if (json.error?.code === "SERVICE_UNAVAILABLE") {
          setError(t("atr.aiUnavailable"));
          return;
        }
        throw new Error(errorLabel(json.error?.code, locale));
      }

      const draft = json.data;
      setComplaintSummaryTe(draft.complaint_summary ?? "");
      setEnquiryFindingsTe(draft.enquiry_findings ?? "");
      setActionsTakenTe(draft.actions_taken ?? "");
      setResolutionOutcomeTe(draft.resolution_outcome ?? "");
      setPendingActions((draft.pending_actions ?? []).join("\n"));
      setMissingInformation(draft.missing_information ?? []);
      setEvidenceReferences(draft.evidence_references ?? []);
    } catch (generateError) {
      setError(
        generateError instanceof Error && generateError.name === "Error"
          ? generateError.message
          : errorLabel("INTERNAL_ERROR", locale),
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (operationInFlight.current || isGenerating) return;
    operationInFlight.current = true;
    setError(null);
    setIsSaving(true);
    try {
      const response = await fetch(`/api/grievances/${grievanceId}/atr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedUpdatedAt: updatedAt ?? null,
          evidenceReferences,
          complaintSummaryTe: complaintSummaryTe.trim() || undefined,
          enquiryFindingsTe: enquiryFindingsTe.trim() || undefined,
          actionsTakenTe: actionsTakenTe.trim() || undefined,
          resolutionOutcomeTe: resolutionOutcomeTe.trim() || undefined,
          pendingActions: pendingActions
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(errorLabel(json.error?.code, locale));
      }
      setAtrReportId(json.data.id);
      setUpdatedAt(json.data.updated_at);
      setSavedContent(content);
      router.refresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error && saveError.name === "Error"
          ? saveError.message
          : errorLabel("INTERNAL_ERROR", locale),
      );
    } finally {
      operationInFlight.current = false;
      setIsSaving(false);
    }
  }

  async function handleSubmit() {
    if (!atrReportId || isDirty || isGenerating || operationInFlight.current) return;
    operationInFlight.current = true;
    setError(null);
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/atr-reports/${atrReportId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedUpdatedAt: updatedAt }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(errorLabel(json.error?.code, locale));
      }
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error && submitError.name === "Error"
          ? submitError.message
          : errorLabel("INTERNAL_ERROR", locale),
      );
    } finally {
      operationInFlight.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">{t("atr.title")}</CardTitle>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleGenerate}
          disabled={isGenerating || isSaving || isSubmitting}
        >
          <Sparkles className="size-4" />
          {isGenerating ? t("atr.generating") : t("atr.generateDraft")}
        </Button>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-3" onSubmit={handleSave}>
          <fieldset disabled={isSubmitting} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="atr-complaint-summary">{t("atr.complaintSummaryLabel")}</Label>
              <Textarea
                id="atr-complaint-summary"
                value={complaintSummaryTe}
                onChange={(event) => setComplaintSummaryTe(event.target.value)}
                rows={2}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="atr-enquiry-findings">{t("atr.enquiryFindingsLabel")}</Label>
              <Textarea
                id="atr-enquiry-findings"
                value={enquiryFindingsTe}
                onChange={(event) => setEnquiryFindingsTe(event.target.value)}
                rows={2}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="atr-actions-taken">{t("atr.actionsTakenLabel")}</Label>
              <Textarea
                id="atr-actions-taken"
                value={actionsTakenTe}
                onChange={(event) => setActionsTakenTe(event.target.value)}
                rows={3}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="atr-resolution-outcome">{t("atr.resolutionOutcomeLabel")}</Label>
              <Textarea
                id="atr-resolution-outcome"
                value={resolutionOutcomeTe}
                onChange={(event) => setResolutionOutcomeTe(event.target.value)}
                rows={2}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="atr-pending-actions">{t("atr.pendingActionsLabel")}</Label>
              <Textarea
                id="atr-pending-actions"
                value={pendingActions}
                onChange={(event) => setPendingActions(event.target.value)}
                rows={2}
              />
            </div>

            {missingInformation.length > 0 ? (
              <Alert>
                <AlertCircle />
                <AlertTitle>{t("atr.missingInfo")}</AlertTitle>
                <AlertDescription>
                  <ul className="list-inside list-disc">
                    {missingInformation.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            ) : null}

            {error ? (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            {isDirty ? (
              <p role="status" className="text-muted-foreground text-sm">
                {locale === "te"
                  ? "సమర్పించే ముందు మార్పులను సేవ్ చేయండి."
                  : "Save your changes before submitting."}
              </p>
            ) : null}

            <div className="flex gap-2">
              <Button
                type="submit"
                variant="outline"
                disabled={isGenerating || isSaving || isSubmitting}
              >
                {isSaving ? t("atr.saving") : t("atr.saveDraft")}
              </Button>
              <Button
                type="button"
                disabled={!atrReportId || isDirty || isGenerating || isSubmitting || isSaving}
                onClick={handleSubmit}
              >
                {isSubmitting ? t("atr.submitting") : t("atr.submit")}
              </Button>
            </div>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}
