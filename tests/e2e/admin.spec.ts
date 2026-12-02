import { execFileSync } from "node:child_process";
import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Phase 6 "done when": an admin changes a limit and sees it take effect.
 * The admin lowers "ideas per day" for new members to 1 → a new member's second idea is refused
 * → the change is in the audit log. Plus: moderators can't open Settings; suspend and restore.
 */
const PASSWORD = "sample-pass-123";
const psql = (sql: string) => execFileSync("docker", ["exec", "supabase_db_openbuildhub", "psql", "-U", "postgres", "-qc", sql]);

async function as(browser: Browser, email: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  const btn = page.getByRole("button", { name: "Sign in", exact: true });
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await expect(page).toHaveURL(/\/settings\/profile/);
  return { page, close: () => ctx.close() };
}

async function postIdea(page: Page, title: string) {
  await page.goto("/ideas/new");
  await page.locator("#title").fill(title);
  await page.locator("#problem").fill("Checking that the admin's daily idea limit works right away.");
  await page.getByLabel("Must-have feature 1").fill("Anything");
  await page.getByRole("button", { name: "Post idea" }).click();
}

const DEFAULT = '{"new": 3, "contributor": 5, "trusted": 10, "verified": 10}';
test.describe.configure({ mode: "serial" });

test.beforeAll(() => {
  // new-maker must be "new" with no ideas today; the limit starts at its default
  psql(`update public.profiles set trust_level = 'new', karma = 0, is_suspended = false, created_at = now() where username = 'new-maker';
        update public.ideas set created_at = created_at - interval '2 days' where creator_id = (select id from public.profiles where username = 'new-maker');
        update public.platform_settings set value = '${DEFAULT}' where key = 'limits.ideas_per_day';`);
});
test.afterAll(() => {
  psql(`update public.platform_settings set value = '${DEFAULT}' where key = 'limits.ideas_per_day';
        update public.profiles set is_suspended = false where username = 'new-maker';`);
});

test("an admin changes a limit and it takes effect at once", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough: it changes settings");
  test.setTimeout(420_000); // visits many pages; each compiles on first use in dev

  // moderators see the admin area, but not Settings
  const mod = await as(browser, "moderator-team@sample.test");
  await mod.page.goto("/admin");
  await expect(mod.page.getByRole("heading", { name: "Admin overview" })).toBeVisible();
  const menu = mod.page.getByRole("navigation", { name: "Admin menu" });
  await expect(menu.getByRole("link", { name: "Reports" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Settings" })).toHaveCount(0);
  await mod.page.goto("/admin/settings");
  await expect(mod.page.getByText("Only admins can open this page.")).toBeVisible();
  await mod.close();

  // the admin lowers new members' ideas per day from 3 to 1
  const admin = await as(browser, "admin-team@sample.test");
  await admin.page.goto("/admin/settings");
  const card = admin.page.locator('[data-setting="limits.ideas_per_day"]');
  await card.getByLabel("New", { exact: true }).fill("1");
  await card.getByRole("button", { name: "Save" }).click();
  await expect(card.getByText("Saved. It works from now on.")).toBeVisible();

  // a wrong value is refused (the database keeps the shape)
  const maxFile = admin.page.locator('[data-setting="limits.max_file_mb"]');
  await maxFile.getByRole("spinbutton").fill("-5");
  await maxFile.getByRole("button", { name: "Save" }).click();
  await expect(maxFile.getByText(/Numbers must be 0 or more/)).toBeVisible();

  // a new member: first idea works, the second is refused by the new limit
  const member = await as(browser, "new-maker@sample.test");
  const stamp = Date.now().toString(36);
  await postIdea(member.page, `Limit check first ${stamp}`);
  await expect(member.page).toHaveURL(/\/ideas\/limit-check-first-/);
  await postIdea(member.page, `Limit check second ${stamp}`);
  await expect(member.page.getByText("You’ve posted today’s maximum number of ideas for your trust level.")).toBeVisible();
  await member.close();

  // the change is in the audit log
  await admin.page.goto("/admin/audit?action=setting");
  await expect(admin.page.getByText("limits.ideas_per_day").first()).toBeVisible();

  // people: suspend and restore
  await admin.page.goto("/admin/users?q=new-maker");
  await admin.page.getByRole("button", { name: "Suspend New Maker" }).click();
  await expect(admin.page.locator('[data-user="new-maker"]').getByText("Suspended")).toBeVisible();
  await admin.page.getByRole("button", { name: "Restore New Maker" }).click();
  await expect(admin.page.locator('[data-user="new-maker"]').getByText("Suspended")).toHaveCount(0);
  await admin.close();
});
