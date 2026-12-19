import { test, expect } from "@playwright/test";
test("unauthenticated APIs return JSON denial without evidence links", async ({ request }) => {
  const id = "11111111-1111-4111-8111-111111111111";
  const evidence = await request.get(`/api/attachments/${id}/view`, { maxRedirects: 0 });
  expect(evidence.status()).toBe(401);
  expect((await evidence.json()).error.code).toBe("UNAUTHENTICATED");
  expect(evidence.headers().location).toBeUndefined();
  const assist = await request.post(`/api/field-enquiries/${id}/ai/structure`, {
    data: { notes: "fictional" },
  });
  expect(assist.status()).toBe(401);
});
test("Telugu login fits the viewport and preserves the language choice", async ({
  page,
}, testInfo) => {
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "te");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByLabel("Email")).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "తెలుగు", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "te");
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  const box = await page.getByRole("button", { name: "EN", exact: true }).boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: testInfo.outputPath("telugu-login.png"), fullPage: true });
});
