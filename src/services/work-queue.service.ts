import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { CurrentUser } from "@/lib/auth/session";
import { ACTIVE_STATUSES, parseQueueFilters, queueDates } from "@/lib/workflow/queues";
type Client = SupabaseClient<Database>;
export type QueueFilters = ReturnType<typeof parseQueueFilters>;
export async function grievanceQuery(
  client: Client,
  filters: QueueFilters,
  user: CurrentUser,
  countOnly = false,
) {
  const query = client
    .from("grievance_queue")
    .select(
      "id, reference_number, issue_category, status, registered_at, due_at, assigned_gro_id, village_name, village_name_te, assigned_name",
      { count: "exact", head: countOnly },
    );
  const dates = queueDates();
  if (filters.q) query.ilike("reference_number", `%${filters.q}%`);
  if (filters.status) query.eq("status", filters.status);
  if (filters.mine) query.eq("assigned_gro_id", user.id);
  if (["open", "overdue", "due-soon"].includes(filters.queue)) query.in("status", ACTIVE_STATUSES);
  if (filters.queue === "unassigned") query.eq("status", "registered").is("assigned_gro_id", null);
  if (filters.queue === "overdue") query.lt("due_at", dates.now);
  if (filters.queue === "due-soon") query.gte("due_at", dates.now).lte("due_at", dates.soon);
  if (filters.queue === "review") query.eq("status", "atr_submitted");
  if (filters.queue === "clarification") query.eq("status", "awaiting_clarification");
  if (filters.queue === "drafts") query.eq("has_own_draft", true);
  if (filters.queue === "reviewed") query.not("last_reviewed_at", "is", null);
  return { query };
}
