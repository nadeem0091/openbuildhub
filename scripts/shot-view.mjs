// Viewport-only screenshots (no full page) at phone size, scrolled to given offsets.
import { chromium } from "@playwright/test";
const [, , out, path, theme = "dark", width = "390", ...offsets] = process.argv;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: +width, height: 844 }, isMobile: +width < 768, hasTouch: +width < 768, deviceScaleFactor: 1, colorScheme: theme });
await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
const page = await ctx.newPage();
await page.goto("http://localhost:3000" + path, { waitUntil: "load" });
await page.waitForTimeout(2000);
for (const y of offsets.length ? offsets : ["0"]) {
  await page.evaluate((y) => window.scrollTo(0, y), +y);
  await page.waitForTimeout(400);
  const f = `${out}/view${path.replace(/\W+/g, "_")}-${width}-${theme}-${y}.png`;
  await page.screenshot({ path: f });
  console.log(f);
}
await browser.close();
