import { execFileSync } from "node:child_process";
import { deflateRawSync } from "node:zlib";
import { expect, test, type Page } from "@playwright/test";

/** Scanning switched off: a moderator approves an unscanned file, visitors see the warning and can download. No scanner needed. */
const psql = (sql: string) => execFileSync("docker", ["exec", "supabase_db_openbuildhub", "psql", "-U", "postgres", "-qc", sql]);
async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("sample-pass-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 150_000 }); // slow laptops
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


test.beforeAll(() => {
  psql(`update public.platform_settings set value = 'false' where key = 'files.scan_required';
        update public.profiles set trust_level = 'new', karma = 0, created_at = now() where username = 'new-maker';
        update public.product_files set created_at = created_at - interval '2 days' where uploader_id = (select id from public.profiles where username = 'new-maker')`);
});
test.afterAll(() => {
  psql("update public.platform_settings set value = 'true' where key = 'files.scan_required'");
});

test("unscanned file: moderator approval, warning, download", async ({ page, browser }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough: it writes to the database");
  test.setTimeout(560_000);
  const title = `Unscanned Check ${Date.now().toString(36)}`;
  const payload = zip([{ name: "README.txt", data: Buffer.from(title) }]);
  await signIn(page, "new-maker@sample.test");
  await page.goto("/publish");
  await page.getByRole("button", { name: "Desktop software" }).click();
  await page.locator("#name").fill(title);
  await page.locator("#category").selectOption("utilities");
  await page.locator("#short").fill("Checks downloads while scanning is switched off.");
  await next(page, /Continue to files/);
  await expect(page.getByText("Virus scanning is off for now.")).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({ name: "unscanned.zip", mimeType: "application/zip", buffer: payload });
  await expect(page.getByText("Not scanned, waiting for a moderator")).toBeVisible();
  await next(page, /Continue to licence/);
  await page.getByRole("button", { name: /^MIT/ }).click();
  await page.getByRole("button", { name: "Hand-coded" }).click();
  await page.getByLabel(/I own this or have the right/).check();
  await next(page, /Continue to review/);
  await next(page, /Submit for review/);
  await expect(page.getByRole("heading", { name: "Submitted for review" })).toBeVisible();

  const mod = await (await browser.newContext()).newPage();
  await signIn(mod, "moderator-team@sample.test");
  await mod.goto("/admin/moderation");
  const card = mod.locator("li.rounded-xl", { hasText: title });
  await expect(card.getByRole("button", { name: "Approve file" })).toBeDisabled();
  await card.getByLabel(/NOT scanned for viruses/).check();
  await card.getByRole("button", { name: "Approve file" }).click();
  await expect(card.getByText("Approved", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: `Publish ${title}` }).click();
  await expect(mod.locator("li.rounded-xl", { hasText: title })).toHaveCount(0);

  const v = await (await browser.newContext()).newPage();
  await v.goto(`/explore?q=${encodeURIComponent(title)}`);
  const link = v.getByRole("link", { name: title }).first();
  await v.goto((await link.getAttribute("href"))!);
  await expect(v.getByText("This file has not been scanned for viruses.").first()).toBeVisible();
  const href = (await v.getByRole("link", { name: /^Download v/ }).getAttribute("href"))!;
  const res = await v.request.get(href, { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(Buffer.compare(await (await v.request.get(res.headers()["location"])).body(), payload)).toBe(0);
  // scanning on again: the never-scanned file is blocked
  psql("update public.platform_settings set value = 'true' where key = 'files.scan_required'");
  expect((await v.request.get(href, { maxRedirects: 0 })).status()).toBe(404);
});
