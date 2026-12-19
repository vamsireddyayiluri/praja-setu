// Authenticated, fixture-only verification helper; uses the same versioned RPC as the app.
export async function saveFixtureDraft(client, grievanceId, content) {
  const current = await client
    .from("atr_reports")
    .select("updated_at")
    .eq("grievance_id", grievanceId)
    .eq("status", "draft")
    .maybeSingle();
  if (current.error) throw current.error;
  const result = await client.rpc("save_atr_draft", {
    p_grievance_id: grievanceId,
    p_content: content,
    p_expected_updated_at: current.data?.updated_at ?? null,
  });
  if (result.error || !result.data) throw result.error ?? new Error("Draft missing");
  return result.data;
}
