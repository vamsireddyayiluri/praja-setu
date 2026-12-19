import Link from "next/link";
import { AlertCircle, FileText } from "lucide-react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getServerLocale } from "@/i18n/get-server-locale";
import { translate } from "@/i18n/translations";
import { isSupabaseConfigured } from "@/config/env";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/guards";
import { formatIstDate } from "@/lib/utils/date";
import { formatStatusLabel } from "@/lib/utils/format-status";

export default async function GrievancesPage() {
  await requireUser();
  const locale = await getServerLocale();
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

  if (!isSupabaseConfigured()) {
    return (
      <Alert>
        <AlertCircle />
        <AlertTitle>{t("grievances.notConfigured")}</AlertTitle>
      </Alert>
    );
  }

  const supabase = await createClient();
  const [{ data: grievances, error }, { data: profiles }] = await Promise.all([
    supabase
      .from("grievances")
      .select("id, reference_number, issue_category, status, registered_at, assigned_gro_id")
      .order("registered_at", { ascending: false })
      .limit(50),
    supabase.from("profiles").select("id, full_name"),
  ]);

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>{t("grievances.error")}</AlertTitle>
      </Alert>
    );
  }

  const profileNameById = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name]));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("grievances.title")}</h1>

      {!grievances || grievances.length === 0 ? (
        <Alert>
          <FileText />
          <AlertTitle>{t("grievances.empty")}</AlertTitle>
        </Alert>
      ) : (
        <>
        <div className="grid gap-3 md:hidden">
          {grievances.map((grievance) => <Link key={grievance.id} href={`/grievances/${grievance.id}`} className="block rounded-lg border bg-card p-4 hover:border-primary">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold text-primary">{grievance.reference_number}</span><Badge variant="outline">{formatStatusLabel(grievance.status, locale)}</Badge></div>
            <p className="mt-2 break-words text-sm">{grievance.issue_category}</p>
            <p className="mt-2 text-sm text-muted-foreground">{grievance.assigned_gro_id ? (profileNameById.get(grievance.assigned_gro_id) ?? t("grievances.unassigned")) : t("grievances.unassigned")} · {formatIstDate(grievance.registered_at, locale)}</p>
          </Link>)}
        </div>
        <div className="hidden md:block"><Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("grievances.reference")}</TableHead>
              <TableHead>{t("grievances.status")}</TableHead>
              <TableHead>{t("grievances.category")}</TableHead>
              <TableHead>{t("grievances.assignedGro")}</TableHead>
              <TableHead>{t("grievances.registeredDate")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {grievances.map((grievance) => (
              <TableRow key={grievance.id}>
                <TableCell>
                  <Link
                    href={`/grievances/${grievance.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {grievance.reference_number}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{formatStatusLabel(grievance.status, locale)}</Badge>
                </TableCell>
                <TableCell>{grievance.issue_category}</TableCell>
                <TableCell>
                  {grievance.assigned_gro_id
                    ? (profileNameById.get(grievance.assigned_gro_id) ?? t("grievances.unassigned"))
                    : t("grievances.unassigned")}
                </TableCell>
                <TableCell>{formatIstDate(grievance.registered_at, locale)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table></div></>
      )}
    </div>
  );
}
