import { describe, expect, it } from "vitest";
import { nextAction } from "@/lib/workflow/next-action";
import { formatStatusLabel } from "@/lib/utils/format-status";
import { todayInIst } from "@/lib/utils/date";

describe("workflow presentation", () => {
  it("only prompts an eligible reviewer to review a submitted ATR", () => {
    expect(nextAction("atr_submitted", ["reviewer"], "en")).toContain("Review");
    expect(nextAction("atr_submitted", ["departmental_gro"], "en")).toContain("available actions");
  });
  it("handles combined roles without a role switch", () => {
    expect(nextAction("registered", ["reviewer", "mpdo"], "en")).toContain("Assign");
  });
  it("uses localized labels for workflow and field statuses", () => {
    expect(formatStatusLabel("under_review", "te")).toBe("పరిశీలనలో ఉంది");
    expect(formatStatusLabel("submitted", "te")).toBe("సమర్పించబడింది");
  });
  it("uses the Indian calendar date around UTC midnight", () => {
    expect(todayInIst(new Date("2026-12-18T20:00:00Z"))).toBe("2026-12-19");
  });
});
