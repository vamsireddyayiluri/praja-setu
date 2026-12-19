import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/attachments/[id]/view/route";
import { ApiError } from "@/lib/utils/api-response";
const mocks = vi.hoisted(() => ({ guard: vi.fn(), lookup: vi.fn(), sign: vi.fn() }));
vi.mock("@/lib/auth/api-guards", () => ({ requireApiUser: mocks.guard }));
vi.mock("@/i18n/get-server-locale", () => ({ getServerLocale: async () => "en" }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mocks.lookup }) }) }),
    storage: { from: () => ({ createSignedUrl: mocks.sign }) },
  }),
}));
const call = () =>
  GET(new Request("http://localhost/api/attachments/11111111-1111-4111-8111-111111111111/view"), {
    params: Promise.resolve({ id: "11111111-1111-4111-8111-111111111111" }),
  });
describe("Private evidence retrieval", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.guard.mockResolvedValue({ id: "officer", isActive: true });
  });
  it("does not sign anything for an unauthenticated caller", async () => {
    mocks.guard.mockRejectedValue(new ApiError("UNAUTHENTICATED", "Sign in"));
    expect((await call()).status).toBe(401);
    expect(mocks.sign).not.toHaveBeenCalled();
    expect(mocks.lookup).not.toHaveBeenCalled();
  });
  it("does not sign an inaccessible or inconsistent attachment", async () => {
    mocks.lookup.mockResolvedValue({ data: null, error: null });
    expect((await call()).status).toBe(404);
    mocks.lookup.mockResolvedValue({
      data: { grievance_id: "case-a", storage_path: "case-b/file.png" },
      error: null,
    });
    expect((await call()).status).toBe(404);
    expect(mocks.sign).not.toHaveBeenCalled();
  });
  it("uses short-lived signing only after the RLS lookup, with no shared caching", async () => {
    mocks.lookup.mockResolvedValue({
      data: { grievance_id: "case-a", storage_path: "case-a/file.png" },
      error: null,
    });
    mocks.sign.mockResolvedValue({
      data: { signedUrl: "https://example.test/private-file" },
      error: null,
    });
    const response = await call();
    expect(response.status).toBe(302);
    expect(mocks.sign).toHaveBeenCalledWith("case-a/file.png", 60);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
});
