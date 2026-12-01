// Visual QA for interactive states that a plain page load doesn't show.
// Usage: node scripts/shots-states.mjs <outDir>   (dev server must be running on :3000)
import { chromium } from "@playwright/test";
const out = process.argv[2] ?? "shots";
const base = "http://localhost:3000";
const browser = await chromium.launch();

async function ctx(theme, width = 1440, height = 900) {
  const c = await browser.newContext({ viewport: { width, height }, colorScheme: theme, isMobile: width < 768, hasTouch: width < 768 });
  await c.addInitScript((t) => localStorage.setItem("theme", t), theme);
  return c;
}
const shot = async (page, name) => {
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/state-${name}.png` });
  console.log(name);
};

for (const theme of ["dark", "light"]) {
  const c = await ctx(theme);
  const page = await c.newPage();
  // search dialog with a query
  await page.goto(base + "/", { waitUntil: "load" });
  await page.keyboard.press("Control+k");
  await page.keyboard.type("urdu");
  await shot(page, `search-${theme}`);
  await page.keyboard.press("Escape");
  // explore list + showcase layouts
  await page.goto(base + "/explore?view=list", { waitUntil: "load" });
  await page.evaluate(() => window.scrollTo(0, 380));
  await shot(page, `explore-list-${theme}`);
  await page.goto(base + "/explore?view=featured", { waitUntil: "load" });
  await page.evaluate(() => window.scrollTo(0, 380));
  await shot(page, `explore-featured-${theme}`);
  // new idea with duplicate warning
  await page.goto(base + "/ideas/new", { waitUntil: "load" });
  await page.fill("#title", "Urdu voice note to text app");
  await shot(page, `idea-duplicate-${theme}`);
  // publish wizard: step 1 filled, then step 3
  await page.goto(base + "/publish", { waitUntil: "load" });
  await page.getByRole("button", { name: "Templates" }).click();
  await page.fill("#name", "Shop Invoice Pack");
  await page.fill("#short", "Printable invoices in PKR with Urdu labels");
  await page.getByRole("button", { name: /Continue to files/ }).click();
  await shot(page, `publish-files-${theme}`);
  await page.getByRole("button", { name: /Continue to licence/ }).click();
  await page.getByRole("button", { name: /MIT/ }).click();
  await page.getByRole("button", { name: /AI-assisted/ }).click();
  await shot(page, `publish-licence-${theme}`);
  await c.close();
}
// phone: search + idea page build room
const m = await ctx("dark", 390, 844);
const mp = await m.newPage();
await mp.goto(base + "/ideas/urdu-voice-notes-to-text#build", { waitUntil: "load" });
await mp.evaluate(() => window.scrollTo(0, 560));
await shot(mp, "phone-buildroom-dark");
await mp.goto(base + "/", { waitUntil: "load" });
await mp.getByRole("button", { name: /Search/ }).click();
await mp.keyboard.type("clinic");
await shot(mp, "phone-search-dark");
await browser.close();
