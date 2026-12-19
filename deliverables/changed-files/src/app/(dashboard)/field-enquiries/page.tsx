import Link from "next/link";
import { AlertCircle, ClipboardList } from "lucide-react";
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

export default async function FieldEnquiriesPage() {
  const user = await requireUser();
  const locale = await getServerLocale();
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

  if (!isSupabaseConfigured()) {
    return (
      <Alert>
        <AlertCircle />
        <AlertTitle>{t("fieldEnquiries.notConfigured")}</AlertTitle>
      </Alert>
    );
  }

  const supabase = await createClient();
  const { data: fieldEnquiries, error } = await supabase
    .from("field_enquiries")
    .select("id, status, instructions, created_at, grievance_id")
    .eq("assigned_officer_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>{t("fieldEnquiries.error")}</AlertTitle>
      </Alert>
    );
  }

  const grievanceIds = [...new Set((fieldEnquiries ?? []).map((enquiry) => enquiry.grievance_id))];
  const { data: grievances } =
    grievanceIds.length > 0
      ? await supabase.from("grievances").select("id, reference_number, issue_category").in("id", grievanceIds)
      : { data: [] };
  const grievanceById = new Map((grievances ?? []).map((grievance) => [grievance.id, grievance]));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("fieldEnquiries.title")}</h1>

      {!fieldEnquiries || fieldEnquiries.length === 0 ? (
        <Alert>
          <ClipboardList />
          <AlertTitle>{t("fieldEnquiries.empty")}</AlertTitle>
        </Alert>
      ) : (
        <>
        <div className="grid gap-3 md:hidden">
          {fieldEnquiries.map((enquiry) => {
            const grievance = grievanceById.get(enquiry.grievance_id);
            return <Link key={enquiry.id} href={`/field-enquiries/${enquiry.id}`} className="block rounded-lg border bg-card p-4 hover:border-primary">
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold text-primary">{grievance?.reference_number ?? "—"}</span><Badge variant="outline">{formatStatusLabel(enquiry.status, locale)}</Badge></div>
              <p className="mt-2 break-words text-sm">{grievance?.issue_category ?? "—"}</p>
              {enquiry.instructions ? <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{enquiry.instructions}</p> : null}
              <p className="mt-3 text-sm font-medium text-primary">{locale === "te" ? "విచారణ తెరవండి →" : "Open enquiry →"}</p>
            </Link>;
          })}
        </div>
        <div className="hidden md:block"><Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("grievances.reference")}</TableHead>
              <TableHead>{t("grievances.category")}</TableHead>
              <TableHead>{t("fieldEnquiries.status")}</TableHead>
              <TableHead>{t("grievances.registeredDate")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fieldEnquiries.map((enquiry) => {
              const grievance = grievanceById.get(enquiry.grievance_id);
              return (
                <TableRow key={enquiry.id}>
                  <TableCell>
                    <Link
                      href={`/field-enquiries/${enquiry.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {grievance?.reference_number ?? enquiry.grievance_id}
                    </Link>
                  </TableCell>
                  <TableCell>{grievance?.issue_category ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{formatStatusLabel(enquiry.status, locale)}</Badge>
                  </TableCell>
                  <TableCell>{formatIstDate(enquiry.created_at, locale)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table></div></>
      )}
    </div>
  );
}
