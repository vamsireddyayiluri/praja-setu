import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { ApiError } from "@/lib/utils/api-response";

export async function allRows<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 500) {
    const result = await fetchPage(from, from + 499);
    if (result.error)
      throw new ApiError("SERVICE_UNAVAILABLE", "Source records could not be loaded.");
    rows.push(...(result.data ?? []));
    if ((result.data ?? []).length < 500) return rows;
  }
}
export async function loadGrievanceContext(client: SupabaseClient<Database>, id: string) {
  const { data: grievance, error } = await client
    .from("grievances")
    .select("id, original_complaint_te, status")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new ApiError("SERVICE_UNAVAILABLE", "Source unavailable.");
  if (!grievance) throw new ApiError("NOT_FOUND", "Record unavailable.");
  const [enquiries, actions, attachments, reports, reviews] = await Promise.all([
    allRows((from, to) =>
      client.from("field_enquiries").select("*").eq("grievance_id", id).order("id").range(from, to),
    ),
    allRows((from, to) =>
      client
        .from("action_records")
        .select("*")
        .eq("grievance_id", id)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    allRows((from, to) =>
      client
        .from("attachments")
        .select("*")
        .eq("grievance_id", id)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    allRows((from, to) =>
      client
        .from("atr_reports")
        .select("*")
        .eq("grievance_id", id)
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    allRows((from, to) =>
      client
        .from("review_decisions")
        .select("*")
        .eq("grievance_id", id)
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
  ]);
  const visits = enquiries.length
    ? await allRows((from, to) =>
        client
          .from("field_visits")
          .select("*")
          .in(
            "field_enquiry_id",
            enquiries.map((e) => e.id),
          )
          .order("created_at")
          .order("id")
          .range(from, to),
      )
    : [];
  return { grievance, enquiries, actions, attachments, reports, reviews, visits };
}
