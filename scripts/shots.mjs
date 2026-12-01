// Visual QA: screenshots of key pages at desktop and phone sizes, both themes.
// Usage: node scripts/shots.mjs [outDir] [path ...]   (dev server must be running on :3000)
import { chromium } from "@playwright/test";
const [, , out = "shots", ...paths] = process.argv;
const pages = paths.length ? paths : ["/"];
const sizes = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
];
const browser = await chromium.launch();
for (const theme of ["dark", "light"]) {
  for (const s of sizes) {
    const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height }, isMobile: s.isMobile, hasTouch: s.hasTouch, deviceScaleFactor: s.deviceScaleFactor ?? 1, colorScheme: theme });
    await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    for (const p of pages) {
      await page.goto("http://localhost:3000" + p, { waitUntil: "load" });
      await page.waitForTimeout(1800);
      const file = `${out}/${p.replace(/\W+/g, "_") || "home"}-${s.name}-${theme}.png`;
      await page.screenshot({ path: file, fullPage: true });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      console.log(file, overflow > 0 ? `HORIZONTAL OVERFLOW ${overflow}px` : "ok");
    }
    if (errors.length) console.log("errors:", [...new Set(errors)].slice(0, 5));
    await ctx.close();
  }
}
await browser.close();
