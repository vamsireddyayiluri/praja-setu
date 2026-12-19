import type { LucideIcon } from "lucide-react";
import {
  ArrowRightCircle,
  ArrowUpCircle,
  CheckCircle2,
  ClipboardList,
  FileText,
  MapPin,
  Pencil,
  RefreshCw,
  Undo2,
  UserCog,
  UserPlus,
  XCircle,
} from "lucide-react";
import type { TranslationKey } from "@/i18n/translations";

/**
 * Every `activity_logs.action_type` value written by the RPC functions in
 * supabase/migrations/ (0003, 0010, 0011, 0013, 0014), mapped to an icon
 * and a translation key for the activity timeline. Kept in one place so a
 * new workflow action only needs one addition here.
 */
const ACTIVITY_TYPE_META: Record<string, { icon: LucideIcon; labelKey: TranslationKey }> = {
  status_change: { icon: RefreshCw, labelKey: "activity.statusChange" },
  assigned: { icon: UserPlus, labelKey: "activity.assigned" },
  reassigned: { icon: UserCog, labelKey: "activity.reassigned" },
  field_enquiry_assigned: { icon: ClipboardList, labelKey: "activity.fieldEnquiryAssigned" },
  field_visit_submitted: { icon: MapPin, labelKey: "activity.fieldVisitSubmitted" },
  atr_submitted: { icon: FileText, labelKey: "activity.atrSubmitted" },
  atr_created: { icon: FileText, labelKey: "activity.atrCreated" },
  action_taken: { icon: CheckCircle2, labelKey: "activity.actionTaken" },
  interim_reply: { icon: FileText, labelKey: "activity.interimReply" },
  evidence_uploaded: { icon: FileText, labelKey: "activity.evidenceUploaded" },
  summary_updated: { icon: Pencil, labelKey: "activity.summaryUpdated" },
  review_decision_approved: { icon: CheckCircle2, labelKey: "activity.reviewApproved" },
  review_decision_rejected: { icon: XCircle, labelKey: "activity.reviewRejected" },
  review_decision_returned_for_action: { icon: Undo2, labelKey: "activity.reviewReturned" },
  review_decision_transferred: { icon: ArrowRightCircle, labelKey: "activity.reviewTransferred" },
  review_decision_escalated: { icon: ArrowUpCircle, labelKey: "activity.reviewEscalated" },
};

export function getActivityIcon(actionType: string): LucideIcon {
  return ACTIVITY_TYPE_META[actionType]?.icon ?? RefreshCw;
}

/**
 * Resolves a human-readable label for an action type. Falls back to a
 * simple snake_case -> "snake case" prettification for any action type not
 * yet in the map above, so new/unanticipated values never render as raw
 * identifiers with underscores.
 */
export function getActivityLabel(actionType: string, t: (key: TranslationKey) => string): string {
  const meta = ACTIVITY_TYPE_META[actionType];
  if (meta) {
    return t(meta.labelKey);
  }
  return actionType.replace(/_/g, " ");
}
