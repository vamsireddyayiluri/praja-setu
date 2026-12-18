import { describe, expect, it } from "vitest";
import { formatStatusLabel } from "@/lib/utils/format-status";

describe("formatStatusLabel", () => {
  it("replaces underscores with spaces and capitalizes the first letter", () => {
    expect(formatStatusLabel("under_review")).toBe("Under review");
  });

  it("handles a single-word status", () => {
    expect(formatStatusLabel("closed")).toBe("Closed");
  });

  it("handles a status with multiple underscores", () => {
    expect(formatStatusLabel("awaiting_clarification")).toBe("Awaiting clarification");
    expect(formatStatusLabel("field_enquiry_assigned")).toBe("Field enquiry assigned");
  });
});
