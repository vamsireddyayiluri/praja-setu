/**
 * Cheap, universal readability formatting for the raw grievance_status
 * enum values (e.g. "under_review" -> "Under review"). This is not a
 * translation — PrajaSetu's status vocabulary is deliberately presented in
 * English/transliterated form everywhere it appears (see
 * WORKFLOW_AND_STATE_MODEL.md: "These are PrajaSetu application statuses"),
 * so a full Telugu status dictionary is out of scope here; this just
 * avoids showing raw snake_case to officers.
 */
export function formatStatusLabel(status: string): string {
  const spaced = status.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
