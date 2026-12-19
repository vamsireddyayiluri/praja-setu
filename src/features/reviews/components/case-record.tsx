import Link from "next/link";
import Image from "next/image";
import type { Locale } from "@/i18n/translations";
import { wording } from "@/i18n/labels";
import { formatIstDate } from "@/lib/utils/date";
import type { loadGrievanceContext } from "@/services/grievance-context.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EvidenceUpload } from "@/features/field-enquiries/components/evidence-upload";

export function CaseRecord({
  context,
  locale,
  userId,
}: {
  context: Awaited<ReturnType<typeof loadGrievanceContext>>;
  locale: Locale;
  userId: string;
}) {
  const w = (te: string, en: string) => wording(locale, te, en);
  return (
    <section
      aria-label={w("పూర్తి ఫిర్యాదు రికార్డు", "Complete grievance record")}
      className="flex flex-col gap-4"
    >
      <h2 className="text-xl font-semibold">
        {w("ఆధారాలు మరియు గత నిర్ణయాలు", "Sources and previous decisions")}
      </h2>
      {context.enquiries.length > 0 && (
        <nav className="flex flex-wrap gap-3" aria-label={w("విచారణ రికార్డులు", "Enquiry records")}>
          {context.enquiries.map((enquiry) => (
            <Link
              className="bg-card text-primary min-h-11 rounded-lg border p-3 text-sm underline"
              key={enquiry.id}
              href={`/field-enquiries/${enquiry.id}`}
            >
              {w("విచారణ తెరవండి", "Open enquiry")} · {formatIstDate(enquiry.created_at, locale)}
            </Link>
          ))}
        </nav>
      )}
      <Card>
        <CardHeader>
          <CardTitle>{w("క్షేత్ర విచారణ వివరాలు", "Field enquiry findings")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!context.visits.length && (
            <p>
              {w(
                "క్షేత్ర నివేదిక లేదు. విచారణ అవసరాన్ని అధికారి నిర్ణయిస్తారు.",
                "No field report. The officer determines whether an enquiry is needed.",
              )}
            </p>
          )}
          {context.visits.map((visit) => (
            <article key={visit.id} className="space-y-2 border-l-2 pl-3">
              <Link
                className="text-primary underline"
                href={`/field-enquiries/${visit.field_enquiry_id}`}
              >
                {formatIstDate(visit.visit_date, locale)}
              </Link>
              <p className="whitespace-pre-wrap">{visit.observations_te}</p>
              {visit.cause_identified && (
                <p>
                  {w("కారణం", "Cause")}: {visit.cause_identified}
                </p>
              )}
              {visit.action_recommended && (
                <p>
                  {w("సిఫారసు", "Recommendation")}: {visit.action_recommended}
                </p>
              )}
              {visit.follow_up_required && <p>{w("తదుపరి చర్య అవసరం", "Follow-up required")}</p>}
              {visit.visited_by === userId && (
                <EvidenceUpload visitId={visit.id} grievanceId={context.grievance.id} />
              )}
            </article>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            {w("శాఖ చర్యలు మరియు మధ్యంతర జవాబులు", "Departmental actions and interim replies")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {!context.actions.length && <p>{w("ఇంకా చర్యలు నమోదు కాలేదు.", "No actions recorded.")}</p>}
          {context.actions.map((action) => (
            <article key={action.id} className="border-l-2 pl-3">
              <p className="text-muted-foreground text-sm">
                {formatIstDate(action.created_at, locale, true)} ·{" "}
                {action.action_type === "action_taken"
                  ? w("తీసుకున్న చర్య", "Action taken")
                  : w("మధ్యంతర జవాబు", "Interim reply")}
              </p>
              <p className="whitespace-pre-wrap">{action.description_te}</p>
              {action.outstanding_dependency && (
                <p>
                  {w("పెండింగ్ ఆధారపడిన పని", "Outstanding dependency")}: {action.outstanding_dependency}
                </p>
              )}
            </article>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{w("ఫోటోలు మరియు పత్ర ఆధారాలు", "Photographs and documents")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {!context.attachments.length && <p>{w("ఇంకా ఆధారాలు లింక్ కాలేదు.", "No evidence linked.")}</p>}
          {context.attachments.map((file) => (
            <article key={file.id} className="min-w-0 rounded-lg border p-3">
              {file.mime_type.startsWith("image/") && (
                <Image
                  unoptimized
                  src={`/api/attachments/${file.id}/view`}
                  width={800}
                  height={600}
                  alt={file.file_name}
                  className="mb-2 max-h-64 w-full rounded object-contain"
                />
              )}
              <a
                href={`/api/attachments/${file.id}/view`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary break-all underline"
              >
                {file.file_name} ↗
              </a>
              <p className="text-muted-foreground text-xs">
                {formatIstDate(file.created_at, locale, true)} ·{" "}
                {Math.ceil(file.file_size_bytes / 1024)} KB
              </p>
            </article>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{w("ATR రికార్డులు", "ATR records")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!context.reports.length && <p>{w("ఇంకా ATR లేదు.", "No ATR yet.")}</p>}
          {context.reports.map((report) => (
            <details
              key={report.id}
              open={
                report.status === "submitted" &&
                !context.reviews.some((review) => review.atr_report_id === report.id)
              }
              className="rounded-lg border p-3"
            >
              <summary className="cursor-pointer font-medium break-words">
                {report.status === "draft"
                  ? w("ముసాయిదా", "Draft")
                  : w("సమర్పించిన ATR", "Submitted ATR")}{" "}
                · {formatIstDate(report.created_at, locale, true)}
              </summary>
              <dl className="mt-3 space-y-3">
                {[
                  [w("ఫిర్యాదు సారాంశం", "Complaint summary"), report.complaint_summary_te],
                  [w("విచారణ ఫలితాలు", "Enquiry findings"), report.enquiry_findings_te],
                  [w("చర్యలు", "Actions taken"), report.actions_taken_te],
                  [w("ఫలితం", "Outcome"), report.resolution_outcome_te],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-muted-foreground text-sm font-medium">{label}</dt>
                    <dd className="whitespace-pre-wrap">{value || "—"}</dd>
                  </div>
                ))}
                <div>
                  <dt>{w("పెండింగ్ చర్యలు", "Pending actions")}</dt>
                  <dd>{report.pending_actions.join("; ") || "—"}</dd>
                </div>
              </dl>
            </details>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{w("గత సమీక్ష నిర్ణయాలు", "Previous review decisions")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {!context.reviews.length && <p>{w("ఇంకా నిర్ణయాలు లేవు.", "No decisions yet.")}</p>}
          {context.reviews.map((review) => (
            <article key={review.id} className="border-l-2 pl-3">
              <p>
                {
                  {
                    approved: w("ముగింపుకు ఆమోదం", "Closure approved"),
                    rejected: w("ముగింపు తిరస్కరణ", "Closure rejected"),
                    returned_for_action: w("చర్య కోసం తిరిగి పంపారు", "Returned for action"),
                    transferred: w("బదిలీ", "Transferred"),
                    escalated: w("పైస్థాయికి పంపారు", "Escalated"),
                  }[review.decision]
                }
              </p>
              <p className="text-muted-foreground text-xs">
                {formatIstDate(review.created_at, locale, true)}
              </p>
              <p className="whitespace-pre-wrap">{review.reason}</p>
              {review.destination_authority && <p>{review.destination_authority}</p>}
            </article>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}
