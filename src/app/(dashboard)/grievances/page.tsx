import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { getServerLocale } from "@/i18n/get-server-locale";
import { wording, categoryLabel } from "@/i18n/labels";
import { formatIstDate } from "@/lib/utils/date";
import { formatStatusLabel } from "@/lib/utils/format-status";
import { ALL_STATUSES, PAGE_SIZE, parseQueueFilters } from "@/lib/workflow/queues";
import { grievanceQuery } from "@/services/work-queue.service";
import { nextAction } from "@/lib/workflow/next-action";

export default async function GrievancesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const locale = await getServerLocale();
  const w = (te: string, en: string) => wording(locale, te, en);
  const filters = parseQueueFilters(await searchParams);
  const client = await createClient();
  const { query } = await grievanceQuery(client, filters, user);
  const { data, error, count } = await query
    .order(
      filters.queue === "review"
        ? "review_submitted_at"
        : filters.queue === "reviewed"
          ? "last_reviewed_at"
          : "due_at",
      { ascending: filters.queue !== "reviewed", nullsFirst: false },
    )
    .order("registered_at")
    .order("id")
    .range((filters.page - 1) * PAGE_SIZE, filters.page * PAGE_SIZE - 1);
  const pageLink = (page: number) =>
    "/grievances?" +
    new URLSearchParams({
      queue: filters.queue,
      q: filters.q,
      status: filters.status ?? "",
      mine: filters.mine ? "1" : "",
      page: String(page),
    });
  const queues: [string, string, string][] = [
    ["all", "అన్నీ", "All"],
    ["open", "పెండింగ్", "Open"],
    ["unassigned", "కేటాయించాల్సినవి", "Unassigned"],
    ["overdue", "గడువు దాటినవి", "Overdue"],
    ["due-soon", "గడువు సమీపంలో", "Due soon"],
    ["review", "ATR సమీక్ష", "ATR review"],
    ["drafts", "నా ముసాయిదాలు", "My drafts"],
    ["clarification", "స్పష్టత", "Clarification"],
    ["reviewed", "సమీక్షించినవి", "Reviewed"],
  ];
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-semibold">{w("ఫిర్యాదులు", "Grievances")}</h1>
      <form className="bg-card grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm">
          {w("సూచన సంఖ్య", "Reference number")}
          <input
            className="bg-background mt-1 min-h-11 w-full rounded-md border px-3"
            name="q"
            defaultValue={filters.q}
            placeholder="DEMO-GRV-…"
          />
        </label>
        <label className="text-sm">
          {w("పని జాబితా", "Work queue")}
          <select
            name="queue"
            defaultValue={filters.queue}
            className="bg-background mt-1 min-h-11 w-full rounded-md border px-2"
          >
            {queues.map(([id, te, en]) => (
              <option key={id} value={id}>
                {w(te, en)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          {w("దశ", "Status")}
          <select
            name="status"
            defaultValue={filters.status ?? ""}
            className="bg-background mt-1 min-h-11 w-full rounded-md border px-2"
          >
            <option value="">{w("అన్ని దశలు", "All statuses")}</option>
            {ALL_STATUSES.map((status) => (
              <option key={status} value={status}>
                {formatStatusLabel(status, locale)}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="mine" value="1" defaultChecked={filters.mine} />
            {w("నాకు కేటాయించినవి", "Assigned to me")}
          </label>
          <button
            className="bg-primary text-primary-foreground min-h-11 rounded-md px-4"
            type="submit"
          >
            {w("వెతకండి", "Search")}
          </button>
          <Link className="text-primary py-3 text-sm underline" href="/grievances">
            {w("తొలగించండి", "Reset")}
          </Link>
        </div>
      </form>
      {error ? (
        <p role="alert">
          {w("జాబితా లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి.", "The queue could not load. Please retry.")}
        </p>
      ) : (
        <>
          <p className="text-muted-foreground text-sm">
            {w("మొత్తం", "Total")}: {count ?? 0} · {w("పేజీ", "Page")} {filters.page} /{" "}
            {Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))}
          </p>
          <div className="grid gap-3 lg:grid-cols-2">
            {data?.map((item) => (
              <Link
                key={item.id}
                href={`/grievances/${item.id}`}
                className="bg-card hover:border-primary rounded-xl border p-4"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <strong className="text-primary">{item.reference_number}</strong>
                  <span className="bg-secondary rounded-md px-2 py-1 text-xs">
                    {formatStatusLabel(item.status, locale)}
                  </span>
                </div>
                <p className="mt-2">{categoryLabel(item.issue_category, locale)}</p>
                <p className="text-muted-foreground mt-2 text-sm">
                  {w("లక్ష్య తేదీ", "Target date")}:{" "}
                  {item.due_at ? formatIstDate(item.due_at, locale) : "—"}
                </p>
                <p className="mt-2 text-sm">{nextAction(item.status, user.roles, locale)}</p>
              </Link>
            ))}
          </div>
          {!data?.length && (
            <p className="rounded-xl border p-6">
              {w("ఈ వడపోతలకు ఫిర్యాదులు లేవు.", "No grievances match these filters.")}
            </p>
          )}
          <nav aria-label={w("పేజీలు", "Pagination")} className="flex gap-4">
            {filters.page > 1 && (
              <Link className="min-h-11 rounded border px-4 py-3" href={pageLink(filters.page - 1)}>
                {w("← ముందు", "← Previous")}
              </Link>
            )}
            {filters.page * PAGE_SIZE < (count ?? 0) && (
              <Link className="min-h-11 rounded border px-4 py-3" href={pageLink(filters.page + 1)}>
                {w("తదుపరి →", "Next →")}
              </Link>
            )}
          </nav>
        </>
      )}
    </div>
  );
}
