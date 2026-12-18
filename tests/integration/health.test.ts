import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  it("reports ok status without exposing secret values", async () => {
    const response = await GET();
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.status).toBe("ok");
    expect(typeof body.data.timestamp).toBe("string");
    expect(typeof body.data.integrations.supabaseConfigured).toBe("boolean");
    expect(typeof body.data.integrations.openAiConfigured).toBe("boolean");

    const serialized = JSON.stringify(body);
    expect(serialized).not.toMatch(/service_role/i);
    expect(serialized).not.toContain(process.env.OPENAI_API_KEY ?? "__unset__");
  });
});
