import { execFileSync } from "node:child_process";
import { deflateRawSync } from "node:zlib";
import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Phase 5 "done when": the trust level visibly changes what a member can do.
 * A brand-new maker's software waits for a moderator → once it is published they earn
 * karma, are notified, become a Contributor, and their next clean file publishes by itself.
 * Also: reports reach the moderators. Needs the scanner running (cd worker && docker compose up -d).
 */
const PASSWORD = "sample-pass-123";
const psql = (sql: string) => execFileSync("docker", ["exec", "supabase_db_openbuildhub", "psql", "-U", "postgres", "-qc", sql]);

async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  const btn = page.getByRole("button", { name: "Sign in", exact: true });
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await expect(page).toHaveURL(/\/settings\/profile/);
}
async function as(browser: Browser, email: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await signIn(page, email);
  return { page, close: () => ctx.close() };
}
async function next(page: Page, name: RegExp) {
  const b = page.getByRole("button", { name });
  await b.scrollIntoViewIfNeeded();
  await b.click();
}
/** A tiny real ZIP (one text file, stored). */
function zip(name: string, text: string) {
  const data = Buffer.from(text);
  const body = deflateRawSync(data);
  let c = 0xffffffff;
  for (const x of data) {
    c ^= x;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  const crc = (c ^ 0xffffffff) >>> 0;
  const n = Buffer.from(name);
  const lh = Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc, 14);
  lh.writeUInt32LE(body.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(n.length, 26);
  const ch = Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(crc, 16);
  ch.writeUInt32LE(body.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(n.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(46 + n.length, 12); end.writeUInt32LE(30 + n.length + body.length, 16);
  return Buffer.concat([lh, n, body, ch, n, end]);
}

test.describe.configure({ mode: "serial" });

// Start the local test account fresh: a 10-day-old account with no karma, trust level "new".
test.beforeAll(() => {
  psql(`delete from public.karma_transactions where user_id = (select id from public.profiles where username = 'new-maker');
        update public.profiles set karma = 0, trust_level = 'new', created_at = now() - interval '10 days' where username = 'new-maker';
        update public.product_files set created_at = created_at - interval '2 days' where uploader_id = (select id from public.profiles where username = 'new-maker');
        delete from public.notifications where recipient_id = (select id from public.profiles where username = 'new-maker');`);
});

const title = `Trust Check ${Date.now().toString(36)}`;

test("publishing earns karma and a higher trust level unlocks automatic publishing", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough: it writes to the database");

  // 1. as "new", the dashboard says every file is checked by a moderator
  const maker = await as(browser, "new-maker@sample.test");
  await maker.page.goto("/dashboard");
  await expect(maker.page.getByRole("heading", { name: "Your trust level: New" })).toBeVisible();
  await expect(maker.page.getByText("Every file you upload is checked by a moderator")).toBeVisible();

  // 2. software with a link waits for review
  await maker.page.goto("/publish");
  await maker.page.getByRole("button", { name: "Desktop software" }).click();
  await maker.page.locator("#name").fill(title);
  await maker.page.locator("#category").selectOption("utilities");
  await maker.page.locator("#short").fill("Checks that trust levels change what a maker can do.");
  await next(maker.page, /Continue to files/);
  await maker.page.locator("#url").fill("https://github.com/example/trust-check/releases");
  await next(maker.page, /Continue to licence/);
  await maker.page.getByRole("button", { name: /^MIT/ }).click();
  await maker.page.getByRole("button", { name: "Hand-coded" }).click();
  await maker.page.getByLabel(/I own this or have the right/).check();
  await next(maker.page, /Continue to review/);
  await next(maker.page, /Submit for review/);
  await expect(maker.page.getByRole("heading", { name: "Submitted for review" })).toBeVisible({ timeout: 60_000 });

  // 3. a moderator publishes it
  const mod = await as(browser, "moderator-team@sample.test");
  await mod.page.goto("/admin/moderation");
  await mod.page.getByRole("button", { name: `Publish ${title}` }).click();
  await expect(mod.page.locator("li.rounded-xl", { hasText: title })).toHaveCount(0);
  await mod.close();

  // 4. the maker is notified, earned 50 karma and is now a Contributor
  await maker.page.goto("/dashboard");
  await expect(maker.page.getByRole("link", { name: /Notifications, \d+ unread/ })).toBeVisible();
  await expect(maker.page.getByRole("heading", { name: "Your trust level: Contributor" })).toBeVisible();
  await expect(maker.page.getByText("+50")).toBeVisible();
  await maker.page.goto("/notifications");
  await expect(maker.page.getByText(`“${title}” is live.`)).toBeVisible();
  await expect(maker.page.getByText("You reached a new trust level: Contributor.")).toBeVisible();
  await maker.page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(maker.page.getByRole("button", { name: "Mark all as read" })).toHaveCount(0);

  // 5. what changed: a clean, non-program file now publishes by itself
  await maker.page.goto("/publish");
  await maker.page.getByRole("button", { name: "Desktop software" }).click();
  await maker.page.locator("#name").fill(`${title} Files`);
  await maker.page.locator("#category").selectOption("utilities");
  await maker.page.locator("#short").fill("A second item to show automatic approval of clean files.");
  await next(maker.page, /Continue to files/);
  await maker.page.locator('input[type="file"]').setInputFiles({ name: "notes.zip", mimeType: "application/zip", buffer: zip("README.txt", `trust ${title}`) });
  await expect(maker.page.getByText("Approved", { exact: true })).toBeVisible({ timeout: 120_000 });
  await maker.close();
});

test("a report reaches the moderators and can be dismissed", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough: it writes to the database");
  const reporter = await as(browser, "bilal-builds@sample.test");
  await reporter.page.goto(`/explore?q=${encodeURIComponent("trust check")}`);
  await reporter.page.getByRole("link", { name: title }).first().click();
  await reporter.page.getByRole("button", { name: "Report a problem with this software" }).click();
  await reporter.page.getByLabel("Spam").check();
  await reporter.page.getByLabel("Details (optional)").fill("Looks like a test entry.");
  await reporter.page.getByRole("button", { name: "Send report" }).click();
  await expect(reporter.page.getByText("Thank you. A moderator will look at it.")).toBeVisible();
  await reporter.close();

  const mod = await as(browser, "moderator-team@sample.test");
  await mod.page.goto("/admin/reports");
  const card = mod.page.locator("li.rounded-xl", { hasText: title });
  await expect(card.getByText("Looks like a test entry.")).toBeVisible();
  await card.getByRole("button", { name: "Dismiss" }).click();
  await expect(mod.page.locator("li.rounded-xl", { hasText: title })).toHaveCount(0);
  await mod.close();
});
