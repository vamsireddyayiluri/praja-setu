"use client";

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
  const { t } = useLocale();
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
        throw new Error(json.error?.message ?? "Failed to assign field enquiry.");
      }
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Failed to assign field enquiry.",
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
            <Label>{t("fieldEnquiries.officerLabel")}</Label>
            <Select value={assignedOfficerId} onValueChange={(value) => setAssignedOfficerId(value ?? "")}>
              <SelectTrigger className="w-full">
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
