import { afterEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import { uploadEvidenceFile } from "@/lib/storage/evidence";
const mocks = vi.hoisted(() => ({ upload: vi.fn(), info: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ storage: { from: () => ({ upload: mocks.upload, info: mocks.info }) } }),
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
describe("Evidence upload retries", () => {
  it("uses the same content address after a reload/retry, without overwriting the object", async () => {
    vi.stubGlobal("crypto", webcrypto);
    mocks.upload
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: { status: 400, code: "Duplicate" } });
    mocks.info.mockResolvedValue({ data: { id: "stored-object" }, error: null });
    const file = {
      type: "image/png",
      arrayBuffer: async () => new TextEncoder().encode("fictional image").buffer,
    } as File;
    const first = await uploadEvidenceFile({ grievanceId: "case", entityId: "visit", file });
    const second = await uploadEvidenceFile({ grievanceId: "case", entityId: "visit", file });
    expect(second.storagePath).toBe(first.storagePath);
    expect(first.storagePath).toMatch(/^case\/visit\/[a-f0-9]{64}\.png$/);
    expect(mocks.upload.mock.calls[1]?.[2]).not.toHaveProperty("upsert", true);
  });
  it("surfaces a failed upload so metadata is not falsely marked complete", async () => {
    vi.stubGlobal("crypto", webcrypto);
    mocks.upload.mockResolvedValue({ error: { statusCode: "503" } });
    mocks.info.mockResolvedValue({ data: null, error: { status: 404 } });
    const file = { type: "image/png", arrayBuffer: async () => new ArrayBuffer(2) } as File;
    await expect(
      uploadEvidenceFile({ grievanceId: "case", entityId: "visit", file }),
    ).rejects.toMatchObject({ statusCode: "503" });
  });
});
