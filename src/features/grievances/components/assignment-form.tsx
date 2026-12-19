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

export function AssignmentForm({
  grievanceId,
  isReassignment,
  groOptions,
  departmentOptions,
}: {
  grievanceId: string;
  isReassignment: boolean;
  groOptions: Option[];
  departmentOptions: Option[];
}) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [assignedGroId, setAssignedGroId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!assignedGroId) {
      setError(t("grievances.assignGroLabel"));
      return;
    }
    if (isReassignment && !reason.trim()) {
      setError(t("grievances.assignReasonRequiredHint"));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/grievances/${grievanceId}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedGroId,
          departmentId: departmentId || undefined,
          reason: reason.trim() || undefined,
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(errorLabel(json.error?.code, locale));
      }
      setReason("");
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
        <CardTitle className="text-base">
          {isReassignment ? t("grievances.reassignTitle") : t("grievances.assignTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="assign-gro">{t("grievances.assignGroLabel")}</Label>
            <Select value={assignedGroId} onValueChange={(value) => setAssignedGroId(value ?? "")}>
              <SelectTrigger
                id="assign-gro"
                aria-label={t("grievances.assignGroLabel")}
                className="w-full"
              >
                <SelectValue placeholder={t("grievances.assignGroLabel")} />
              </SelectTrigger>
              <SelectContent>
                {groOptions.map((gro) => (
                  <SelectItem key={gro.id} value={gro.id}>
                    {gro.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="assign-department">{t("grievances.assignDepartmentLabel")}</Label>
            <Select value={departmentId} onValueChange={(value) => setDepartmentId(value ?? "")}>
              <SelectTrigger
                id="assign-department"
                aria-label={t("grievances.assignDepartmentLabel")}
                className="w-full"
              >
                <SelectValue placeholder={t("grievances.assignDepartmentLabel")} />
              </SelectTrigger>
              <SelectContent>
                {departmentOptions.map((department) => (
                  <SelectItem key={department.id} value={department.id}>
                    {department.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="assign-reason">{t("grievances.assignReasonLabel")}</Label>
            <Textarea
              id="assign-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={2}
            />
            {isReassignment ? (
              <p className="text-muted-foreground text-xs">
                {t("grievances.assignReasonRequiredHint")}
              </p>
            ) : null}
          </div>

          {error ? (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" disabled={isSubmitting} className="w-fit">
            {isSubmitting ? t("grievances.assignSubmitting") : t("grievances.assignSubmit")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
