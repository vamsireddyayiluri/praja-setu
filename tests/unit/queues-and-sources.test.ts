import { describe, it, expect } from "vitest";
import { parseQueueFilters, queueDates, ACTIVE_STATUSES } from "@/lib/workflow/queues";
import { allRows } from "@/services/grievance-context.service";
import { todayInIst } from "@/lib/utils/date";
import { categoryLabel, errorLabel } from "@/i18n/labels";
import { uuidSchema } from "@/lib/validations/common";
import { submitFieldVisitRequestSchema } from "@/features/field-enquiries/validations";
describe("Operational queue boundaries", () => {
  it("accepts canonical PostgreSQL seed identifiers and rejects malformed IDs", () => {
    expect(uuidSchema.safeParse("33333333-3333-3333-3333-333333333332").success).toBe(true);
    expect(uuidSchema.safeParse("33333333-3333-3333-3333-333333333332/other").success).toBe(false);
    expect(
      submitFieldVisitRequestSchema.safeParse({ visitDate: "2026-02-31", observationsTe: "test" })
        .success,
    ).toBe(false);
  });
  it("ignores malformed queue/status input and bounds pagination", () => {
    expect(
      parseQueueFilters({ queue: "invalid", status: "invalid", page: "-2", q: "%DEMO_\\" }),
    ).toMatchObject({ queue: "all", status: undefined, page: 1, q: "DEMO" });
    expect(ACTIVE_STATUSES).not.toContain("closed");
    expect(ACTIVE_STATUSES).not.toContain("transferred");
  });
  it("uses elapsed three-day windows and the IST calendar day", () => {
    const date = new Date("2026-12-19T19:00:00Z");
    expect(todayInIst(date)).toBe("2026-12-20");
    expect(queueDates(date).soon).toBe("2026-12-22T19:00:00.000Z");
  });
  it("reads every source page beyond the backend default cap", async () => {
    const rows = await allRows(async (from, to) => ({
      data: Array.from({ length: 1101 }, (_, i) => i).slice(from, to + 1),
      error: null,
    }));
    expect(rows).toHaveLength(1101);
    expect(rows.at(-1)).toBe(1100);
  });
  it("fails rather than presenting partially loaded source data", async () => {
    await expect(
      allRows(async (from) =>
        from
          ? { data: null, error: new Error("offline") }
          : { data: Array(500).fill(1) as number[], error: null },
      ),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  });
  it("localizes owned categories and failure messages while preserving source identifiers", () => {
    expect(categoryLabel("Blocked village drain", "te")).toBe("గ్రామ కాలువలో పూడిక");
    expect(categoryLabel("DEMO-custom", "te")).toBe("DEMO-custom");
    expect(errorLabel("FORBIDDEN", "te")).toMatch(/[\u0C00-\u0C7F]/);
    expect(errorLabel("CONFLICT", "en")).toContain("Reload");
  });
});
