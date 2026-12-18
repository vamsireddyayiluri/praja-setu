import { describe, expect, it } from "vitest";
import {
  findTransitionRule,
  getAvailableTransitions,
  validateTransition,
} from "@/lib/workflow/transitions";

describe("findTransitionRule", () => {
  it("finds the rule for a known transition", () => {
    expect(findTransitionRule("assigned", "under_review")).toMatchObject({
      to: "under_review",
      roles: ["departmental_gro"],
    });
  });

  it("returns undefined for an unknown transition", () => {
    expect(findTransitionRule("assigned", "closed")).toBeUndefined();
  });

  it("allows transferred/escalated from any non-terminal status", () => {
    expect(findTransitionRule("under_review", "transferred")).toBeDefined();
    expect(findTransitionRule("awaiting_clarification", "escalated")).toBeDefined();
  });

  it("does not allow transferred/escalated from a terminal status", () => {
    expect(findTransitionRule("closed", "transferred")).toBeUndefined();
    expect(findTransitionRule("transferred", "escalated")).toBeUndefined();
  });

  it("does not expose registered -> assigned (handled by assignGrievance instead)", () => {
    expect(findTransitionRule("registered", "assigned")).toBeUndefined();
  });
});

describe("getAvailableTransitions", () => {
  it("filters transitions down to the actor's roles", () => {
    const asGro = getAvailableTransitions("under_review", ["departmental_gro"]);
    expect(asGro.map((r) => r.to).sort()).toEqual(["action_in_progress", "awaiting_clarification"]);

    const asSecretary = getAvailableTransitions("under_review", ["panchayat_secretary"]);
    expect(asSecretary).toEqual([]);

    const asMpdo = getAvailableTransitions("under_review", ["mpdo"]);
    expect(asMpdo.map((r) => r.to).sort()).toEqual(["escalated", "transferred"]);
  });
});

describe("validateTransition", () => {
  it("accepts a valid transition with no extra requirements", () => {
    expect(validateTransition("assigned", "under_review", ["departmental_gro"])).toEqual({ ok: true });
  });

  it("rejects an unknown transition", () => {
    const result = validateTransition("assigned", "closed", ["departmental_gro"]);
    expect(result).toMatchObject({ ok: false, reason: "UNKNOWN_TRANSITION" });
  });

  it("rejects a transition the actor's role cannot perform", () => {
    const result = validateTransition("under_review", "awaiting_clarification", ["panchayat_secretary"]);
    expect(result).toMatchObject({ ok: false, reason: "FORBIDDEN" });
  });

  it("requires a description for awaiting_clarification", () => {
    const missing = validateTransition("under_review", "awaiting_clarification", ["departmental_gro"]);
    expect(missing).toMatchObject({ ok: false, reason: "MISSING_DESCRIPTION" });

    const whitespaceOnly = validateTransition("under_review", "awaiting_clarification", ["departmental_gro"], {
      description: "   ",
    });
    expect(whitespaceOnly).toMatchObject({ ok: false, reason: "MISSING_DESCRIPTION" });

    const provided = validateTransition("under_review", "awaiting_clarification", ["departmental_gro"], {
      description: "Please confirm the exact drain location.",
    });
    expect(provided).toEqual({ ok: true });
  });

  it("requires both description and destination for transfer", () => {
    const missingBoth = validateTransition("under_review", "transferred", ["mpdo"]);
    expect(missingBoth).toMatchObject({ ok: false, reason: "MISSING_DESCRIPTION" });

    const missingDestination = validateTransition("under_review", "transferred", ["mpdo"], {
      description: "Outside Gram Panchayat jurisdiction.",
    });
    expect(missingDestination).toMatchObject({ ok: false, reason: "MISSING_DESTINATION" });

    const complete = validateTransition("under_review", "transferred", ["mpdo"], {
      description: "Outside Gram Panchayat jurisdiction.",
      destination: "PRED Division Office",
    });
    expect(complete).toEqual({ ok: true });
  });

  it("allows an officer holding multiple roles to use either role's transitions", () => {
    const result = validateTransition("under_review", "action_in_progress", [
      "panchayat_secretary",
      "departmental_gro",
    ]);
    expect(result).toEqual({ ok: true });
  });
});
