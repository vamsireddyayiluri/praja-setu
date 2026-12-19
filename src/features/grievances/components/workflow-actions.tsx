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
import { getAvailableTransitions, type TransitionRule } from "@/lib/workflow/transitions";
import type { TranslationKey } from "@/i18n/translations";
import type { AppRole, GrievanceStatus } from "@/types/database";

function getTransitionLabel(
  from: GrievanceStatus,
  to: GrievanceStatus,
  t: (key: TranslationKey) => string,
): string {
  // Reaching `under_review` from `awaiting_clarification` means the officer
  // is recording that clarification was received, not starting a fresh
  // review — label it distinctly from the assigned -> under_review case.
  if (from === "awaiting_clarification" && to === "under_review") {
    return t("grievances.transitionClarificationReceived");
  }
  return t(`grievances.transition.${to}` as TranslationKey);
}

export function WorkflowActions({
  grievanceId,
  currentStatus,
  actorRoles,
}: {
  grievanceId: string;
  currentStatus: GrievanceStatus;
  actorRoles: AppRole[];
}) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [pendingRule, setPendingRule] = useState<TransitionRule | null>(null);
  const [description, setDescription] = useState("");
  const [destination, setDestination] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableTransitions = getAvailableTransitions(currentStatus, actorRoles);

  async function submitTransition(rule: TransitionRule, desc?: string, dest?: string) {
    setError(null);
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/grievances/${grievanceId}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toStatus: rule.to, description: desc, destination: dest }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(errorLabel(json.error?.code, locale));
      }
      setPendingRule(null);
      setDescription("");
      setDestination("");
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

  function handleClick(rule: TransitionRule) {
    if (rule.requiresDescription || rule.requiresDestination) {
      setError(null);
      setPendingRule(rule);
      return;
    }
    void submitTransition(rule);
  }

  if (availableTransitions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("grievances.actionsTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">{t("grievances.noActionsAvailable")}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("grievances.actionsTitle")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {availableTransitions.map((rule) => (
            <Button
              key={rule.to}
              type="button"
              variant={rule.to === "transferred" || rule.to === "escalated" ? "outline" : "default"}
              onClick={() => handleClick(rule)}
              disabled={isSubmitting}
            >
              {getTransitionLabel(currentStatus, rule.to, t)}
            </Button>
          ))}
        </div>

        {pendingRule ? (
          <div className="border-border flex flex-col gap-3 rounded-lg border p-3">
            <p className="text-sm font-medium">
              {getTransitionLabel(currentStatus, pendingRule.to, t)}
            </p>

            {pendingRule.requiresDescription ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="transition-description">{t("grievances.descriptionLabel")}</Label>
                <Textarea
                  id="transition-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                />
              </div>
            ) : null}

            {pendingRule.requiresDestination ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="transition-destination">{t("grievances.destinationLabel")}</Label>
                <Input
                  id="transition-destination"
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                />
              </div>
            ) : null}

            <div className="flex gap-2">
              <Button
                type="button"
                disabled={isSubmitting}
                onClick={() => submitTransition(pendingRule, description, destination)}
              >
                {t("grievances.confirm")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={isSubmitting}
                onClick={() => {
                  setPendingRule(null);
                  setDescription("");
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
