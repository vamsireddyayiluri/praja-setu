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

interface Option {
  id: string;
  label: string;
}

export function FieldEnquiryAssignmentForm({
  grievanceId,
  officerOptions,
}: {
  grievanceId: string;
  officerOptions: Option[];
}) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [assignedOfficerId, setAssignedOfficerId] = useState("");
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!assignedOfficerId) {
      setError(t("fieldEnquiries.officerLabel"));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/grievances/${grievanceId}/field-enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedOfficerId,
          instructions: instructions.trim() || undefined,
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
        <CardTitle className="text-base">{t("fieldEnquiries.assignTitle")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="assign-field-officer">{t("fieldEnquiries.officerLabel")}</Label>
            <Select
              value={assignedOfficerId}
              onValueChange={(value) => setAssignedOfficerId(value ?? "")}
            >
              <SelectTrigger
                id="assign-field-officer"
                aria-label={t("fieldEnquiries.officerLabel")}
                className="w-full"
              >
                <SelectValue placeholder={t("fieldEnquiries.officerLabel")} />
              </SelectTrigger>
              <SelectContent>
                {officerOptions.map((officer) => (
                  <SelectItem key={officer.id} value={officer.id}>
                    {officer.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="field-enquiry-instructions">
              {t("fieldEnquiries.instructionsLabel")}
            </Label>
            <Textarea
              id="field-enquiry-instructions"
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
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
            {isSubmitting ? t("fieldEnquiries.assignSubmitting") : t("fieldEnquiries.assignSubmit")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
