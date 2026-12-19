import type { Locale } from "./translations";
export const wording = (locale: Locale, te: string, en: string) => (locale === "te" ? te : en);
const categories: Record<string, string> = {
  "Blocked village drain": "గ్రామ కాలువలో పూడిక",
  "Damaged drainage infrastructure": "దెబ్బతిన్న కాలువ నిర్మాణం",
  Sanitation: "పారిశుధ్యం",
  Drainage: "మురుగు కాలువలు",
  sanitation: "పారిశుధ్యం",
  drainage: "మురుగు కాలువలు",
};
export function categoryLabel(value: string, locale: Locale) {
  return locale === "te" ? (categories[value] ?? value) : value;
}
const errorText: Record<string, [string, string]> = {
  BAD_REQUEST: ["అభ్యర్థనను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.", "Check the request and try again."],
  UNAUTHENTICATED: ["దయచేసి మళ్లీ ప్రవేశించండి.", "Please sign in again."],
  FORBIDDEN: ["ఈ చర్యకు మీకు అనుమతి లేదు.", "You do not have permission for this action."],
  NOT_FOUND: ["రికార్డు అందుబాటులో లేదు.", "This record is unavailable."],
  CONFLICT: [
    "రికార్డు మారింది. పేజీని మళ్లీ తెరిచి తనిఖీ చేయండి.",
    "The record changed. Reload and check before retrying.",
  ],
  INVALID_WORKFLOW_TRANSITION: [
    "ప్రస్తుత దశలో ఈ చర్య సాధ్యం కాదు. పేజీని మళ్లీ తెరవండి.",
    "This action is unavailable at the current stage. Reload the page.",
  ],
  VALIDATION_FAILED: [
    "అవసరమైన వివరాలు, తేదీ మరియు ఫైల్ పరిమాణాన్ని తనిఖీ చేయండి.",
    "Check required fields, date and file size.",
  ],
  SERVICE_UNAVAILABLE: [
    "సహాయం ప్రస్తుతం అందుబాటులో లేదు. వివరాలను మీరే నమోదు చేసి కొనసాగవచ్చు.",
    "Assistance is unavailable. You can continue manually.",
  ],
  INTERNAL_ERROR: [
    "చర్య పూర్తికాలేదు. స్థితిని తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.",
    "The action could not be completed. Check its status before retrying.",
  ],
};
export function errorLabel(code: string | undefined, locale: Locale) {
  return (
    (errorText[code ?? "INTERNAL_ERROR"] ?? ["చర్య పూర్తికాలేదు. మళ్లీ ప్రయత్నించండి.", "Please try again."])[
      locale === "te" ? 0 : 1
    ] ?? ""
  );
}
