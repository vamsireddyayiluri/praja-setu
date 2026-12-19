import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { getKenpathTestTarget } from "../../scripts/kenpath-test-target.mjs";

const target = getKenpathTestTarget();
test.describe("Fictional officer journey on disposable Supabase", () => {
  test.skip(
    !target,
    "Requires an isolated test project in local mode or explicitly approved hosted mode.",
  );
  test("manual workflow survives AI failure and preserves evidence through return and closure", async ({
    browser,
  }, testInfo) => {
    test.setTimeout(180000);
    if (!target) throw new Error("Test project unavailable.");
    const { url, serviceKey, publishableKey } = target;
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false },
    });
    const schema = await admin.rpc("workflow_schema_version");
    expect(schema.error).toBeNull();
    expect(schema.data).toBe(16);
    const run = randomUUID().slice(0, 8);
    const password = `Demo-${randomUUID()}!a1`;
    const officers: Record<string, { id: string; email: string }> = {};
    const mandal = "11111111-1111-1111-1111-111111111111";
    const gp = "22222222-2222-2222-2222-222222222221";
    const otherGp = "22222222-2222-2222-2222-222222222222";
    const dept = "33333333-3333-3333-3333-333333333332";
    for (const role of [
      "mpdo",
      "departmental_gro",
      "panchayat_secretary",
      "reviewer",
      "outside",
      "other_gp",
      "same_gp",
    ]) {
      const email = `${role}.${run}@prajasetu.test`;
      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (created.error || !created.data.user)
        throw created.error ?? new Error("Fixture user missing");
      officers[role] = { id: created.data.user.id, email };
      const profile = await admin.from("profiles").insert({
        id: created.data.user.id,
        full_name: `Fictional ${role} ${run}`,
        roles: [
          role === "outside"
            ? "departmental_gro"
            : ["same_gp", "other_gp"].includes(role)
              ? "panchayat_secretary"
              : role,
        ],
        mandal_id: role === "outside" ? null : mandal,
        department_id: role === "departmental_gro" ? dept : null,
        gram_panchayat_id: ["panchayat_secretary", "same_gp"].includes(role)
          ? gp
          : role === "other_gp"
            ? otherGp
            : null,
      });
      if (profile.error) throw profile.error;
    }
    const reference = `DEMO-KP-${run}`;
    const fixture = await admin
      .from("grievances")
      .insert({
        reference_number: reference,
        reference_type: "demo_synthetic",
        applicant_name: "Fictional resident",
        original_complaint_te: "కాలువలో పూడిక చేరింది. శుభ్రం చేయండి.",
        issue_category: "Blocked village drain",
        registered_at: new Date().toISOString(),
        mandal_id: mandal,
        gram_panchayat_id: gp,
        due_at: new Date(Date.now() + 86400000).toISOString(),
      })
      .select("id")
      .single();
    if (fixture.error) throw fixture.error;
    const id = fixture.data.id;
    async function signInForPostgrest(role: string) {
      const client = createClient(url, publishableKey, { auth: { persistSession: false } });
      const login = await client.auth.signInWithPassword({
        email: officers[role]!.email,
        password,
      });
      expect(login.error?.code, `Auth for ${role}`).toBeUndefined();
      expect(login.data.user?.id).toBe(officers[role]!.id);
      return client;
    }
    async function officer(role: string, mobile = false) {
      const base = testInfo.project.use.baseURL as string;
      const context = await browser.newContext({
        baseURL: base,
        viewport:
          mobile || testInfo.project.name === "mobile-chromium"
            ? { width: 390, height: 844 }
            : { width: 1440, height: 1000 },
      });
      await context.addCookies([{ name: "prajasetu_locale", value: "en", url: base }]);
      const page = await context.newPage();
      await page.goto(`${base}/login`);
      await page.locator("#email").fill(officers[role]!.email);
      await page.locator("#password").fill(password);
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await page.waitForURL("**/dashboard");
      return page;
    }
    async function post(page: Page, path: string, data: unknown) {
      const response = await page.request.post(path, { data });
      const body = await response.json();
      expect(response.ok(), JSON.stringify(body)).toBeTruthy();
      expect(body.success).toBe(true);
      return body.data;
    }
    const mpdo = await officer("mpdo");
    await post(mpdo, `/api/grievances/${id}/assign`, {
      assignedGroId: officers.departmental_gro!.id,
      departmentId: dept,
    });
    const gro = await officer("departmental_gro");
    await post(gro, `/api/grievances/${id}/transition`, { toStatus: "under_review" });
    const enquiry = await post(gro, `/api/grievances/${id}/field-enquiries`, {
      assignedOfficerId: officers.panchayat_secretary!.id,
      instructions: "Fictional inspection",
    });
    const otherSecretary = await signInForPostgrest("other_gp");
    const crossGpCase = await otherSecretary.from("grievances").select("id").eq("id", id);
    expect(crossGpCase.error).toBeNull();
    expect(crossGpCase.data).toEqual([]);
    const crossGpEnquiry = await otherSecretary
      .from("field_enquiries")
      .select("id")
      .eq("id", enquiry.id);
    expect(crossGpEnquiry.error).toBeNull();
    expect(crossGpEnquiry.data).toEqual([]);
    const sameSecretary = await signInForPostgrest("same_gp");
    const sameGpEnquiry = await sameSecretary
      .from("field_enquiries")
      .select("id")
      .eq("id", enquiry.id);
    expect(sameGpEnquiry.error).toBeNull();
    expect(sameGpEnquiry.data).toEqual([{ id: enquiry.id }]);
    const unassigned = await officer("same_gp");
    const deniedVisit = await unassigned.request.post(`/api/field-enquiries/${enquiry.id}/visits`, {
      data: { visitDate: new Date().toISOString().slice(0, 10), observationsTe: "కల్పిత పరిశీలన" },
    });
    expect(deniedVisit.status()).toBe(403);
    await unassigned.context().close();
    const secretary = await officer("panchayat_secretary", true);
    const assignedSecretary = await signInForPostgrest("panchayat_secretary");
    const forbiddenFile = await assignedSecretary.storage
      .from("grievance-evidence")
      .upload(`${id}/unsupported-fixture.txt`, new Blob(["fictional"], { type: "text/plain" }), {
        contentType: "text/plain",
      });
    expect(forbiddenFile.error).toBeTruthy();
    expect(forbiddenFile.data).toBeNull();
    await secretary.goto(`/field-enquiries/${enquiry.id}`);
    const fieldAiFailure = await secretary.request.post(
      `/api/field-enquiries/${enquiry.id}/ai/structure`,
      {
        data: { notes: "క్షేత్రంలో పూడికను గమనించాను." },
      },
    );
    expect(fieldAiFailure.status()).toBe(503);
    await secretary.locator("#observations-te").fill("పూడికను గమనించాను. శుభ్రం చేయాలి.");
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
      "base64",
    );
    const file = { name: "fictional.png", mimeType: "image/png", buffer: png };
    // Interrupt metadata linking after the real Storage upload, then reload.
    await secretary.route("**/api/attachments", (route) => route.abort("failed"), { times: 1 });
    await secretary.locator("#evidence-file").setInputFiles(file);
    await secretary.getByRole("button", { name: "Submit report", exact: true }).click();
    await expect(secretary.getByRole("button", { name: "Retry evidence upload" })).toBeVisible();
    await expect(
      secretary
        .getByRole("alert")
        .filter({ hasText: "The action could not be completed" }),
    ).toBeVisible();
    await secretary.reload();
    await expect(
      secretary.getByText("This field enquiry has already been submitted.", { exact: true }),
    ).toBeVisible();
    const beforeRetry = await admin
      .from("attachments")
      .select("id", { count: "exact", head: true })
      .eq("grievance_id", id);
    expect(beforeRetry.error).toBeNull();
    expect(beforeRetry.count).toBe(0);
    for (let attempt = 0; attempt < 2; attempt++) {
      await secretary.getByLabel("Evidence file", { exact: true }).setInputFiles(file);
      const linked = secretary.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === "/api/attachments" &&
          response.request().method() === "POST",
      );
      await secretary.getByRole("button", { name: "Upload evidence", exact: true }).click();
      expect((await linked).ok()).toBe(true);
      await expect(
        secretary.getByRole("status").filter({ hasText: "Evidence linked." }),
      ).toBeVisible();
      if (attempt === 0) await secretary.reload();
    }
    await expect
      .poll(() => secretary.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
    await post(gro, `/api/grievances/${id}/actions`, {
      actionType: "action_taken",
      descriptionTe: "పూడిక తొలగించాం.",
    });
    await gro.goto(`/grievances/${id}`);
    const draftFailure = gro.waitForResponse((response) =>
      new URL(response.url()).pathname.endsWith("/ai/atr-draft"),
    );
    await gro.getByRole("button", { name: "Generate AI draft" }).click();
    expect((await draftFailure).status()).toBe(503);
    await expect(
      gro.getByRole("alert").filter({ hasText: "AI assistance is currently" }),
    ).toBeVisible();
    let draft = await post(gro, `/api/grievances/${id}/atr`, {
      actionsTakenTe: "పూడిక తొలగించాం.",
      resolutionOutcomeTe: "నీటి ప్రవాహం పునరుద్ధరించాం.",
    });
    await post(gro, `/api/atr-reports/${draft.id}/submit`, { expectedUpdatedAt: draft.updated_at });
    const reviewer = await officer("reviewer");
    await reviewer.goto(`/grievances/${id}`);
    await expect(reviewer.getByRole("link", { name: "fictional.png ↗" })).toBeVisible();
    const reviewFailure = reviewer.waitForResponse((response) =>
      new URL(response.url()).pathname.endsWith("/ai/completeness"),
    );
    await reviewer.getByRole("button", { name: "Check for gaps with AI" }).click();
    expect((await reviewFailure).status()).toBe(503);
    await expect(
      reviewer.getByRole("alert").filter({ hasText: "Assistance is unavailable" }),
    ).toBeVisible();
    const noReason = await reviewer.request.post(`/api/atr-reports/${draft.id}/review`, {
      data: { decision: "returned_for_action" },
    });
    expect(noReason.status()).toBe(422);
    const wrongRole = await secretary.request.post(`/api/atr-reports/${draft.id}/review`, {
      data: { decision: "approved" },
    });
    expect(wrongRole.status()).toBe(403);
    await post(reviewer, `/api/atr-reports/${draft.id}/review`, {
      decision: "returned_for_action",
      reason: "Fictional downstream verification needed",
    });
    const previous = draft.id;
    draft = await post(gro, `/api/grievances/${id}/atr`, {
      actionsTakenTe: "పరిశీలన పూర్తయింది.",
      resolutionOutcomeTe: "నీటి నిల్వ లేదు.",
    });
    await post(gro, `/api/atr-reports/${draft.id}/submit`, { expectedUpdatedAt: draft.updated_at });
    const oldReview = await reviewer.request.post(`/api/atr-reports/${previous}/review`, {
      data: { decision: "approved" },
    });
    expect(oldReview.status()).toBe(422);
    await post(reviewer, `/api/atr-reports/${draft.id}/review`, {
      decision: "rejected",
      reason: "Fictional outlet evidence remains incomplete",
    });
    draft = await post(gro, `/api/grievances/${id}/atr`, {
      actionsTakenTe: "కాలువ చివర పరిశీలించాం.",
      resolutionOutcomeTe: "నీటి ప్రవాహం ఉంది.",
    });
    await post(gro, `/api/atr-reports/${draft.id}/submit`, { expectedUpdatedAt: draft.updated_at });
    await post(reviewer, `/api/atr-reports/${draft.id}/review`, { decision: "approved" });
    await reviewer.reload();
    await expect(reviewer.getByRole("link", { name: "fictional.png ↗" })).toBeVisible();
    await expect(reviewer.getByText("Departmental action recorded", { exact: true })).toBeVisible();
    const evidence = await admin
      .from("attachments")
      .select("id, storage_path")
      .eq("grievance_id", id)
      .single();
    expect(evidence.error).toBeNull();
    const outsider = await signInForPostgrest("outside");
    const deniedCase = await outsider.from("grievance_queue").select("id").eq("id", id);
    expect(deniedCase.error).toBeNull();
    expect(deniedCase.data).toEqual([]);
    const deniedAttachment = await outsider
      .from("attachments")
      .select("id")
      .eq("id", evidence.data!.id);
    expect(deniedAttachment.error).toBeNull();
    expect(deniedAttachment.data).toEqual([]);
    const deniedSigning = await outsider.storage
      .from("grievance-evidence")
      .createSignedUrl(evidence.data!.storage_path, 60);
    expect(deniedSigning.error).toBeTruthy();
    expect(deniedSigning.data).toBeNull();
    const signed = await reviewer.request.get(`/api/attachments/${evidence.data!.id}/view`, {
      maxRedirects: 0,
    });
    expect(signed.status()).toBe(302);
    const downloaded = await reviewer.request.get(`/api/attachments/${evidence.data!.id}/view`);
    expect(downloaded.ok()).toBe(true);
    expect((await downloaded.body()).equals(png)).toBe(true);
    const storageEvent = await admin
      .from("activity_logs")
      .select("id", { count: "exact", head: true })
      .eq("grievance_id", id)
      .eq("action_type", "evidence_uploaded");
    expect(storageEvent.error).toBeNull();
    expect(storageEvent.count).toBe(1);
    await reviewer.screenshot({ path: testInfo.outputPath("reviewer-closed.png"), fullPage: true });
    // Unique fictional fixtures remain in this verification stack for inspection.
    await Promise.all([
      mpdo.context().close(),
      gro.context().close(),
      secretary.context().close(),
      reviewer.context().close(),
    ]);
  });
});
