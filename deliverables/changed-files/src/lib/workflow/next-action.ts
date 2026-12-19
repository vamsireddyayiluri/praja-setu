import type { AppRole, GrievanceStatus } from "@/types/database";
import type { Locale } from "@/i18n/translations";

/** Describes actions offered by the existing screens, without granting permissions. */
export function nextAction(status: GrievanceStatus, roles: AppRole[], locale: Locale): string {
  let message: [string, string] = ["Check the available actions below.", "అందుబాటులో ఉన్న చర్యలను కింద చూడండి."];
  if (status === "registered" && roles.includes("mpdo")) message = ["Assign this grievance to a GRO.", "ఈ ఫిర్యాదును GROకి కేటాయించండి."];
  else if (status === "atr_submitted" && roles.includes("reviewer")) message = ["Review the submitted ATR and record a decision.", "సమర్పించిన ATRను పరిశీలించి నిర్ణయాన్ని నమోదు చేయండి."];
  else if (roles.includes("departmental_gro")) {
    if (status === "assigned") message = ["Start reviewing this grievance.", "ఈ ఫిర్యాదు పరిశీలనను ప్రారంభించండి."];
    else if (status === "under_review") message = ["Review the complaint and choose the next step.", "ఫిర్యాదును పరిశీలించి తదుపరి చర్యను ఎంచుకోండి."];
    else if (status === "awaiting_clarification") message = ["Follow up on the requested clarification.", "కోరిన స్పష్టతపై తదుపరి చర్య తీసుకోండి."];
    else if (status === "action_in_progress" || status === "returned_for_action") message = ["Record the action taken and prepare the ATR.", "తీసుకున్న చర్యను నమోదు చేసి ATRను సిద్ధం చేయండి."];
  }
  return message[locale === "te" ? 1 : 0];
}
