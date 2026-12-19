"use client";
import { useState } from "react";
import { useLocale } from "@/i18n/locale-context";
import { wording, errorLabel } from "@/i18n/labels";
import { Button } from "@/components/ui/button";
import type { FieldNoteStructuringOutput } from "@/lib/openai/types";

export function FieldNoteAssist({
  enquiryId,
  onApply,
}: {
  enquiryId: string;
  onApply: (draft: FieldNoteStructuringOutput) => void;
}) {
  const { locale } = useLocale();
  const w = (te: string, en: string) => wording(locale, te, en);
  const [notes, setNotes] = useState("");
  const [draft, setDraft] = useState<FieldNoteStructuringOutput | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function generate() {
    setPending(true);
    setError("");
    setDraft(null);
    try {
      const response = await fetch(`/api/field-enquiries/${enquiryId}/ai/structure`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        setError(errorLabel(json.error?.code, locale));
        return;
      }
      setDraft(json.data);
    } catch {
      setError(errorLabel("SERVICE_UNAVAILABLE", locale));
    } finally {
      setPending(false);
    }
  }
  return (
    <section
      className="bg-secondary/30 space-y-3 rounded-lg border p-4"
      aria-label={w("క్షేత్ర నోట్లకు AI సహాయం", "AI field-note assistance")}
    >
      <h3 className="font-semibold">{w("మీ నోట్లను క్రమబద్ధీకరించండి", "Structure your field notes")}</h3>
      <p className="text-muted-foreground text-sm">
        {w(
          "మీరు గమనించిన వివరాలనే రాయండి. AI సూచనలను పరిశీలించి, కింది ఫారంలో సవరించి సమర్పించండి.",
          "Write only what you observed. Review suggestions, then edit the fields below before submitting.",
        )}
      </p>
      <label className="block text-sm">
        {w("మీ అసలు క్షేత్ర నోట్లు", "Your original field notes")}
        <textarea
          className="bg-background mt-1 w-full rounded-md border p-3"
          rows={4}
          maxLength={4000}
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setDraft(null);
          }}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={generate} disabled={pending || !notes.trim()}>
          {pending ? w("సిద్ధమవుతోంది…", "Structuring…") : w("AIతో క్రమబద్ధీకరించండి", "Structure with AI")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!notes.trim()}
          onClick={() =>
            onApply({
              observations: [notes],
              cause_identified: null,
              action_recommended: null,
              follow_up_required: false,
              missing_information: [],
            })
          }
        >
          {w("అసలు నోట్లను ఉపయోగించండి", "Use original notes manually")}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      {draft && (
        <div className="space-y-2 border-t pt-3">
          <p className="font-medium">
            {w("AI ముసాయిదా — మీ నిర్ధారణ అవసరం", "AI draft — your review required")}
          </p>
          <ul className="list-inside list-disc text-sm">
            {draft.observations.map((value, i) => (
              <li key={i}>{value}</li>
            ))}
          </ul>
          <p className="text-sm">{draft.cause_identified}</p>
          <p className="text-sm">{draft.action_recommended}</p>
          {draft.missing_information.length > 0 && (
            <p className="text-sm">
              {w("లేని వివరాలు", "Missing information")}: {draft.missing_information.join("; ")}
            </p>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onApply(draft);
              setDraft(null);
            }}
          >
            {w("ఫారంలో చేర్చి సవరించండి", "Apply to form and edit")}
          </Button>
        </div>
      )}
    </section>
  );
}
