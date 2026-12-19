import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { CurrentUser } from "@/lib/auth/session";
import { allRows } from "./grievance-context.service";
import { todayInIst } from "@/lib/utils/date";
import { ACTIVE_STATUSES } from "@/lib/workflow/queues";

export async function loadFieldQueue(
  client: SupabaseClient<Database>,
  user: CurrentUser,
  mine: boolean,
) {
  const enquiries = await allRows((from, to) => {
    const query = client
      .from("field_enquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to);
    return mine || (user.roles.length === 1 && user.roles[0] === "panchayat_secretary")
      ? query.eq("assigned_officer_id", user.id)
      : query;
  });
  const grievances = enquiries.length
    ? await allRows((from, to) =>
        client
          .from("grievances")
          .select("id, reference_number, issue_category, due_at, status")
          .in("id", [...new Set(enquiries.map((e) => e.grievance_id))])
          .order("id")
          .range(from, to),
      )
    : [];
  const todayVisits = await allRows((from, to) => {
    const query = client
      .from("field_visits")
      .select("field_enquiry_id")
      .eq("visit_date", todayInIst())
      .order("id")
      .range(from, to);
    return mine ? query.eq("visited_by", user.id) : query;
  });
  const byId = new Map(grievances.map((g) => [g.id, g]));
  const todayIds = new Set(todayVisits.map((v) => v.field_enquiry_id));
  return enquiries.map((enquiry) => ({
    ...enquiry,
    grievance: byId.get(enquiry.grievance_id),
    today: todayIds.has(enquiry.id),
    pending: ["assigned", "in_progress"].includes(enquiry.status),
    overdue:
      ["assigned", "in_progress"].includes(enquiry.status) &&
      !!byId.get(enquiry.grievance_id)?.due_at &&
      ACTIVE_STATUSES.includes(byId.get(enquiry.grievance_id)!.status) &&
      new Date(byId.get(enquiry.grievance_id)!.due_at!).getTime() < Date.now(),
  }));
}
