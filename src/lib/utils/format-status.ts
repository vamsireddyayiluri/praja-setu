import type { Locale } from "@/i18n/translations";

const labels: Record<string, [string, string]> = {
  registered: ["Registered", "నమోదైంది"],
  assigned: ["Assigned", "కేటాయించబడింది"],
  under_review: ["Under review", "పరిశీలనలో ఉంది"],
  awaiting_clarification: ["Awaiting clarification", "స్పష్టత కోసం ఎదురుచూస్తోంది"],
  field_enquiry_assigned: ["Field enquiry assigned", "క్షేత్ర విచారణ కేటాయించబడింది"],
  action_in_progress: ["Action in progress", "చర్య పురోగతిలో ఉంది"],
  atr_submitted: ["ATR submitted", "ATR సమర్పించబడింది"],
  returned_for_action: ["Returned for action", "తదుపరి చర్యకు తిరిగి పంపబడింది"],
  transferred: ["Transferred", "బదిలీ చేయబడింది"],
  escalated: ["Escalated", "ఉన్నతాధికారులకు పంపబడింది"],
  closed: ["Closed", "మూసివేయబడింది"],
  in_progress: ["In progress", "పురోగతిలో ఉంది"],
  submitted: ["Submitted", "సమర్పించబడింది"],
  cancelled: ["Cancelled", "రద్దు చేయబడింది"],
};

export function formatStatusLabel(status: string, locale: Locale = "en"): string {
  const label = labels[status];
  if (label) return label[locale === "te" ? 1 : 0];
  if (locale === "te") return "స్థితి అందుబాటులో లేదు";
  const spaced = status.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
