import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

/** Any file type uploads; failed and waiting files can be deleted. No scanner needed. */
test("a .pine file uploads and can be deleted; blocked files can be cleared", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough: it writes to the database");
  test.setTimeout(300_000);
  execFileSync("docker", ["exec", "supabase_db_openbuildhub", "psql", "-U", "postgres", "-qc", "update public.product_files set created_at = created_at - interval '2 days' where uploader_id = (select id from public.profiles where username = 'ayesha-codes')"]);
  await page.goto("/login");
  await page.getByLabel("Email").fill("ayesha-codes@sample.test");
  await page.getByLabel("Password").fill("sample-pass-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto("/publish");
  await page.getByRole("button", { name: "Scripts" }).first().click();
  await page.locator("#name").fill(`Any File ${Date.now().toString(36)}`);
  await page.locator("#category").selectOption("utilities");
  await page.locator("#short").fill("Checks that any file type can be uploaded.");
  await page.getByRole("button", { name: /Continue to files/ }).click();
  const input = page.locator('input[type="file"]');
  await input.setInputFiles([
    { name: "strategy.pine", mimeType: "text/plain", buffer: Buffer.from("//@version=5\nindicator('x')") },
    { name: "clip.mp4", mimeType: "video/mp4", buffer: Buffer.from("not really a video") },
    { name: "trick.lnk", mimeType: "application/octet-stream", buffer: Buffer.from("x") },
  ]);
  await expect(page.getByText("This file type can’t be uploaded")).toBeVisible();
  await expect(page.getByText(/Waiting for the scanner|waiting for a moderator/)).toHaveCount(2);
  for (const n of ["trick.lnk", "strategy.pine", "clip.mp4"]) {
    await page.getByRole("button", { name: `Delete ${n}` }).click();
    await expect(page.getByRole("button", { name: `Delete ${n}` })).toHaveCount(0);
  }
  // the same file can be chosen again
  await input.setInputFiles({ name: "strategy.pine", mimeType: "text/plain", buffer: Buffer.from("x=1") });
  await expect(page.getByRole("button", { name: "Delete strategy.pine" })).toBeVisible();
});
