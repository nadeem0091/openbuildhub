import { execFileSync } from "node:child_process";
import { deflateRawSync } from "node:zlib";
import { expect, test, type Page } from "@playwright/test";

/**
 * Phase 3 "done when": the test virus (EICAR) is caught, and a clean file goes
 * through moderator review and can then be downloaded.
 * Needs: local database, R2 keys + DOWNLOAD_SECRET in .env.local, and the scanner
 * running (cd worker && docker compose up -d).
 */
const PASSWORD = "sample-pass-123";

async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  const btn = page.getByRole("button", { name: "Sign in", exact: true });
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await expect(page).toHaveURL(/\/settings\/profile/);
}

async function next(page: Page, name: RegExp) {
  const b = page.getByRole("button", { name });
  await b.scrollIntoViewIfNeeded();
  await b.click();
}

/** A real ZIP made in memory (never written to disk, so the laptop's antivirus stays calm). */
function zip(entries: { name: string; data: Buffer }[]) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc32 = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.name);
    const body = deflateRawSync(e.data);
    const crc = crc32(e.data);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(body.length, 18); lh.writeUInt32LE(e.data.length, 22); lh.writeUInt16LE(name.length, 26);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(body.length, 20); ch.writeUInt32LE(e.data.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(offset, 42);
    locals.push(lh, name, body);
    centrals.push(ch, name);
    offset += 30 + name.length + body.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

// The standard, harmless antivirus test string, assembled at runtime.
const EICAR = Buffer.from(["X5O!P%@AP[4\\PZX54(P^)7CC)7}$", "EICAR-STANDARD-ANTIVIRUS-", "TEST-FILE!$H+H*"].join(""));

async function startDraft(page: Page, title: string) {
  await page.goto("/publish");
  await page.getByRole("button", { name: "Desktop software" }).click();
  await page.locator("#name").fill(title);
  await page.locator("#category").selectOption("utilities");
  await page.locator("#short").fill("A small tool used by the automatic file pipeline test.");
  await next(page, /Continue to files/);
}

test.describe.configure({ mode: "serial" });

// The local test account must be a brand-new maker (every file reviewed), and new makers may
// upload 2 files a day: reset its trust level and age its earlier uploads so reruns work.
test.beforeAll(() => {
  execFileSync("docker", ["exec", "supabase_db_openbuildhub", "psql", "-U", "postgres", "-qc",
    `delete from public.karma_transactions where user_id = (select id from public.profiles where username = 'new-maker');
     update public.profiles set karma = 0, trust_level = 'new', created_at = now() where username = 'new-maker';
     update public.product_files set created_at = created_at - interval '2 days' where uploader_id = (select id from public.profiles where username = 'new-maker')`]);
});
const cleanTitle = `Pipeline Check ${Date.now().toString(36)}`;
let slug = "";

test("the test virus is caught and rejected", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough: it writes to the database");
  await signIn(page, "new-maker@sample.test");
  await startDraft(page, `Virus Check ${Date.now().toString(36)}`);
  await page.locator('input[type="file"]').setInputFiles({ name: "tool.zip", mimeType: "application/zip", buffer: zip([{ name: "tool.com", data: EICAR }]) });
  await expect(page.getByText("Malware found: rejected")).toBeVisible({ timeout: 120_000 });
});

test("a clean file goes through moderator review and downloads", async ({ page, browser }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough: it writes to the database");
  const payload = zip([{ name: "README.txt", data: Buffer.from(`Pipeline check ${cleanTitle}\n`) }]);

  // 1. a brand-new maker uploads: clean, but new makers always get a human review
  await signIn(page, "new-maker@sample.test");
  await startDraft(page, cleanTitle);
  await page.locator('input[type="file"]').setInputFiles({ name: "pipeline-check.zip", mimeType: "application/zip", buffer: payload });
  await expect(page.getByText("Clean, waiting for a moderator")).toBeVisible({ timeout: 120_000 });
  await next(page, /Continue to licence/);
  await page.getByRole("button", { name: /^MIT/ }).click();
  await page.getByRole("button", { name: "Hand-coded" }).click();
  await page.getByLabel(/I own this or have the right/).check();
  await next(page, /Continue to review/);
  await next(page, /Submit for review/);
  await expect(page.getByRole("heading", { name: "Submitted for review" })).toBeVisible({ timeout: 60_000 });

  // 2. a moderator approves the file, then publishes the software
  const ctx = await browser.newContext();
  const mod = await ctx.newPage();
  await signIn(mod, "moderator-team@sample.test");
  await mod.goto("/admin/moderation");
  const card = mod.locator("li.rounded-xl", { hasText: cleanTitle });
  await expect(card.getByText("Real file type")).toBeVisible();
  await card.getByRole("button", { name: "Approve file" }).click();
  await expect(card.getByText("Approved", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: `Publish ${cleanTitle}` }).click();
  await expect(mod.locator("li.rounded-xl", { hasText: cleanTitle })).toHaveCount(0);
  await ctx.close();

  // 3. anyone can now download it, through a short-lived link, and gets the same bytes
  const visitor = await browser.newContext();
  const v = await visitor.newPage();
  await v.goto(`/explore?q=${encodeURIComponent("pipeline")}`);
  const link = v.getByRole("link", { name: cleanTitle });
  slug = (await link.getAttribute("href"))!.replace("/products/", "");
  await v.goto(`/products/${slug}`);
  await expect(v.getByText("Checked by a moderator")).toBeVisible();
  const href = await v.getByRole("link", { name: /^Download v/ }).getAttribute("href");
  expect(href).toMatch(/^\/api\/download\/[0-9a-f-]{36}$/);
  const res = await v.request.get(href!, { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(res.headers()["location"]).toContain(".r2.cloudflarestorage.com/");
  const file = await v.request.get(res.headers()["location"]);
  expect(file.headers()["content-disposition"]).toContain("attachment");
  expect(Buffer.compare(await file.body(), payload)).toBe(0);
  await visitor.close();
});
