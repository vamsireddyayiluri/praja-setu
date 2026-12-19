import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { getServerLocale } from "@/i18n/get-server-locale";
import { wording, categoryLabel } from "@/i18n/labels";
import { formatIstDate } from "@/lib/utils/date";
import { formatStatusLabel } from "@/lib/utils/format-status";
import { loadFieldQueue } from "@/services/field-queue.service";
import { PAGE_SIZE } from "@/lib/workflow/queues";

export default async function FieldEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const locale = await getServerLocale();
  const w = (te: string, en: string) => wording(locale, te, en);
  const params = await searchParams;
  const queue = typeof params.queue === "string" ? params.queue : "pending";
  const page = Math.max(1, Number.parseInt(String(params.page ?? "1"), 10) || 1);
  const mine =
    params.mine === "1" || (user.roles.length === 1 && user.roles[0] === "panchayat_secretary");
  const rows = await loadFieldQueue(await createClient(), user, mine);
  const filtered = rows.filter((row) =>
    queue === "pending"
      ? row.pending
      : queue === "overdue"
        ? row.overdue
        : queue === "today"
          ? row.today
          : queue === "submitted"
            ? row.status === "submitted"
            : true,
  );
  const href = (q: string, p = 1) =>
    "/field-enquiries?" + new URLSearchParams({ queue: q, page: String(p), mine: mine ? "1" : "" });
  const queues: [string, string, string][] = [
    ["pending", "పెండింగ్", "Pending"],
    ["overdue", "గడువు దాటినవి", "Overdue"],
    ["today", "ఈ రోజు నమోదు చేసినవి", "Recorded today"],
    ["submitted", "సమర్పించినవి", "Submitted"],
    ["all", "అన్నీ", "All"],
  ];
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">{w("క్షేత్ర విచారణలు", "Field enquiries")}</h1>
      <nav className="flex flex-wrap gap-2" aria-label={w("విచారణ వడపోతలు", "Enquiry filters")}>
        {queues.map(([value, te, en]) => (
          <Link
            aria-current={queue === value ? "page" : undefined}
            key={value}
            href={href(value)}
            className={`min-h-11 rounded-md border px-3 py-3 text-sm ${queue === value ? "bg-primary text-primary-foreground" : "bg-card"}`}
          >
            {w(te, en)}
          </Link>
        ))}
      </nav>
      <p className="text-muted-foreground text-sm">
        {w(
          "గడువు అనేది ఫిర్యాదు లక్ష్య తేదీ. సందర్శనకు ప్రత్యేక షెడ్యూల్ తేదీ లేదు.",
          "Overdue refers to the grievance target date. Visits have no separate scheduled date.",
        )}
      </p>
      <p>
        {w("మొత్తం", "Total")}: {filtered.length}
      </p>
      <div className="grid gap-3 lg:grid-cols-2">
        {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((row) => (
          <Link
            key={row.id}
            href={`/field-enquiries/${row.id}`}
            className="bg-card hover:border-primary space-y-2 rounded-xl border p-4"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <strong className="text-primary">{row.grievance?.reference_number ?? "—"}</strong>
              <span className="text-sm">{formatStatusLabel(row.status, locale)}</span>
            </div>
            <p>{categoryLabel(row.grievance?.issue_category ?? "—", locale)}</p>
            {row.instructions && <p className="text-sm whitespace-pre-wrap">{row.instructions}</p>}
            <p className="text-muted-foreground text-sm">
              {w("లక్ష్య తేదీ", "Target date")}:{" "}
              {row.grievance?.due_at ? formatIstDate(row.grievance.due_at, locale) : "—"}
            </p>
            <p className="text-primary text-sm">{w("విచారణ తెరవండి →", "Open enquiry →")}</p>
          </Link>
        ))}
      </div>
      {!filtered.length && (
        <p className="rounded-lg border p-5">
          {w("ఈ జాబితాలో విచారణలు లేవు.", "No enquiries in this queue.")}
        </p>
      )}
      <nav className="flex gap-3" aria-label={w("పేజీలు", "Pagination")}>
        {page > 1 && (
          <Link className="min-h-11 rounded border p-3" href={href(queue, page - 1)}>
            {w("← ముందు", "← Previous")}
          </Link>
        )}
        {page * PAGE_SIZE < filtered.length && (
          <Link className="min-h-11 rounded border p-3" href={href(queue, page + 1)}>
            {w("తదుపరి →", "Next →")}
          </Link>
        )}
      </nav>
    </div>
  );
}
