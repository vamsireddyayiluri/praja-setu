"use client";
import { useState } from "react";
import { useLocale } from "@/i18n/locale-context";
import { wording, errorLabel } from "@/i18n/labels";
import { Button } from "@/components/ui/button";
import type { ReviewCompletenessCheckOutput } from "@/lib/openai/types";
type Check = ReviewCompletenessCheckOutput & {
  fieldVisitCount: number;
  actionCount: number;
  evidenceCount: number;
};
export function ReviewCompleteness({ reportId }: { reportId: string }) {
  const { locale } = useLocale();
  const w = (te: string, en: string) => wording(locale, te, en);
  const [check, setCheck] = useState<Check | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function run() {
    setPending(true);
    setError("");
    setCheck(null);
    try {
      const response = await fetch(`/api/atr-reports/${reportId}/ai/completeness`, {
        method: "POST",
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        setError(errorLabel(json.error?.code, locale));
        return;
      }
      setCheck(json.data);
    } catch {
      setError(errorLabel("SERVICE_UNAVAILABLE", locale));
    } finally {
      setPending(false);
    }
  }
  return (
    <section
      className="bg-secondary/30 space-y-3 rounded-lg border p-4"
      aria-label={w("AI సమీక్ష సహాయం", "AI review assistance")}
    >
      <h3 className="font-semibold">{w("ATR సంపూర్ణత తనిఖీ", "ATR completeness check")}</h3>
      <p className="text-sm">
        {w(
          "ఇది సలహా మాత్రమే. AI ఫోటోలు లేదా పత్రాలను చదవదు; వాటి సూచన వివరాలు మాత్రమే చూస్తుంది. ఆధారాలను మీరే తెరిచి పరిశీలించండి. తుది నిర్ణయం మీదే.",
          "Advisory only. AI sees evidence references, not image or document contents. Open and inspect evidence yourself. You make the final decision.",
        )}
      </p>
      <Button type="button" variant="outline" onClick={run} disabled={pending}>
        {pending
          ? w("తనిఖీ జరుగుతోంది…", "Checking…")
          : w("AIతో లోపాలను తనిఖీ చేయండి", "Check for gaps with AI")}
      </Button>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      {check && (
        <div aria-live="polite" className="space-y-2 text-sm">
          <p>
            {w("సేవ్ చేసిన మూలాలు", "Saved sources")}: {check.fieldVisitCount} {w("సందర్శనలు", "visits")}{" "}
            · {check.actionCount} {w("చర్యలు", "actions")} · {check.evidenceCount}{" "}
            {w("ఆధారాలు", "evidence references")}
          </p>
          <p>
            {check.is_complete
              ? w(
                  "AIకి అదనపు లోపాలు కనిపించలేదు; ఇది ఆమోదం కాదు.",
                  "AI found no additional gaps; this is not an approval.",
                )
              : w("మరింత పరిశీలన అవసరమని AI సూచిస్తోంది.", "AI suggests further examination.")}
          </p>
          {[...check.missing_details, ...check.inconsistencies].map((item, i) => (
            <p key={i}>• {item}</p>
          ))}
          <p>{check.notes}</p>
        </div>
      )}
    </section>
  );
}
