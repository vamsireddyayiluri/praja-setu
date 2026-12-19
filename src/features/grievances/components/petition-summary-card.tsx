"use client";
import { errorLabel } from "@/i18n/labels";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/i18n/locale-context";

export function PetitionSummaryCard({
  grievanceId,
  initialSummaryTe,
  initialSummaryEn,
}: {
  grievanceId: string;
  initialSummaryTe: string | null;
  initialSummaryEn: string | null;
}) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [summaryTe, setSummaryTe] = useState(initialSummaryTe ?? "");
  const [summaryEn, setSummaryEn] = useState(initialSummaryEn ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function handleGenerate() {
    setError(null);
    setIsGenerating(true);
    try {
      const response = await fetch(`/api/grievances/${grievanceId}/ai/summary`, { method: "POST" });
      const json = await response.json();
      if (!response.ok || !json.success) {
        if (json.error?.code === "SERVICE_UNAVAILABLE") {
          setError(t("atr.aiUnavailable"));
          return;
        }
        throw new Error(errorLabel(json.error?.code, locale));
      }
      setSummaryTe(json.data.summary_te ?? "");
      setSummaryEn(json.data.summary_en ?? "");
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

  async function handleSave() {
    if (!summaryTe.trim()) {
      setError(t("summary.teLabel"));
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      const response = await fetch(`/api/grievances/${grievanceId}/summary`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summaryTe: summaryTe.trim(),
          summaryEn: summaryEn.trim() || undefined,
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(errorLabel(json.error?.code, locale));
      }
      router.refresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error && saveError.name === "Error"
          ? saveError.message
          : errorLabel("INTERNAL_ERROR", locale),
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">{t("summary.title")}</CardTitle>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleGenerate}
          disabled={isGenerating}
        >
          <Sparkles className="size-4" />
          {isGenerating ? t("summary.generating") : t("summary.generate")}
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="summary-te">{t("summary.teLabel")}</Label>
          <Textarea
            id="summary-te"
            value={summaryTe}
            onChange={(event) => setSummaryTe(event.target.value)}
            rows={2}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="summary-en">{t("summary.enLabel")}</Label>
          <Textarea
            id="summary-en"
            value={summaryEn}
            onChange={(event) => setSummaryEn(event.target.value)}
            rows={2}
          />
        </div>

        {error ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <Button type="button" onClick={handleSave} disabled={isSaving} className="w-fit">
          {isSaving ? t("summary.saving") : t("summary.save")}
        </Button>
      </CardContent>
    </Card>
  );
}
