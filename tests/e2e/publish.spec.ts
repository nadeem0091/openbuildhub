import { expect, test, type Page } from "@playwright/test";

/**
 * Phase 2 "done when": a maker publishes software with an external link and
 * it can be found through search. Then another person reviews and bookmarks it.
 * Uses the LOCAL sample accounts from supabase/seed.sql (password in that file).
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

test.describe.configure({ mode: "serial" });

const title = `Shop Receipt Printer ${Date.now().toString(36)}`;
let slug = "";

test("a verified maker publishes software with an external link and finds it in search", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough: it writes to the database");
  await signIn(page, "ayesha-codes@sample.test");
  await page.goto("/publish");

  // step 1: info
  await page.getByRole("button", { name: "Desktop software" }).click();
  await page.locator("#name").fill(title);
  await page.locator("#category").selectOption("utilities");
  await page.locator("#short").fill("Prints neat Urdu and English receipts on cheap thermal printers.");
  await page.locator("#desc").fill("Works offline. Supports 58 mm and 80 mm printers.");
  await page.locator("#tags").fill("receipts, thermal printer, urdu");
  await page.getByRole("button", { name: "Windows", exact: true }).click();
  await next(page, /Continue to files/);

  // step 2: link
  await page.locator("#url").fill("https://github.com/example/shop-receipt-printer/releases");
  await expect(page.getByText("Detected: GitHub Releases")).toBeVisible();
  await next(page, /Continue to licence/);

  // step 3: licence and honesty
  await page.getByRole("button", { name: /^MIT/ }).click();
  await page.getByRole("button", { name: "AI-assisted" }).click();
  await page.getByLabel(/I own this or have the right/).check();
  await next(page, /Continue to review/);

  // step 4: submit → verified makers publish straight away
  await next(page, /Submit for review/);
  await expect(page.getByRole("heading", { name: "Published! It’s live now." })).toBeVisible({ timeout: 60_000 });
  const view = page.getByRole("link", { name: "View your page" });
  slug = (await view.getAttribute("href"))!.replace("/products/", "");

  // findable through search (Postgres full-text), by a word from the description
  await page.goto(`/explore?q=${encodeURIComponent("thermal")}`);
  await expect(page.getByRole("link", { name: title })).toBeVisible();

  // the page shows the real download link
  await page.goto(`/products/${slug}`);
  const get = page.getByRole("link", { name: "Get it from GitHub Releases" });
  await expect(get).toHaveAttribute("href", "https://github.com/example/shop-receipt-printer/releases");
  await expect(page.getByText("This is your software, so you can’t review it.")).toBeVisible();

  // and it's listed on the maker's dashboard as published
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: title })).toBeVisible();
});

test("another person reviews and bookmarks it, once", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop" || !slug, "runs once, after the publish test");
  await signIn(page, "bilal-builds@sample.test");
  await page.goto(`/products/${slug}`);

  await page.getByRole("radio", { name: "4 stars" }).click();
  await page.locator("#review-body").fill("Printed 200 receipts without a jam.");
  await next(page, /Post review/);
  await expect(page.locator('form [role="status"]')).toContainText("Your review is posted");

  // one review per person: the form now edits the same review
  await page.reload();
  await expect(page.getByRole("button", { name: "Update review" })).toBeVisible();
  await expect(page.getByText("Printed 200 receipts without a jam.").first()).toBeVisible();

  const bookmark = page.getByRole("button", { name: "Bookmark", exact: true });
  await bookmark.click();
  await expect(page.getByRole("button", { name: "Bookmarked" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
});
