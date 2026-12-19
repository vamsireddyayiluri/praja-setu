import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FieldNoteAssist } from "@/features/field-enquiries/components/field-note-assist";
import { ReviewCompleteness } from "@/features/reviews/components/review-completeness";
vi.mock("@/i18n/locale-context", () => ({ useLocale: () => ({ locale: "en" }) }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("AI remains advisory", () => {
  it("does not apply structured notes until the officer explicitly accepts them", async () => {
    const user = userEvent.setup();
    const apply = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              observations: ["Observed silt"],
              cause_identified: null,
              action_recommended: "Inspect",
              follow_up_required: true,
              missing_information: [],
            },
          }),
        }),
    );
    render(<FieldNoteAssist enquiryId="enquiry" onApply={apply} />);
    await user.type(screen.getByLabelText("Your original field notes"), "Observed silt");
    await user.click(screen.getByRole("button", { name: "Structure with AI" }));
    await screen.findByText("AI draft — your review required");
    expect(apply).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Apply to form and edit" }));
    expect(apply).toHaveBeenCalledWith(
      expect.objectContaining({ observations: ["Observed silt"] }),
    );
  });
  it("keeps manual original-note input usable when AI is unavailable", async () => {
    const user = userEvent.setup();
    const apply = vi.fn();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    render(<FieldNoteAssist enquiryId="enquiry" onApply={apply} />);
    await user.type(screen.getByLabelText("Your original field notes"), "Manual observation");
    await user.click(screen.getByRole("button", { name: "Structure with AI" }));
    await screen.findByRole("alert");
    await user.click(screen.getByRole("button", { name: "Use original notes manually" }));
    expect(apply).toHaveBeenCalledWith(
      expect.objectContaining({ observations: ["Manual observation"] }),
    );
  });
  it("review assistance never invokes a decision endpoint", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            is_complete: false,
            missing_details: ["Missing verification"],
            inconsistencies: [],
            notes: null,
            fieldVisitCount: 0,
            actionCount: 1,
            evidenceCount: 0,
          },
        }),
      });
    vi.stubGlobal("fetch", fetchMock);
    render(<ReviewCompleteness reportId="report" />);
    await user.click(screen.getByRole("button", { name: "Check for gaps with AI" }));
    await screen.findByText("• Missing verification");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/atr-reports/report/ai/completeness");
    expect(screen.queryByRole("button", { name: /approve/i })).not.toBeInTheDocument();
  });
});
