import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AtrDraftForm } from "@/features/atr/components/atr-draft-form";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/i18n/locale-context", () => ({
  useLocale: () => ({ locale: "en", t: (key: string) => key }),
}));

const draft = {
  id: "atr-1",
  complaintSummaryTe: "old",
  enquiryFindingsTe: "",
  actionsTakenTe: "action",
  resolutionOutcomeTe: "outcome",
  pendingActions: "",
};

describe("ATR draft submission", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("requires edited content to be saved before submitting", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { id: "atr-1" } }),
    } as Response);
    render(<AtrDraftForm grievanceId="g-1" initialDraft={draft} />);
    const submit = screen.getByRole("button", { name: "atr.submit" });
    expect(submit).toBeEnabled();
    await user.clear(screen.getByLabelText("atr.complaintSummaryLabel"));
    await user.type(screen.getByLabelText("atr.complaintSummaryLabel"), "updated");
    expect(submit).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "atr.saveDraft" }));
    await waitFor(() => expect(submit).toBeEnabled());
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)).complaintSummaryTe).toBe(
      "updated",
    );
  });

  it("keeps submission disabled when saving fails", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, error: { message: "Save failed" } }),
    } as Response);
    render(<AtrDraftForm grievanceId="g-1" initialDraft={draft} />);
    await user.type(screen.getByLabelText("atr.complaintSummaryLabel"), " changed");
    await user.click(screen.getByRole("button", { name: "atr.saveDraft" }));
    await screen.findByRole("alert");
    expect(screen.getByRole("button", { name: "atr.submit" })).toBeDisabled();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
