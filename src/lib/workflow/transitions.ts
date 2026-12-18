import type { AppRole, GrievanceStatus } from "@/types/database";

/**
 * Application-layer grievance status transition rules, matching
 * prajasetu-project-docs/docs/WORKFLOW_AND_STATE_MODEL.md sections 3-4.
 *
 * This is deliberately the primary enforcement point for *which* role may
 * make *which* transition and what data it requires — the database layer
 * (see supabase/migrations/0010_workflow_functions.sql) only guards against
 * no-op transitions and leaving the terminal `closed` status, by design, so
 * business rules live in one place as the workflow grows across upcoming
 * features (field enquiries, ATR, review decisions).
 *
 * Note: `registered -> assigned` is intentionally absent here — it only
 * happens via `assignGrievance` (public.assign_grievance), not this generic
 * transition matrix, because it has its own dedicated required fields
 * (assignee, department). `field_enquiry_assigned` and `atr_submitted` are
 * similarly reached by creating the related entity (a field enquiry, an
 * ATR submission) once those features exist, not via a bare status change.
 */
export interface TransitionRule {
  to: GrievanceStatus;
  /** Any one of these roles may perform the transition. */
  roles: AppRole[];
  /** Whether `description` must be a non-empty string in the request. */
  requiresDescription?: boolean;
  /** Whether `destination` (the authority being transferred/escalated to) is required. */
  requiresDestination?: boolean;
}

const TRANSITION_RULES: Partial<Record<GrievanceStatus, TransitionRule[]>> = {
  assigned: [{ to: "under_review", roles: ["departmental_gro"] }],
  under_review: [
    { to: "awaiting_clarification", roles: ["departmental_gro"], requiresDescription: true },
    { to: "action_in_progress", roles: ["departmental_gro"] },
  ],
  awaiting_clarification: [
    { to: "under_review", roles: ["departmental_gro"], requiresDescription: true },
  ],
  returned_for_action: [{ to: "action_in_progress", roles: ["departmental_gro"] }],
};

/**
 * Transitions allowed from any non-terminal status, per the workflow
 * document's "any eligible active state" rows.
 */
const UNIVERSAL_TRANSITIONS: TransitionRule[] = [
  { to: "transferred", roles: ["mpdo"], requiresDescription: true, requiresDestination: true },
  { to: "escalated", roles: ["mpdo"], requiresDescription: true, requiresDestination: true },
];

const TERMINAL_STATUSES: GrievanceStatus[] = ["closed", "transferred", "escalated"];

function candidateRules(from: GrievanceStatus): TransitionRule[] {
  const specific = TRANSITION_RULES[from] ?? [];
  if (TERMINAL_STATUSES.includes(from)) {
    return specific;
  }
  return [...specific, ...UNIVERSAL_TRANSITIONS];
}

export function findTransitionRule(
  from: GrievanceStatus,
  to: GrievanceStatus,
): TransitionRule | undefined {
  return candidateRules(from).find((rule) => rule.to === to);
}

export function getAvailableTransitions(from: GrievanceStatus, actorRoles: AppRole[]): TransitionRule[] {
  return candidateRules(from).filter((rule) => rule.roles.some((role) => actorRoles.includes(role)));
}

export interface TransitionRequest {
  description?: string | null;
  destination?: string | null;
}

export type TransitionValidationResult =
  | { ok: true }
  | { ok: false; reason: "UNKNOWN_TRANSITION" | "FORBIDDEN" | "MISSING_DESCRIPTION" | "MISSING_DESTINATION"; message: string };

/**
 * Validates a requested transition against the matrix above. Pure function
 * — no database access — so it is cheap to unit test and safe to call
 * before touching Supabase.
 */
export function validateTransition(
  from: GrievanceStatus,
  to: GrievanceStatus,
  actorRoles: AppRole[],
  request: TransitionRequest = {},
): TransitionValidationResult {
  const rule = findTransitionRule(from, to);

  if (!rule) {
    return {
      ok: false,
      reason: "UNKNOWN_TRANSITION",
      message: `Cannot move a grievance from "${from}" to "${to}".`,
    };
  }

  if (!rule.roles.some((role) => actorRoles.includes(role))) {
    return {
      ok: false,
      reason: "FORBIDDEN",
      message: `You do not have a role permitted to move a grievance from "${from}" to "${to}".`,
    };
  }

  if (rule.requiresDescription && !request.description?.trim()) {
    return {
      ok: false,
      reason: "MISSING_DESCRIPTION",
      message: `A description is required to move a grievance to "${to}".`,
    };
  }

  if (rule.requiresDestination && !request.destination?.trim()) {
    return {
      ok: false,
      reason: "MISSING_DESTINATION",
      message: `A destination authority is required to move a grievance to "${to}".`,
    };
  }

  return { ok: true };
}
