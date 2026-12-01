// Visits every page and reports missing translations, console errors and raw
// message keys (next-intl shows "namespace.key" when a translation is missing).
// Usage: node scripts/check-i18n.mjs   (dev server must be running on :3000)
import { chromium } from "@playwright/test";
const pages = ["/", "/explore", "/explore?view=list", "/explore?view=featured", "/explore?collection=offline", "/explore?q=zzzz", "/products/dukaan-ledger", "/products/tabtamer", "/ideas", "/ideas?stage=built", "/ideas/urdu-voice-notes-to-text", "/ideas/exam-timetable-maker", "/ideas/building", "/ideas/built", "/ideas/new", "/publish", "/makers", "/makers/ayesha-codes", "/dashboard", "/safety", "/login", "/signup", "/forgot-password", "/auth/verify-email", "/settings/profile", "/does-not-exist"];
const nsPattern = /\b(auth|settings|errors|nav|footer|labels|common|home|explore|collections|product|ideas|ideaForm|search|makers|notFound|publish|dashboard|safety|site)\.[a-zA-Z]+/;
const browser = await chromium.launch();
const page = await browser.newPage();
let problems = 0;
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
for (const p of pages) {
  errors.length = 0;
  await page.goto("http://localhost:3000" + p, { waitUntil: "load", timeout: 120000 });
  await page.waitForTimeout(1200);
  const text = await page.locator("body").innerText();
  const raw = text.match(nsPattern);
  const missing = errors.filter((e) => /MISSING_MESSAGE|FORMATTING_ERROR|INVALID_KEY/.test(e));
  const other = errors.filter((e) => !missing.includes(e) && !/404 \(Not Found\)/.test(e));
  if (raw || missing.length || other.length) {
    problems++;
    console.log(`✗ ${p}`, raw ? `raw key: ${raw[0]}` : "", missing.slice(0, 2), other.slice(0, 2));
  } else console.log(`✓ ${p}`);
}
// open the search box once too
await page.goto("http://localhost:3000/", { waitUntil: "load" });
await page.waitForTimeout(1500);
await page.keyboard.press("Control+k");
await page.keyboard.type("zzqq");
await page.waitForTimeout(800);
const searchText = await page.locator('[role="dialog"]').innerText().catch(() => "");
console.log(searchText.includes("Nothing matches") ? "✓ search dialog" : `✗ search dialog: ${searchText.slice(0, 120)}`);
await browser.close();
console.log(problems ? `${problems} page(s) with problems` : "All pages OK");
