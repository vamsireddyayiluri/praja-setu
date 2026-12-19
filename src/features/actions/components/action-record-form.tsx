"use client";
import { errorLabel } from "@/i18n/labels";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/i18n/locale-context";
import type { ActionRecordType } from "@/types/database";

export function ActionRecordForm({ grievanceId }: { grievanceId: string }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [actionType, setActionType] = useState<ActionRecordType>("action_taken");
  const [descriptionTe, setDescriptionTe] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [outstandingDependency, setOutstandingDependency] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!descriptionTe.trim()) {
      setError(t("actions.descriptionTeLabel"));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/grievances/${grievanceId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actionType,
          descriptionTe: descriptionTe.trim(),
          descriptionEn: descriptionEn.trim() || undefined,
          outstandingDependency: outstandingDependency.trim() || undefined,
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(errorLabel(json.error?.code, locale));
      }
      setDescriptionTe("");
      setDescriptionEn("");
      setOutstandingDependency("");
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
        <CardTitle className="text-base">{t("actions.title")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="action-type">{t("actions.actionTypeLabel")}</Label>
            <Select
              value={actionType}
              onValueChange={(value) =>
                setActionType((value as ActionRecordType) ?? "action_taken")
              }
            >
              <SelectTrigger
                id="action-type"
                aria-label={t("actions.actionTypeLabel")}
                className="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="action_taken">{t("actions.actionTaken")}</SelectItem>
                <SelectItem value="interim_reply">{t("actions.interimReply")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="action-description-te">{t("actions.descriptionTeLabel")}</Label>
            <Textarea
              id="action-description-te"
              value={descriptionTe}
              onChange={(event) => setDescriptionTe(event.target.value)}
              rows={3}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="action-description-en">{t("actions.descriptionEnLabel")}</Label>
            <Textarea
              id="action-description-en"
              value={descriptionEn}
              onChange={(event) => setDescriptionEn(event.target.value)}
              rows={2}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="outstanding-dependency">
              {t("actions.outstandingDependencyLabel")}
            </Label>
            <Textarea
              id="outstanding-dependency"
              value={outstandingDependency}
              onChange={(event) => setOutstandingDependency(event.target.value)}
              rows={2}
            />
          </div>

          {error ? (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" disabled={isSubmitting} className="w-fit">
            {isSubmitting ? t("actions.submitting") : t("actions.submit")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
