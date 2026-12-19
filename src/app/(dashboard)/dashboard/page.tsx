import { nextAction } from "@/lib/workflow/next-action";
import { loadFieldQueue } from "@/services/field-queue.service";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { getServerLocale } from "@/i18n/get-server-locale";
import { wording } from "@/i18n/labels";
import { ROLE_LABELS } from "@/config/roles";
import { translate } from "@/i18n/translations";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { grievanceQuery } from "@/services/work-queue.service";
import { parseQueueFilters } from "@/lib/workflow/queues";
import { formatIstDate } from "@/lib/utils/date";
import { formatStatusLabel } from "@/lib/utils/format-status";
import { getActivityLabel } from "@/lib/workflow/activity-labels";

export default async function DashboardPage() {
  const user = await requireUser();
  const locale = await getServerLocale();
  const w = (te: string, en: string) => wording(locale, te, en);
  const client = await createClient();
  type Item = { te: string; en: string; href: string; count: number | null };
  const sections: { title: string; items: Item[] }[] = [];
  const count = async (te: string, en: string, params: string): Promise<Item> => {
    const { query } = await grievanceQuery(
      client,
      parseQueueFilters(Object.fromEntries(new URLSearchParams(params))),
      user,
      true,
    );
    const result = await query;
    return { te, en, href: `/grievances?${params}`, count: result.error ? null : result.count };
  };
  if (user.roles.includes("mpdo"))
    sections.push({
      title: ROLE_LABELS.mpdo[locale],
      items: await Promise.all([
        count("మొత్తం ఫిర్యాదులు", "Total grievances", "queue=all"),
        count("కేటాయించాల్సినవి", "Pending assignments", "queue=unassigned"),
        count("గడువు దాటినవి", "Overdue", "queue=overdue"),
        count("మూడు రోజుల్లో గడువు", "Due within 3 days", "queue=due-soon"),
        count("ATR సమీక్షలు", "Pending ATR reviews", "queue=review"),
      ]),
    });
  if (user.roles.includes("departmental_gro"))
    sections.push({
      title: ROLE_LABELS.departmental_gro[locale],
      items: await Promise.all([
        count("నాకు కేటాయించినవి", "Assigned to me", "mine=1&queue=open"),
        count("ప్రాథమిక సమీక్ష", "Pending initial reviews", "mine=1&status=assigned"),
        count("క్షేత్ర విచారణలు", "Field enquiries", "mine=1&status=field_enquiry_assigned"),
        count("చర్యలు జరుగుతున్నవి", "Actions in progress", "mine=1&status=action_in_progress"),
        count("నా ATR ముసాయిదాలు", "My ATR drafts", "queue=drafts"),
        count("తిరిగి వచ్చినవి", "Returned for action", "mine=1&status=returned_for_action"),
      ]),
    });
  if (user.roles.includes("reviewer"))
    sections.push({
      title: ROLE_LABELS.reviewer[locale],
      items: await Promise.all([
        count("సమీక్షించాల్సిన ATRలు", "ATRs awaiting review", "queue=review"),
        count("పాత పెండింగ్ సమీక్షలు", "Oldest pending reviews", "queue=review"),
        count("స్పష్టత కోసం వేచి ఉన్నవి", "Awaiting clarification", "queue=clarification"),
        count("సమీక్షించిన ఫిర్యాదులు", "Reviewed grievances", "queue=reviewed"),
      ]),
    });
  if (user.roles.includes("panchayat_secretary")) {
    const fields = await loadFieldQueue(client, user, true);
    sections.push({
      title: ROLE_LABELS.panchayat_secretary[locale],
      items: [
        {
          te: "పెండింగ్ క్షేత్ర సందర్శనలు",
          en: "Pending field visits",
          href: "/field-enquiries?queue=pending&mine=1",
          count: fields.filter((f) => f.pending).length,
        },
        {
          te: "ఈ రోజు నమోదు చేసిన సందర్శనలు",
          en: "Visits recorded today",
          href: "/field-enquiries?queue=today&mine=1",
          count: fields.filter((f) => f.today).length,
        },
        {
          te: "గడువు దాటిన సందర్శనలు",
          en: "Overdue visits",
          href: "/field-enquiries?queue=overdue&mine=1",
          count: fields.filter((f) => f.overdue).length,
        },
        {
          te: "ఇటీవల సమర్పించినవి",
          en: "Submitted visits",
          href: "/field-enquiries?queue=submitted&mine=1",
          count: fields.filter((f) => f.status === "submitted").length,
        },
      ],
    });
  }
  const reviewer = user.roles.includes("reviewer");
  const { query } = await grievanceQuery(
    client,
    parseQueueFilters({
      queue: reviewer ? "review" : "open",
      mine: user.roles.length === 1 && user.roles.includes("departmental_gro") ? "1" : "",
    }),
    user,
  );
  const attention = await query
    .order(reviewer ? "review_submitted_at" : "due_at", { ascending: true, nullsFirst: false })
    .order("registered_at")
    .limit(10);
  const activity = await client
    .from("activity_logs")
    .select("id, grievance_id, action_type, created_at, description")
    .order("created_at", { ascending: false })
    .limit(8);
  const failed =
    sections.some((section) => section.items.some((item) => item.count === null)) ||
    attention.error ||
    activity.error;
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold">{translate(locale, "dashboard.title")}</h1>
        <p className="text-muted-foreground">
          {user.fullName} · {w("మీ తదుపరి పని", "Your next actions")}
        </p>
      </header>
      {failed && (
        <p role="alert" className="border-destructive rounded-lg border p-4">
          {w(
            "కొన్ని వివరాలు లోడ్ కాలేదు. పేజీని మళ్లీ తెరవండి; — అంటే సంఖ్య తెలియదు.",
            "Some data could not load. Reload; — means the count is unknown.",
          )}
        </p>
      )}
      {sections.map((section) => (
        <section key={section.title}>
          <h2 className="mb-3 text-lg font-semibold">{section.title}</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {section.items.map((item) => (
              <Link
                key={item.en}
                href={item.href}
                className="bg-card hover:border-primary focus-visible:outline-primary rounded-xl border p-4 focus-visible:outline-2"
              >
                <p className="text-muted-foreground text-sm">{w(item.te, item.en)}</p>
                <p className="mt-2 text-3xl font-semibold">{item.count ?? "—"}</p>
                <span className="text-primary text-sm">{w("జాబితా తెరవండి →", "Open queue →")}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
      {user.roles.includes("panchayat_secretary") && (
        <p className="text-muted-foreground text-sm">
          {w(
            "సందర్శన తేదీలు ముందుగా షెడ్యూల్ చేయబడవు. పెండింగ్ జాబితాలో ఫిర్యాదు లక్ష్య తేదీ దాటిన సందర్శనలను చూడవచ్చు.",
            "Visits are not scheduled in advance. The pending queue shows visits whose grievance target date has passed.",
          )}{" "}
          <Link className="text-primary underline" href="/field-enquiries?queue=overdue">
            {w("గడువు దాటిన సందర్శనలు →", "Overdue visits →")}
          </Link>
        </p>
      )}
      <Card>
        <CardHeader>
          <CardTitle>{w("ముందుగా శ్రద్ధ పెట్టాల్సినవి", "Needs attention first")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {attention.data?.map((item) => (
              <li key={item.id}>
                <Link
                  className="flex min-h-16 flex-wrap items-center justify-between gap-2 py-3"
                  href={
                    user.roles.length === 1 && user.roles[0] === "panchayat_secretary"
                      ? "/field-enquiries?queue=pending"
                      : `/grievances/${item.id}`
                  }
                >
                  <span>
                    <strong className="text-primary font-medium">{item.reference_number}</strong>
                    <span className="text-muted-foreground mt-1 block text-sm">
                      {(locale === "te"
                        ? (item.village_name_te ?? item.village_name)
                        : item.village_name) ?? "—"}{" "}
                      · {item.assigned_name ?? w("కేటాయించలేదు", "Unassigned")}
                    </span>
                    <span className="block text-sm">
                      {nextAction(item.status, user.roles, locale)}
                    </span>
                  </span>
                  <span>{formatStatusLabel(item.status, locale)}</span>
                  <span className="text-sm">
                    {item.due_at
                      ? formatIstDate(item.due_at, locale)
                      : w("లక్ష్య తేదీ లేదు", "No target date")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {!attention.error && !attention.data?.length && (
            <p>{w("ప్రస్తుతం పెండింగ్ పని లేదు.", "No pending work.")}</p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{w("ఇటీవలి కార్యకలాపాలు", "Recent activity")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {activity.data?.map((item) => (
              <li key={item.id}>
                <Link href={`/grievances/${item.grievance_id}`} className="block py-3 text-sm">
                  <span className="text-primary">
                    {getActivityLabel(item.action_type, (key) => translate(locale, key))}
                  </span>{" "}
                  · {formatIstDate(item.created_at, locale, true)}
                  <p className="text-muted-foreground break-words">{item.description}</p>
                </Link>
              </li>
            ))}
          </ul>
          {!activity.error && !activity.data?.length && (
            <p>{w("ఇంకా కార్యకలాపాలు లేవు.", "No activity yet.")}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
