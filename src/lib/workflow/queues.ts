import type { GrievanceStatus } from "@/types/database";
export const ACTIVE_STATUSES: GrievanceStatus[] = [
  "registered",
  "assigned",
  "under_review",
  "awaiting_clarification",
  "field_enquiry_assigned",
  "action_in_progress",
  "atr_submitted",
  "returned_for_action",
];
export const ALL_STATUSES: GrievanceStatus[] = [
  ...ACTIVE_STATUSES,
  "closed",
  "transferred",
  "escalated",
];
export const PAGE_SIZE = 20;
export type Queue =
  | "all"
  | "open"
  | "unassigned"
  | "overdue"
  | "due-soon"
  | "drafts"
  | "review"
  | "clarification"
  | "reviewed";
export function parseQueueFilters(params: Record<string, string | string[] | undefined>) {
  const value = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : "");
  const queue = value("queue");
  return {
    queue: ([
      "all",
      "open",
      "unassigned",
      "overdue",
      "due-soon",
      "drafts",
      "review",
      "clarification",
      "reviewed",
    ].includes(queue)
      ? queue
      : "all") as Queue,
    status: ALL_STATUSES.includes(value("status") as GrievanceStatus)
      ? (value("status") as GrievanceStatus)
      : undefined,
    q: value("q")
      .replace(/[%_\\]/g, "")
      .slice(0, 80),
    mine: value("mine") === "1",
    page: Math.max(1, Math.min(100000, Number.parseInt(value("page"), 10) || 1)),
  };
}
export function queueDates(now = new Date()) {
  return { now: now.toISOString(), soon: new Date(now.getTime() + 3 * 86400000).toISOString() };
}
