import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getActivityIcon, getActivityLabel } from "@/lib/workflow/activity-labels";
import { formatIstDate } from "@/lib/utils/date";
import { formatStatusLabel } from "@/lib/utils/format-status";
import { translate, type Locale } from "@/i18n/translations";

export interface ActivityLogEntry {
  id: string;
  actionType: string;
  previousStatus: string | null;
  newStatus: string | null;
  description: string | null;
  createdAt: string;
  actorName: string | null;
}

/**
 * Polished, chronological activity timeline for a grievance: one icon per
 * action type (src/lib/workflow/activity-labels.ts), a translated label,
 * a before/after status badge pair when the action changed status, the
 * actor and timestamp, and any recorded description. A Server Component —
 * no client-side interactivity is needed, so it takes `locale` directly
 * rather than requiring a Client Component wrapper via useLocale().
 */
export function ActivityTimeline({ entries, locale }: { entries: ActivityLogEntry[]; locale: Locale }) {
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("grievances.activityTitle")}</CardTitle>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("grievances.activityEmpty")}</p>
        ) : (
          <ol className="flex flex-col gap-5">
            {entries.map((entry) => {
              const Icon = getActivityIcon(entry.actionType);
              return (
                <li key={entry.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    <span className="mt-1 w-px flex-1 bg-border" aria-hidden="true" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 pb-1 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{getActivityLabel(entry.actionType, t)}</span>
                      {entry.previousStatus && entry.newStatus ? (
                        <span className="flex items-center gap-1 text-xs">
                          <Badge variant="outline">{formatStatusLabel(entry.previousStatus, locale)}</Badge>
                          <span aria-hidden="true">&rarr;</span>
                          <Badge variant="outline">{formatStatusLabel(entry.newStatus, locale)}</Badge>
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
                      <span>{formatIstDate(entry.createdAt, locale, true)}</span>
                      {entry.actorName ? <span>&middot; {entry.actorName}</span> : null}
                    </div>
                    {entry.description ? (
                      <p className="whitespace-pre-wrap text-muted-foreground">{entry.description}</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
