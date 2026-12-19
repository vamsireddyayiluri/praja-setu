"use client";
import { errorLabel } from "@/i18n/labels";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/i18n/locale-context";
import type { TranslationKey } from "@/i18n/translations";
import type { ReviewDecisionType } from "@/types/database";
import { ReviewCompleteness } from "./review-completeness";

interface DecisionOption {
  decision: ReviewDecisionType;
  labelKey: TranslationKey;
  variant: "default" | "destructive" | "outline";
}

const DECISION_OPTIONS: DecisionOption[] = [
  { decision: "approved", labelKey: "reviews.approve", variant: "default" },
  { decision: "rejected", labelKey: "reviews.reject", variant: "destructive" },
  { decision: "returned_for_action", labelKey: "reviews.returnForAction", variant: "outline" },
  { decision: "transferred", labelKey: "reviews.transfer", variant: "outline" },
  { decision: "escalated", labelKey: "reviews.escalate", variant: "outline" },
];

export function ReviewDecisionForm({
  atrReportId,
  complaintSummaryTe,
  enquiryFindingsTe,
  actionsTakenTe,
  resolutionOutcomeTe,
  pendingActions,
}: {
  atrReportId: string;
  complaintSummaryTe: string | null;
  enquiryFindingsTe: string | null;
  actionsTakenTe: string | null;
  resolutionOutcomeTe: string | null;
  pendingActions: string[];
}) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [pendingDecision, setPendingDecision] = useState<DecisionOption | null>(null);
  const [reason, setReason] = useState("");
  const [destination, setDestination] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function requiresReason(decision: ReviewDecisionType) {
    return decision !== "approved";
  }
  function requiresDestination(decision: ReviewDecisionType) {
    return decision === "transferred" || decision === "escalated";
  }

  function handleSelect(option: DecisionOption) {
    setError(null);
    setPendingDecision(option);
  }

  async function handleConfirm() {
    if (!pendingDecision) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/atr-reports/${atrReportId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision: pendingDecision.decision,
          reason: reason.trim() || undefined,
          destinationAuthority: destination.trim() || undefined,
        }),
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
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("reviews.title")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ReviewCompleteness key={atrReportId} reportId={atrReportId} />
        <div className="flex flex-col gap-3 text-sm">
          <div>
            <p className="text-muted-foreground font-medium">{t("atr.complaintSummaryLabel")}</p>
            <p className="whitespace-pre-wrap">{complaintSummaryTe || "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground font-medium">{t("atr.enquiryFindingsLabel")}</p>
            <p className="whitespace-pre-wrap">{enquiryFindingsTe || "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground font-medium">{t("atr.actionsTakenLabel")}</p>
            <p className="whitespace-pre-wrap">{actionsTakenTe || "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground font-medium">{t("atr.resolutionOutcomeLabel")}</p>
            <p className="whitespace-pre-wrap">{resolutionOutcomeTe || "—"}</p>
          </div>
          {pendingActions.length > 0 ? (
            <div>
              <p className="text-muted-foreground font-medium">{t("atr.pendingActionsLabel")}</p>
              <ul className="list-inside list-disc">
                {pendingActions.map((action, index) => (
                  <li key={index}>{action}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {DECISION_OPTIONS.map((option) => (
            <Button
              key={option.decision}
              type="button"
              variant={option.variant}
              onClick={() => handleSelect(option)}
              disabled={isSubmitting}
            >
              {t(option.labelKey)}
            </Button>
          ))}
        </div>

        {pendingDecision ? (
          <div className="border-border flex flex-col gap-3 rounded-lg border p-3">
            <p className="text-sm font-medium">{t(pendingDecision.labelKey)}</p>

            {requiresReason(pendingDecision.decision) ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="review-reason">{t("reviews.reasonLabel")}</Label>
                <Textarea
                  id="review-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={3}
                />
              </div>
            ) : null}

            {requiresDestination(pendingDecision.decision) ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="review-destination">{t("grievances.destinationLabel")}</Label>
                <Input
                  id="review-destination"
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                />
              </div>
            ) : null}

            <div className="flex gap-2">
              <Button type="button" disabled={isSubmitting} onClick={handleConfirm}>
                {isSubmitting ? t("reviews.submitting") : t("grievances.confirm")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={isSubmitting}
                onClick={() => {
                  setPendingDecision(null);
                  setReason("");
                  setDestination("");
                  setError(null);
                }}
              >
                {t("grievances.cancel")}
              </Button>
            </div>
          </div>
        ) : null}

        {error ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
    </Card>
  );
}
